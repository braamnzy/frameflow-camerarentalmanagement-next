package handlers

import (
	"encoding/json"
	"log"

	"frameflow-backend/internal/dto"
	"frameflow-backend/internal/models"
	"frameflow-backend/internal/services"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type WebhookHandler struct {
	db       *gorm.DB
	midtrans *services.MidtransService
}

func NewWebhookHandler(db *gorm.DB, midtrans *services.MidtransService) *WebhookHandler {
	return &WebhookHandler{db: db, midtrans: midtrans}
}

func (h *WebhookHandler) HandleMidtrans(c *fiber.Ctx) error {
	rawBytes := c.Body()

	var payload dto.MidtransWebhookPayload
	if err := json.Unmarshal(rawBytes, &payload); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Format JSON webhook tidak valid", err.Error())
	}

	if !h.midtrans.VerifyWebhookSignature(payload.OrderID, payload.StatusCode, payload.GrossAmount, payload.SignatureKey) {
		log.Printf("[SECURITY WARNING] Invalid Midtrans signature untuk order_id=%s", payload.OrderID)
		return dto.JSONError(c, fiber.StatusUnauthorized, "Signature webhook Midtrans tidak valid", nil)
	}

	rawMap := map[string]interface{}{}
	_ = json.Unmarshal(rawBytes, &rawMap)

	err := h.db.Transaction(func(tx *gorm.DB) error {
		var order models.Order
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("order_code = ?", payload.OrderID).
			First(&order).Error; err != nil {
			return err
		}

		var items []models.OrderItem
		tx.Where("order_id = ?", order.ID).Find(&items)

		var payType *string
		if payload.PaymentType != "" {
			pt := payload.PaymentType
			payType = &pt
		}

		paymentLog := models.PaymentLog{
			OrderID:           order.ID,
			MidtransOrderID:   payload.OrderID,
			TransactionStatus: payload.TransactionStatus,
			PaymentType:       payType,
			GrossAmount:       payload.GrossAmount,
			RawPayload:        rawMap,
		}
		if err := tx.Create(&paymentLog).Error; err != nil {
			return err
		}

		txStatus := payload.TransactionStatus
		isSettled := txStatus == "settlement" || (txStatus == "capture" && payload.FraudStatus == "accept")

		if isSettled {
			if order.PaymentStatus != "paid" {
				order.PaymentStatus = "paid"
				if order.OrderStatus == "menunggu_pembayaran" {
					order.OrderStatus = "dikonfirmasi"
				}

				for _, item := range items {
					if item.ItemType == "rental" && item.EquipmentUnitID != nil {
						if err := tx.Model(&models.EquipmentUnit{}).
							Where("id = ?", *item.EquipmentUnitID).
							Update("condition_status", "Dipesan").Error; err != nil {
							return err
						}
					}
				}
			}
		} else if txStatus == "pending" {
			if order.PaymentStatus == "unpaid" {
				order.PaymentStatus = "pending"
			}
		} else if txStatus == "expire" || txStatus == "cancel" || txStatus == "deny" {
			if order.OrderStatus != "dibatalkan" {
				if txStatus == "expire" {
					order.PaymentStatus = "expired"
				} else {
					order.PaymentStatus = "failed"
				}
				order.OrderStatus = "dibatalkan"

				for _, item := range items {
					if item.ItemType == "rental" && item.EquipmentUnitID != nil {
						if err := tx.Model(&models.EquipmentUnit{}).
							Where("id = ?", *item.EquipmentUnitID).
							Update("condition_status", "Tersedia").Error; err != nil {
							return err
						}
					} else if item.ItemType == "sale" {
						if err := tx.Model(&models.Product{}).
							Where("id = ?", item.ProductID).
							Update("sale_stock", gorm.Expr("sale_stock + ?", item.Quantity)).Error; err != nil {
							return err
						}
					}
				}
			}
		}

		return tx.Save(&order).Error
	})

	if err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Pesanan tidak ditemukan atau gagal memproses webhook", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Webhook Midtrans berhasil diproses", nil)
}