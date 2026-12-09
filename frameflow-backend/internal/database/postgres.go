package database

import (
	"log"

	"frameflow-backend/internal/config"
	"frameflow-backend/internal/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func Connect(cfg *config.Config) *gorm.DB {
	if cfg.DatabaseURL == "" {
		log.Println("DATABASE_URL kosong - melewati koneksi PostgreSQL (Zero-Config mode)")
		return nil
	}
	db, err := gorm.Open(postgres.New(postgres.Config{
		DSN:                  cfg.DatabaseURL,
		PreferSimpleProtocol: true,
	}), &gorm.Config{PrepareStmt: false,})
	if err != nil {
		log.Fatalf("gagal terhubung ke PostgreSQL: %v", err)
	}
	return db
}

func AutoMigrate(db *gorm.DB) {
	if db == nil {
		return
	}
	if err := db.AutoMigrate(
		&models.User{},
		&models.Category{},
		&models.Product{},
		&models.ProductCompatibility{},
		&models.EquipmentUnit{},
		&models.Order{},
		&models.OrderItem{},
		&models.PaymentLog{},
	); err != nil {
		log.Fatalf("gagal menjalankan AutoMigrate: %v", err)
	}
}
