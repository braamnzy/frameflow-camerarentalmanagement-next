package middleware

import (
	"strings"

	"frameflow-backend/internal/config"
	"frameflow-backend/internal/dto"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v5"
)

type JWTClaims struct {
	UserID uint   `json:"user_id"`
	Email  string `json:"email"`
	Role   string `json:"role"`
	jwt.RegisteredClaims
}

func AuthRequired(cfg *config.Config) fiber.Handler {
	return func(c *fiber.Ctx) error {
		authHeader := c.Get("Authorization")
		if authHeader == "" || !strings.HasPrefix(authHeader, "Bearer ") {
			return dto.JSONError(c, fiber.StatusUnauthorized, "Token autentikasi tidak ditemukan", nil)
		}

		tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
		claims := &JWTClaims{}

		token, err := jwt.ParseWithClaims(tokenStr, claims, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, jwt.ErrSignatureInvalid
			}
			return []byte(cfg.JWTSecret), nil
		})

		if err != nil || !token.Valid {
			return dto.JSONError(c, fiber.StatusUnauthorized, "Token tidak valid atau sudah kedaluwarsa", nil)
		}

		c.Locals("user_id", claims.UserID)
		c.Locals("email", claims.Email)
		c.Locals("role", claims.Role)
		return c.Next()
	}
}

func RoleRequired(allowedRoles ...string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		roleVal, ok := c.Locals("role").(string)
		if !ok || roleVal == "" {
			return dto.JSONError(c, fiber.StatusUnauthorized, "Akses ditolak", nil)
		}

		for _, allowed := range allowedRoles {
			if strings.EqualFold(strings.TrimSpace(roleVal), strings.TrimSpace(allowed)) {
				return c.Next()
			}
		}

		return dto.JSONError(c, fiber.StatusForbidden, "Anda tidak memiliki hak akses untuk fitur ini", nil)
	}
}