package routes

import (
	"frameflow-backend/internal/config"
	"frameflow-backend/internal/handlers"
	"frameflow-backend/internal/middleware"
	"frameflow-backend/internal/services"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

func Register(app *fiber.App, db *gorm.DB, cfg *config.Config) {
	storageService := services.NewStorageService(cfg)
	midtransService := services.NewMidtransService(cfg)

	healthHandler := handlers.NewHealthHandler(db)
	authHandler := handlers.NewAuthHandler(db, cfg, storageService)
	catalogHandler := handlers.NewCatalogHandler(db)
	orderHandler := handlers.NewOrderHandler(db, cfg, midtransService)
	adminHandler := handlers.NewAdminHandler(db)
	webhookHandler := handlers.NewWebhookHandler(db, midtransService)

	api := app.Group("/api")

	// 5.1 Health Check & Autentikasi Publik
	api.Get("/health", healthHandler.Check)
	api.Post("/auth/register", authHandler.Register)
	api.Post("/auth/login", authHandler.Login)

	// 5.2 Katalog Publik & Cek Ketersediaan
	api.Get("/categories", catalogHandler.ListCategories)
	api.Get("/products", catalogHandler.ListProducts)
	api.Get("/products/:id", catalogHandler.GetProductDetail)
	api.Get("/products/:id/availability", catalogHandler.CheckAvailability)

	// 5.5 Webhook Midtrans
	api.Post("/webhooks/midtrans", webhookHandler.HandleMidtrans)

	// Endpoint Terautentikasi (Semua Role)
	authGroup := api.Group("", middleware.AuthRequired(cfg))
	authGroup.Get("/auth/me", authHandler.Me)
	authGroup.Get("/orders", orderHandler.ListOrders)
	authGroup.Get("/orders/:id", orderHandler.GetOrderDetail)

	// Khusus Customer (pasang middleware langsung di route-nya, bukan Group(""))
	authGroup.Post("/auth/ktp", middleware.RoleRequired("customer"), authHandler.UploadKTP)
	authGroup.Post("/orders", middleware.RoleRequired("customer"), orderHandler.CreateOrder)

	// 5.4 Khusus Admin
	adminGroup := authGroup.Group("/admin", middleware.RoleRequired("admin"))
	adminGroup.Get("/dashboard", adminHandler.Dashboard)
	adminGroup.Get("/customers/ktp", adminHandler.ListCustomersKTP)
	adminGroup.Put("/customers/:id/ktp-verify", adminHandler.VerifyCustomerKTP)

	adminGroup.Post("/products", adminHandler.CreateProduct)
	adminGroup.Put("/products/:id", adminHandler.UpdateProduct)
	adminGroup.Delete("/products/:id", adminHandler.DeleteProduct)
	adminGroup.Post("/products/:id/compatibilities", adminHandler.AddProductCompatibility)

	adminGroup.Post("/units", adminHandler.CreateUnit)
	adminGroup.Put("/units/:id/status", adminHandler.UpdateUnitStatus)

	adminGroup.Put("/orders/:id/status", adminHandler.UpdateOrderStatus)
	adminGroup.Get("/reports", adminHandler.Reports)
}