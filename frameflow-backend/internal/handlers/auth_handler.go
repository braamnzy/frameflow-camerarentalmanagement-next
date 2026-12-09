package handlers

import (
	"fmt"
	"io"
	"net/http"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"frameflow-backend/internal/config"
	"frameflow-backend/internal/dto"
	"frameflow-backend/internal/middleware"
	"frameflow-backend/internal/models"
	"frameflow-backend/internal/services"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

const maxKTPFileSize = 2 * 1024 * 1024 // 2 MB

var nikRegex = regexp.MustCompile(`^\d{16}$`)

type AuthHandler struct {
	db      *gorm.DB
	cfg     *config.Config
	storage *services.StorageService
}

func NewAuthHandler(db *gorm.DB, cfg *config.Config, storage *services.StorageService) *AuthHandler {
	return &AuthHandler{db: db, cfg: cfg, storage: storage}
}

func (h *AuthHandler) Register(c *fiber.Ctx) error {
	var req dto.RegisterRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Format JSON tidak valid", err.Error())
	}

	req.FullName = strings.TrimSpace(req.FullName)
	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	req.PhoneNumber = strings.TrimSpace(req.PhoneNumber)

	if len(req.FullName) < 2 || req.Email == "" || len(req.Password) < 6 || len(req.PhoneNumber) < 8 {
		return dto.JSONError(c, fiber.StatusBadRequest, "Nama lengkap, email, password (min 6 karakter), dan nomor HP wajib diisi", nil)
	}

	var existing models.User
	if err := h.db.Where("email = ?", req.Email).First(&existing).Error; err == nil {
		return dto.JSONError(c, fiber.StatusConflict, "Email sudah terdaftar", nil)
	}

	hashed, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal memproses password", nil)
	}

	var addr *string
	if strings.TrimSpace(req.Address) != "" {
		a := strings.TrimSpace(req.Address)
		addr = &a
	}

	user := models.User{
		FullName:     req.FullName,
		Email:        req.Email,
		PasswordHash: string(hashed),
		PhoneNumber:  req.PhoneNumber,
		Address:      addr,
		Role:         "customer",
		KTPStatus:    "unverified",
	}

	if err := h.db.Create(&user).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal menyimpan akun baru", err.Error())
	}

	token, err := h.generateToken(&user)
	if err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal membuat token autentikasi", nil)
	}

	return dto.JSONSuccess(c, fiber.StatusCreated, "Registrasi berhasil", fiber.Map{
		"token": token,
		"user":  user,
	})
}

func (h *AuthHandler) Login(c *fiber.Ctx) error {
	var req dto.LoginRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Format JSON tidak valid", err.Error())
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	if email == "" || req.Password == "" {
		return dto.JSONError(c, fiber.StatusBadRequest, "Email dan password wajib diisi", nil)
	}

	var user models.User
	if err := h.db.Where("email = ?", email).First(&user).Error; err != nil {
		return dto.JSONError(c, fiber.StatusUnauthorized, "Email atau password salah", nil)
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		return dto.JSONError(c, fiber.StatusUnauthorized, "Email atau password salah", nil)
	}

	token, err := h.generateToken(&user)
	if err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal membuat token autentikasi", nil)
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Login berhasil", fiber.Map{
		"token": token,
		"user":  user,
	})
}

func (h *AuthHandler) Me(c *fiber.Ctx) error {
	userID := c.Locals("user_id").(uint)
	var user models.User
	if err := h.db.First(&user, userID).Error; err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Pengguna tidak ditemukan", nil)
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Profil pengguna berhasil diambil", user)
}

func (h *AuthHandler) UploadKTP(c *fiber.Ctx) error {
	userID := c.Locals("user_id").(uint)

	ktpNumber := strings.TrimSpace(c.FormValue("ktp_number"))
	if !nikRegex.MatchString(ktpNumber) {
		return dto.JSONError(c, fiber.StatusBadRequest, "Nomor NIK KTP wajib terdiri dari 16 digit angka", nil)
	}

	fileHeader, err := c.FormFile("ktp_file")
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "File foto KTP (ktp_file) wajib diunggah", nil)
	}

	if fileHeader.Size > maxKTPFileSize {
		return dto.JSONError(c, fiber.StatusBadRequest, "Ukuran file KTP maksimal 2 MB", nil)
	}

	file, err := fileHeader.Open()
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Gagal membaca file KTP", nil)
	}
	defer file.Close()

	fileBytes, err := io.ReadAll(io.LimitReader(file, maxKTPFileSize+1))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Gagal memproses file KTP", nil)
	}
	if len(fileBytes) > maxKTPFileSize {
		return dto.JSONError(c, fiber.StatusBadRequest, "Ukuran file KTP maksimal 2 MB", nil)
	}

	detectedMIME := http.DetectContentType(fileBytes)
	ext := strings.ToLower(filepath.Ext(fileHeader.Filename))

	allowedMIMEs := map[string]string{
		"image/jpeg": ".jpg",
		"image/png":  ".png",
		"image/webp": ".webp",
	}
	allowedExts := map[string]bool{
		".jpg":  true,
		".jpeg": true,
		".png":  true,
		".webp": true,
	}

	targetExt, validMIME := allowedMIMEs[detectedMIME]
	if !validMIME || (ext != "" && !allowedExts[ext]) {
		return dto.JSONError(c, fiber.StatusBadRequest, "Format file KTP harus berupa gambar JPG, PNG, atau WEBP", nil)
	}

	filename := fmt.Sprintf("ktp_user_%d_%d%s", userID, time.Now().Unix(), targetExt)
	publicURL, err := h.storage.UploadKTP(filename, detectedMIME, fileBytes)
	if err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal mengunggah foto KTP", err.Error())
	}

	var user models.User
	if err := h.db.First(&user, userID).Error; err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Pengguna tidak ditemukan", nil)
	}

	user.KTPNumber = &ktpNumber
	user.KTPImageURL = &publicURL
	user.KTPStatus = "pending"
	user.KTPRejectionNote = nil

	if err := h.db.Save(&user).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal menyimpan status verifikasi KTP", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Foto KTP berhasil diunggah dan sedang menunggu verifikasi Admin", user)
}

func (h *AuthHandler) generateToken(user *models.User) (string, error) {
	claims := middleware.JWTClaims{
		UserID: user.ID,
		Email:  user.Email,
		Role:   user.Role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(7 * 24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(h.cfg.JWTSecret))
}