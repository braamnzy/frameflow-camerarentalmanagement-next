package handlers

import (
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"net/url"
	"strconv"
	"strings"
	"time"

	"frameflow-backend/internal/config"
	"frameflow-backend/internal/dto"
	"frameflow-backend/internal/models"
	"frameflow-backend/internal/services"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type OrderHandler struct {
	db       *gorm.DB
	cfg      *config.Config
	midtrans *services.MidtransService
}

func NewOrderHandler(db *gorm.DB, cfg *config.Config, midtrans *services.MidtransService) *OrderHandler {
	return &OrderHandler{db: db, cfg: cfg, midtrans: midtrans}
}

type orderValidationError struct {
	Status  int
	Message string
}

func (e *orderValidationError) Error() string { return e.Message }

type OrderItemDetailResponse struct {
	models.OrderItem
	Product       *models.Product       `json:"product,omitempty"`
	EquipmentUnit *models.EquipmentUnit `json:"equipment_unit,omitempty"`
}

type OrderDetailResponse struct {
	models.Order
	User         *models.User              `json:"user,omitempty"`
	Items        []OrderItemDetailResponse `json:"items"`
	WhatsAppLink string                    `json:"whatsapp_link"`
}

func (h *OrderHandler) CreateOrder(c *fiber.Ctx) error {
	userID := c.Locals("user_id").(uint)

	var req dto.CreateOrderRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Format JSON pesanan tidak valid", err.Error())
	}
	if len(req.Items) == 0 {
		return dto.JSONError(c, fiber.StatusBadRequest, "Keranjang pesanan tidak boleh kosong", nil)
	}

	var user models.User
	if err := h.db.First(&user, userID).Error; err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Pengguna tidak ditemukan", nil)
	}

	hasRental := false
	hasSale := false
	for _, item := range req.Items {
		if item.Quantity < 1 {
			return dto.JSONError(c, fiber.StatusBadRequest, "Quantity item minimal 1", nil)
		}
		if item.ItemType == "rental" {
			hasRental = true
		} else if item.ItemType == "sale" {
			hasSale = true
		} else {
			return dto.JSONError(c, fiber.StatusBadRequest, "item_type harus 'rental' atau 'sale'", nil)
		}
	}

	// 4.1 Aturan Verifikasi KTP sebelum Sewa
	if hasRental && user.KTPStatus != "verified" {
		return dto.JSONError(c, fiber.StatusForbidden, "Akun Anda belum terverifikasi KTP. Silakan unggah KTP dan tunggu persetujuan Admin sebelum menyewa alat.", nil)
	}

	var startDate, endDate time.Time
	var rentalDays int
	if hasRental {
		if strings.TrimSpace(req.RentalStartDate) == "" || strings.TrimSpace(req.RentalEndDate) == "" {
			return dto.JSONError(c, fiber.StatusBadRequest, "Tanggal mulai dan tanggal selesai sewa wajib diisi", nil)
		}

		var err error
		startDate, err = time.ParseInLocation("2006-01-02", req.RentalStartDate, time.Local)
		if err != nil {
			return dto.JSONError(c, fiber.StatusBadRequest, "Format rental_start_date harus YYYY-MM-DD", nil)
		}
		endDate, err = time.ParseInLocation("2006-01-02", req.RentalEndDate, time.Local)
		if err != nil {
			return dto.JSONError(c, fiber.StatusBadRequest, "Format rental_end_date harus YYYY-MM-DD", nil)
		}

		now := time.Now()
		today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.Local)
		if startDate.Before(today) {
			return dto.JSONError(c, fiber.StatusBadRequest, "Tanggal mulai sewa tidak boleh di masa lalu", nil)
		}
		if endDate.Before(startDate) {
			return dto.JSONError(c, fiber.StatusBadRequest, "Tanggal selesai sewa tidak boleh sebelum tanggal mulai sewa", nil)
		}

		rentalDays = int(endDate.Sub(startDate).Hours()/24) + 1
		if rentalDays < 1 {
			rentalDays = 1
		}
	}

	orderType := "sale"
	if hasRental && hasSale {
		orderType = "mixed"
	} else if hasRental {
		orderType = "rental"
	}

	var createdOrder models.Order

	err := h.db.Transaction(func(tx *gorm.DB) error {
		var totalAmount int64
		var orderItems []models.OrderItem

		for _, reqItem := range req.Items {
			var product models.Product
			if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&product, reqItem.ProductID).Error; err != nil {
				return &orderValidationError{Status: fiber.StatusNotFound, Message: fmt.Sprintf("Produk ID %d tidak ditemukan", reqItem.ProductID)}
			}

			if reqItem.ItemType == "rental" {
				if !product.IsRentable {
					return &orderValidationError{Status: fiber.StatusBadRequest, Message: fmt.Sprintf("Produk '%s' tidak tersedia untuk disewa", product.Name)}
				}

				availableUnits, err := FindAvailableUnits(tx, product.ID, startDate, endDate, true)
				if err != nil {
					return err
				}

				if len(availableUnits) < reqItem.Quantity {
					return &orderValidationError{
						Status:  fiber.StatusConflict,
						Message: fmt.Sprintf("Stok unit '%s' tidak mencukupi atau bentrok jadwal pada %s s/d %s (tersedia: %d unit)", product.Name, req.RentalStartDate, req.RentalEndDate, len(availableUnits)),
					}
				}

				for i := 0; i < reqItem.Quantity; i++ {
					unitID := availableUnits[i].ID
					subtotal := product.RentalPricePerDay * int64(rentalDays)
					totalAmount += subtotal

					orderItems = append(orderItems, models.OrderItem{
						ProductID:       product.ID,
						EquipmentUnitID: &unitID,
						ItemType:        "rental",
						Quantity:        1,
						UnitPrice:       product.RentalPricePerDay,
						Subtotal:        subtotal,
					})
				}
			} else {
				if !product.IsSellable {
					return &orderValidationError{Status: fiber.StatusBadRequest, Message: fmt.Sprintf("Produk '%s' tidak tersedia untuk dibeli", product.Name)}
				}
				if product.SaleStock < reqItem.Quantity {
					return &orderValidationError{
						Status:  fiber.StatusConflict,
						Message: fmt.Sprintf("Stok penjualan '%s' tidak mencukupi (tersedia: %d)", product.Name, product.SaleStock),
					}
				}

				product.SaleStock -= reqItem.Quantity
				if err := tx.Save(&product).Error; err != nil {
					return err
				}

				subtotal := product.SalePrice * int64(reqItem.Quantity)
				totalAmount += subtotal

				orderItems = append(orderItems, models.OrderItem{
					ProductID: product.ID,
					ItemType:  "sale",
					Quantity:  reqItem.Quantity,
					UnitPrice: product.SalePrice,
					Subtotal:  subtotal,
				})
			}
		}

		var notesPtr *string
		if strings.TrimSpace(req.CustomerNotes) != "" {
			n := strings.TrimSpace(req.CustomerNotes)
			notesPtr = &n
		}

		order := models.Order{
			OrderCode:     generateOrderCode(),
			UserID:        user.ID,
			OrderType:     orderType,
			RentalDays:    rentalDays,
			CustomerNotes: notesPtr,
			TotalAmount:   totalAmount,
			PaymentStatus: "unpaid",
			OrderStatus:   "menunggu_pembayaran",
		}
		if hasRental {
			order.RentalStartDate = &startDate
			order.RentalEndDate = &endDate
		}

		if err := tx.Create(&order).Error; err != nil {
			return err
		}

		for i := range orderItems {
			orderItems[i].OrderID = order.ID
		}
		if err := tx.Create(&orderItems).Error; err != nil {
			return err
		}

		snapResp, err := h.midtrans.CreateSnapTransaction(&order, &user)
		if err != nil {
			return fmt.Errorf("gagal membuat sesi pembayaran Midtrans: %w", err)
		}

		order.SnapToken = &snapResp.Token
		order.SnapRedirectURL = &snapResp.RedirectURL
		if err := tx.Save(&order).Error; err != nil {
			return err
		}

		createdOrder = order
		return nil
	})

	if err != nil {
		var valErr *orderValidationError
		if errors.As(err, &valErr) {
			return dto.JSONError(c, valErr.Status, valErr.Message, nil)
		}
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal memproses pesanan", err.Error())
	}

	detail := h.buildOrderDetail(&createdOrder)
	return dto.JSONSuccess(c, fiber.StatusCreated, "Pesanan berhasil dibuat. Silakan selesaikan pembayaran melalui Midtrans.", detail)
}

func (h *OrderHandler) ListOrders(c *fiber.Ctx) error {
	userID := c.Locals("user_id").(uint)
	role := c.Locals("role").(string)

	query := h.db.Model(&models.Order{})
	if role != "admin" {
		query = query.Where("user_id = ?", userID)
	}
	if orderStatus := strings.TrimSpace(c.Query("order_status")); orderStatus != "" {
		query = query.Where("order_status = ?", orderStatus)
	}
	if paymentStatus := strings.TrimSpace(c.Query("payment_status")); paymentStatus != "" {
		query = query.Where("payment_status = ?", paymentStatus)
	}

	var orders []models.Order
	if err := query.Order("created_at DESC").Find(&orders).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal mengambil daftar pesanan", err.Error())
	}

	results := make([]OrderDetailResponse, 0, len(orders))
	for i := range orders {
		results = append(results, h.buildOrderDetail(&orders[i]))
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Daftar pesanan berhasil diambil", results)
}

func (h *OrderHandler) GetOrderDetail(c *fiber.Ctx) error {
	userID := c.Locals("user_id").(uint)
	role := c.Locals("role").(string)

	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "ID pesanan tidak valid", nil)
	}

	var order models.Order
	if err := h.db.First(&order, id).Error; err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Pesanan tidak ditemukan", nil)
	}

	if role != "admin" && order.UserID != userID {
		return dto.JSONError(c, fiber.StatusForbidden, "Anda tidak memiliki akses ke pesanan ini", nil)
	}

	// Tarik status terbaru dari Midtrans Sandbox jika masih belum lunas
	if (order.PaymentStatus == "unpaid" || order.PaymentStatus == "pending") &&
		order.OrderStatus != "dibatalkan" {
		h.syncPaymentWithMidtrans(&order)
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Detail pesanan berhasil diambil", h.buildOrderDetail(&order))
}

func (h *OrderHandler) syncPaymentWithMidtrans(order *models.Order) {
	statusResp, err := h.midtrans.GetTransactionStatus(order.OrderCode)
	if err != nil {
		return
	}

	txStatus := statusResp.TransactionStatus
	isSettled := txStatus == "settlement" || (txStatus == "capture" && statusResp.FraudStatus == "accept")
	if !isSettled {
		return
	}

	_ = h.db.Transaction(func(tx *gorm.DB) error {
		order.PaymentStatus = "paid"
		if order.OrderStatus == "menunggu_pembayaran" {
			order.OrderStatus = "dikonfirmasi"
		}

		var items []models.OrderItem
		tx.Where("order_id = ?", order.ID).Find(&items)
		for _, item := range items {
			if item.ItemType == "rental" && item.EquipmentUnitID != nil {
				tx.Model(&models.EquipmentUnit{}).
					Where("id = ?", *item.EquipmentUnitID).
					Update("condition_status", "Dipesan")
			}
		}

		return tx.Save(order).Error
	})
}

func (h *OrderHandler) buildOrderDetail(order *models.Order) OrderDetailResponse {
	var user models.User
	_ = h.db.First(&user, order.UserID).Error

	var items []models.OrderItem
	h.db.Where("order_id = ?", order.ID).Find(&items)

	itemDetails := make([]OrderItemDetailResponse, 0, len(items))
	for _, item := range items {
		var prod models.Product
		_ = h.db.First(&prod, item.ProductID).Error

		var unitPtr *models.EquipmentUnit
		if item.EquipmentUnitID != nil {
			var unit models.EquipmentUnit
			if err := h.db.First(&unit, *item.EquipmentUnitID).Error; err == nil {
				unitPtr = &unit
			}
		}

		itemDetails = append(itemDetails, OrderItemDetailResponse{
			OrderItem:     item,
			Product:       &prod,
			EquipmentUnit: unitPtr,
		})
	}

	msg := fmt.Sprintf(
		"Halo Admin frameflow, saya ingin konfirmasi pesanan *%s* dengan total tagihan *Rp %d* (Status Pembayaran: %s).",
		order.OrderCode,
		order.TotalAmount,
		order.PaymentStatus,
	)
	waLink := fmt.Sprintf("https://wa.me/%s?text=%s", h.cfg.AdminWhatsAppNumber, url.QueryEscape(msg))

	return OrderDetailResponse{
		Order:        *order,
		User:         &user,
		Items:        itemDetails,
		WhatsAppLink: waLink,
	}
}

func generateOrderCode() string {
	n, err := rand.Int(rand.Reader, big.NewInt(9000))
	num := 1000
	if err == nil {
		num = int(n.Int64()) + 1000
	}
	return fmt.Sprintf("FF-%s-%04d", time.Now().Format("20060102"), num)
}