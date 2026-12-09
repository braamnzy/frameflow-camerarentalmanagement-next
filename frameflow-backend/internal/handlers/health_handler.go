package handlers

import (
	"time"

	"frameflow-backend/internal/dto"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type HealthHandler struct {
	db *gorm.DB
}

func NewHealthHandler(db *gorm.DB) *HealthHandler {
	return &HealthHandler{db: db}
}

func (h *HealthHandler) Check(c *fiber.Ctx) error {
	dbStatus := "not_configured"
	if h.db != nil {
		if sqlDB, err := h.db.DB(); err != nil || sqlDB.Ping() != nil {
			return dto.JSONError(c, fiber.StatusServiceUnavailable, "Koneksi database terputus", nil)
		}
		dbStatus = "connected"
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "frameflow API is running", fiber.Map{
		"status":    "ok",
		"database":  dbStatus,
		"timestamp": time.Now().Format(time.RFC3339),
	})
}