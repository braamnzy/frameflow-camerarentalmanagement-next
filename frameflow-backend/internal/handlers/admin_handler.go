package handlers

import (
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"time"

	"frameflow-backend/internal/dto"
	"frameflow-backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type AdminHandler struct {
	db *gorm.DB
}

func NewAdminHandler(db *gorm.DB) *AdminHandler {
	return &AdminHandler{db: db}
}

func (h *AdminHandler) Dashboard(c *fiber.Ctx) error {
	var totalRevenue int64
	h.db.Model(&models.Order{}).
		Where("payment_status = ?", "paid").
		Select("COALESCE(SUM(total_amount), 0)").
		Scan(&totalRevenue)

	var activeRentals int64
	h.db.Model(&models.Order{}).
		Where("order_type IN ? AND order_status IN ?", []string{"rental", "mixed"}, []string{"dikonfirmasi", "sedang_disewa", "proses_kembali"}).
		Count(&activeRentals)

	var pendingKTPCount int64
	h.db.Model(&models.User{}).
		Where("role = ? AND ktp_status = ?", "customer", "pending").
		Count(&pendingKTPCount)

	type statusCount struct {
		ConditionStatus string
		Count           int64
	}
	var unitStats []statusCount
	h.db.Model(&models.EquipmentUnit{}).
		Select("condition_status, COUNT(*) as count").
		Group("condition_status").
		Scan(&unitStats)

	unitSummary := map[string]int64{
		"Tersedia":       0,
		"Dipesan":        0,
		"Disewa":         0,
		"Proses Kembali": 0,
		"Maintenance":    0,
	}
	for _, s := range unitStats {
		unitSummary[s.ConditionStatus] = s.Count
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Statistik dashboard berhasil diambil", fiber.Map{
		"total_revenue":      totalRevenue,
		"active_rentals":     activeRentals,
		"pending_ktp_count":  pendingKTPCount,
		"unit_status_counts": unitSummary,
	})
}

func (h *AdminHandler) ListCustomersKTP(c *fiber.Ctx) error {
	query := h.db.Model(&models.User{}).Where("role = ?", "customer")
	if status := strings.TrimSpace(c.Query("ktp_status")); status != "" {
		query = query.Where("ktp_status = ?", status)
	}

	var users []models.User
	if err := query.Order("updated_at DESC").Find(&users).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal mengambil daftar pelanggan", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Daftar pelanggan KTP berhasil diambil", users)
}

func (h *AdminHandler) VerifyCustomerKTP(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "ID pelanggan tidak valid", nil)
	}

	var req dto.VerifyKTPRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Payload verifikasi KTP tidak valid", err.Error())
	}

	if req.Action != "approve" && req.Action != "reject" {
		return dto.JSONError(c, fiber.StatusBadRequest, "action harus bernilai 'approve' atau 'reject'", nil)
	}

	var user models.User
	if err := h.db.First(&user, id).Error; err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Pelanggan tidak ditemukan", nil)
	}

	if req.Action == "approve" {
		user.KTPStatus = "verified"
		user.KTPRejectionNote = nil
	} else {
		if strings.TrimSpace(req.RejectionNote) == "" {
			return dto.JSONError(c, fiber.StatusBadRequest, "Alasan penolakan (rejection_note) wajib diisi jika KTP ditolak", nil)
		}
		note := strings.TrimSpace(req.RejectionNote)
		user.KTPStatus = "rejected"
		user.KTPRejectionNote = &note
	}

	if err := h.db.Save(&user).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal memperbarui status KTP pelanggan", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Status verifikasi KTP pelanggan berhasil diperbarui", user)
}

func (h *AdminHandler) CreateProduct(c *fiber.Ctx) error {
	var req dto.ProductUpsertRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Payload produk tidak valid", err.Error())
	}
	if req.CategoryID == 0 || strings.TrimSpace(req.Name) == "" || strings.TrimSpace(req.Brand) == "" {
		return dto.JSONError(c, fiber.StatusBadRequest, "category_id, name, dan brand wajib diisi", nil)
	}

	slug := strings.TrimSpace(req.Slug)
	if slug == "" {
		slug = slugify(req.Name) + "-" + fmt.Sprintf("%d", time.Now().Unix()%10000)
	}

	mount := strings.TrimSpace(req.MountType)
	if mount == "" {
		mount = "universal"
	}

	isRentable := true
	if req.IsRentable != nil {
		isRentable = *req.IsRentable
	}
	isSellable := false
	if req.IsSellable != nil {
		isSellable = *req.IsSellable
	}

	specs := map[string]interface{}{}
	if req.Specifications != nil {
		specs = req.Specifications
	}

	product := models.Product{
		CategoryID:        req.CategoryID,
		Name:              strings.TrimSpace(req.Name),
		Slug:              slug,
		Brand:             strings.TrimSpace(req.Brand),
		Description:       strings.TrimSpace(req.Description),
		Specifications:    specs,
		ImageURL:          req.ImageURL,
		MountType:         mount,
		IsRentable:        isRentable,
		RentalPricePerDay: req.RentalPricePerDay,
		IsSellable:        isSellable,
		SalePrice:         req.SalePrice,
		SaleStock:         req.SaleStock,
	}

	if err := h.db.Create(&product).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal menambahkan master produk", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusCreated, "Master produk berhasil ditambahkan", product)
}

func (h *AdminHandler) UpdateProduct(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "ID produk tidak valid", nil)
	}

	var product models.Product
	if err := h.db.First(&product, id).Error; err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Produk tidak ditemukan", nil)
	}

	var req dto.ProductUpsertRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Payload produk tidak valid", err.Error())
	}

	if req.CategoryID != 0 {
		product.CategoryID = req.CategoryID
	}
	if strings.TrimSpace(req.Name) != "" {
		product.Name = strings.TrimSpace(req.Name)
	}
	if strings.TrimSpace(req.Slug) != "" {
		product.Slug = strings.TrimSpace(req.Slug)
	}
	if strings.TrimSpace(req.Brand) != "" {
		product.Brand = strings.TrimSpace(req.Brand)
	}
	if strings.TrimSpace(req.Description) != "" {
		product.Description = strings.TrimSpace(req.Description)
	}
	if req.Specifications != nil {
		product.Specifications = req.Specifications
	}
	if req.ImageURL != nil {
		product.ImageURL = req.ImageURL
	}
	if strings.TrimSpace(req.MountType) != "" {
		product.MountType = strings.TrimSpace(req.MountType)
	}
	if req.IsRentable != nil {
		product.IsRentable = *req.IsRentable
	}
	product.RentalPricePerDay = req.RentalPricePerDay
	if req.IsSellable != nil {
		product.IsSellable = *req.IsSellable
	}
	product.SalePrice = req.SalePrice
	product.SaleStock = req.SaleStock

	if err := h.db.Save(&product).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal memperbarui master produk", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Master produk berhasil diperbarui", product)
}

func (h *AdminHandler) DeleteProduct(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "ID produk tidak valid", nil)
	}

	if err := h.db.Delete(&models.Product{}, id).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal menghapus produk (pastikan tidak terikat riwayat transaksi)", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Produk berhasil dihapus", nil)
}

func (h *AdminHandler) AddProductCompatibility(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "ID produk tidak valid", nil)
	}

	var req dto.AddCompatibilityRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Payload kompatibilitas tidak valid", err.Error())
	}

	if req.CompatibleProductID == 0 || uint(id) == req.CompatibleProductID {
		return dto.JSONError(c, fiber.StatusBadRequest, "compatible_product_id tidak valid", nil)
	}

	note := strings.TrimSpace(req.CompatibilityNote)
	if note == "" {
		note = "Native Mount (Langsung Pasang)"
	}

	comp := models.ProductCompatibility{
		ProductID:           uint(id),
		CompatibleProductID: req.CompatibleProductID,
		CompatibilityNote:   note,
	}

	if err := h.db.Create(&comp).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal menambahkan relasi kompatibilitas", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusCreated, "Relasi kompatibilitas berhasil ditambahkan", comp)
}

func (h *AdminHandler) CreateUnit(c *fiber.Ctx) error {
	var req dto.CreateUnitRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Payload unit fisik tidak valid", err.Error())
	}
	if req.ProductID == 0 || strings.TrimSpace(req.SerialNumber) == "" {
		return dto.JSONError(c, fiber.StatusBadRequest, "product_id dan serial_number wajib diisi", nil)
	}

	var notes *string
	if strings.TrimSpace(req.ConditionNotes) != "" {
		n := strings.TrimSpace(req.ConditionNotes)
		notes = &n
	}

	unit := models.EquipmentUnit{
		ProductID:       req.ProductID,
		SerialNumber:    strings.ToUpper(strings.TrimSpace(req.SerialNumber)),
		ConditionStatus: "Tersedia",
		ConditionNotes:  notes,
	}

	if err := h.db.Create(&unit).Error; err != nil {
		return dto.JSONError(c, fiber.StatusConflict, "Gagal menambahkan unit fisik (nomor seri kemungkinan sudah terdaftar)", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusCreated, "Unit fisik peralatan berhasil ditambahkan", unit)
}

func (h *AdminHandler) UpdateUnitStatus(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "ID unit tidak valid", nil)
	}

	var req dto.UpdateUnitStatusRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Status kondisi unit tidak valid", err.Error())
	}

	validStatuses := map[string]bool{
		"Tersedia":       true,
		"Dipesan":        true,
		"Disewa":         true,
		"Proses Kembali": true,
		"Maintenance":    true,
	}
	if !validStatuses[req.ConditionStatus] {
		return dto.JSONError(c, fiber.StatusBadRequest, "condition_status tidak sesuai enum Master Contract", nil)
	}

	var unit models.EquipmentUnit
	if err := h.db.First(&unit, id).Error; err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Unit fisik tidak ditemukan", nil)
	}

	unit.ConditionStatus = req.ConditionStatus
	if req.ConditionNotes != nil {
		unit.ConditionNotes = req.ConditionNotes
	}

	if err := h.db.Save(&unit).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal memperbarui status unit fisik", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Status kondisi unit berhasil diperbarui", unit)
}

func (h *AdminHandler) UpdateOrderStatus(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "ID pesanan tidak valid", nil)
	}

	var req dto.UpdateOrderStatusRequest
	if err := c.BodyParser(&req); err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Status pesanan tidak valid", err.Error())
	}

	validOrderStatuses := map[string]bool{
		"dikonfirmasi":   true,
		"sedang_disewa":  true,
		"proses_kembali": true,
		"selesai":        true,
		"dibatalkan":     true,
	}
	if !validOrderStatuses[req.OrderStatus] {
		return dto.JSONError(c, fiber.StatusBadRequest, "order_status tidak valid", nil)
	}

	var updatedOrder models.Order

	err = h.db.Transaction(func(tx *gorm.DB) error {
		var order models.Order
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&order, id).Error; err != nil {
			return err
		}

		var items []models.OrderItem
		tx.Where("order_id = ?", order.ID).Find(&items)

		prevStatus := order.OrderStatus
		now := time.Now()
		order.OrderStatus = req.OrderStatus

		switch req.OrderStatus {
		case "dikonfirmasi":
			for _, item := range items {
				if item.ItemType == "rental" && item.EquipmentUnitID != nil {
					tx.Model(&models.EquipmentUnit{}).Where("id = ?", *item.EquipmentUnitID).Update("condition_status", "Dipesan")
				}
			}
		case "sedang_disewa":
			order.PickedUpAt = &now
			for _, item := range items {
				if item.ItemType == "rental" && item.EquipmentUnitID != nil {
					tx.Model(&models.EquipmentUnit{}).Where("id = ?", *item.EquipmentUnitID).Update("condition_status", "Disewa")
				}
			}
		case "proses_kembali":
			for _, item := range items {
				if item.ItemType == "rental" && item.EquipmentUnitID != nil {
					tx.Model(&models.EquipmentUnit{}).Where("id = ?", *item.EquipmentUnitID).Update("condition_status", "Proses Kembali")
				}
			}
		case "selesai":
			order.ReturnedAt = &now
			for _, item := range items {
				if item.ItemType == "rental" && item.EquipmentUnitID != nil {
					tx.Model(&models.EquipmentUnit{}).Where("id = ?", *item.EquipmentUnitID).Update("condition_status", "Tersedia")
				}
			}
		case "dibatalkan":
			if prevStatus != "dibatalkan" {
				for _, item := range items {
					if item.ItemType == "rental" && item.EquipmentUnitID != nil {
						tx.Model(&models.EquipmentUnit{}).Where("id = ?", *item.EquipmentUnitID).Update("condition_status", "Tersedia")
					} else if item.ItemType == "sale" {
						tx.Model(&models.Product{}).Where("id = ?", item.ProductID).
							Update("sale_stock", gorm.Expr("sale_stock + ?", item.Quantity))
					}
				}
			}
		}

		if err := tx.Save(&order).Error; err != nil {
			return err
		}
		updatedOrder = order
		return nil
	})

	if err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal memperbarui status pesanan", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Status operasional pesanan berhasil diperbarui", updatedOrder)
}

func (h *AdminHandler) Reports(c *fiber.Ctx) error {
	query := h.db.Model(&models.Order{}).Where("payment_status = ?", "paid")

	startDateStr := strings.TrimSpace(c.Query("start_date"))
	endDateStr := strings.TrimSpace(c.Query("end_date"))

	if startDateStr != "" {
		if start, err := time.ParseInLocation("2006-01-02", startDateStr, time.Local); err == nil {
			query = query.Where("created_at >= ?", start)
		}
	}
	if endDateStr != "" {
		if end, err := time.ParseInLocation("2006-01-02", endDateStr, time.Local); err == nil {
			endOfDay := end.Add(23*time.Hour + 59*time.Minute + 59*time.Second)
			query = query.Where("created_at <= ?", endOfDay)
		}
	}

	var orders []models.Order
	if err := query.Order("created_at DESC").Find(&orders).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal menyusun laporan transaksi", err.Error())
	}

	var totalRentalRevenue int64
	var totalSaleRevenue int64
	for _, o := range orders {
		var items []models.OrderItem
		h.db.Where("order_id = ?", o.ID).Find(&items)
		for _, item := range items {
			if item.ItemType == "rental" {
				totalRentalRevenue += item.Subtotal
			} else if item.ItemType == "sale" {
				totalSaleRevenue += item.Subtotal
			}
		}
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Laporan transaksi berhasil diambil", fiber.Map{
		"start_date":           startDateStr,
		"end_date":             endDateStr,
		"total_transactions":   len(orders),
		"total_rental_revenue": totalRentalRevenue,
		"total_sale_revenue":   totalSaleRevenue,
		"grand_total_revenue":  totalRentalRevenue + totalSaleRevenue,
		"orders":               orders,
	})
}

var nonAlnumRegex = regexp.MustCompile(`[^a-z0-9]+`)

func slugify(s string) string {
	slug := strings.ToLower(strings.TrimSpace(s))
	slug = nonAlnumRegex.ReplaceAllString(slug, "-")
	return strings.Trim(slug, "-")
}