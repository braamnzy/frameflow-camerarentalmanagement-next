package handlers

import (
	"strconv"
	"strings"
	"time"

	"frameflow-backend/internal/dto"
	"frameflow-backend/internal/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type CatalogHandler struct {
	db *gorm.DB
}

func NewCatalogHandler(db *gorm.DB) *CatalogHandler {
	return &CatalogHandler{db: db}
}

type ProductCatalogResponse struct {
	models.Product
	Category           *models.Category `json:"category,omitempty"`
	AvailableUnitCount int64            `json:"available_unit_count"`
}

func (h *CatalogHandler) ListCategories(c *fiber.Ctx) error {
	var categories []models.Category
	if err := h.db.Order("id ASC").Find(&categories).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal mengambil daftar kategori", err.Error())
	}
	return dto.JSONSuccess(c, fiber.StatusOK, "Daftar kategori berhasil diambil", categories)
}

func (h *CatalogHandler) ListProducts(c *fiber.Ctx) error {
	query := h.db.Model(&models.Product{})

	if search := strings.TrimSpace(c.Query("search")); search != "" {
		like := "%" + strings.ToLower(search) + "%"
		query = query.Where("LOWER(name) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(description) LIKE ?", like, like, like)
	}
	if catID := strings.TrimSpace(c.Query("category_id")); catID != "" {
		query = query.Where("category_id = ?", catID)
	}
	if mountType := strings.TrimSpace(c.Query("mount_type")); mountType != "" {
		query = query.Where("mount_type = ?", mountType)
	}
	if itemType := strings.TrimSpace(c.Query("type")); itemType != "" {
		if itemType == "rental" {
			query = query.Where("is_rentable = ?", true)
		} else if itemType == "sale" {
			query = query.Where("is_sellable = ?", true)
		}
	}

	var products []models.Product
	if err := query.Order("id DESC").Find(&products).Error; err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal mengambil katalog produk", err.Error())
	}

	var categories []models.Category
	h.db.Find(&categories)
	catMap := make(map[uint]*models.Category)
	for i := range categories {
		catMap[categories[i].ID] = &categories[i]
	}

	result := make([]ProductCatalogResponse, 0, len(products))
	for _, p := range products {
		var count int64
		h.db.Model(&models.EquipmentUnit{}).
			Where("product_id = ? AND condition_status != ?", p.ID, "Maintenance").
			Count(&count)

		result = append(result, ProductCatalogResponse{
			Product:            p,
			Category:           catMap[p.CategoryID],
			AvailableUnitCount: count,
		})
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Katalog produk berhasil diambil", result)
}

func (h *CatalogHandler) GetProductDetail(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "ID produk tidak valid", nil)
	}

	var product models.Product
	if err := h.db.First(&product, id).Error; err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Produk tidak ditemukan", nil)
	}

	var category models.Category
	_ = h.db.First(&category, product.CategoryID).Error

	var units []models.EquipmentUnit
	h.db.Where("product_id = ?", product.ID).Order("id ASC").Find(&units)

	var compatibilities []models.ProductCompatibility
	h.db.Where("product_id = ?", product.ID).Find(&compatibilities)

	compatibleProducts := make([]fiber.Map, 0, len(compatibilities))
	for _, comp := range compatibilities {
		var compProd models.Product
		if err := h.db.First(&compProd, comp.CompatibleProductID).Error; err == nil {
			compatibleProducts = append(compatibleProducts, fiber.Map{
				"id":                 comp.ID,
				"compatibility_note": comp.CompatibilityNote,
				"product":            compProd,
			})
		}
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Detail produk berhasil diambil", fiber.Map{
		"product":             product,
		"category":            category,
		"compatible_products": compatibleProducts,
		"equipment_units":     units,
	})
}

func (h *CatalogHandler) CheckAvailability(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "ID produk tidak valid", nil)
	}

	startStr := strings.TrimSpace(c.Query("start_date"))
	endStr := strings.TrimSpace(c.Query("end_date"))
	if startStr == "" || endStr == "" {
		return dto.JSONError(c, fiber.StatusBadRequest, "Parameter start_date dan end_date (YYYY-MM-DD) wajib diisi", nil)
	}

	startDate, err := time.ParseInLocation("2006-01-02", startStr, time.Local)
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Format start_date harus YYYY-MM-DD", nil)
	}

	endDate, err := time.ParseInLocation("2006-01-02", endStr, time.Local)
	if err != nil {
		return dto.JSONError(c, fiber.StatusBadRequest, "Format end_date harus YYYY-MM-DD", nil)
	}

	if endDate.Before(startDate) {
		return dto.JSONError(c, fiber.StatusBadRequest, "Tanggal selesai sewa tidak boleh lebih awal dari tanggal mulai", nil)
	}

	var product models.Product
	if err := h.db.First(&product, id).Error; err != nil {
		return dto.JSONError(c, fiber.StatusNotFound, "Produk tidak ditemukan", nil)
	}

	availableUnits, err := FindAvailableUnits(h.db, uint(id), startDate, endDate, false)
	if err != nil {
		return dto.JSONError(c, fiber.StatusInternalServerError, "Gagal memeriksa ketersediaan unit", err.Error())
	}

	return dto.JSONSuccess(c, fiber.StatusOK, "Pengecekan ketersediaan unit berhasil", fiber.Map{
		"product_id":      product.ID,
		"product_name":    product.Name,
		"start_date":      startStr,
		"end_date":        endStr,
		"available_count": len(availableUnits),
		"available_units": availableUnits,
	})
}

func FindAvailableUnits(tx *gorm.DB, productID uint, startDate, endDate time.Time, lockForUpdate bool) ([]models.EquipmentUnit, error) {
	var units []models.EquipmentUnit

	subQuery := tx.Table("order_items").
		Select("order_items.equipment_unit_id").
		Joins("JOIN orders ON orders.id = order_items.order_id").
		Where("order_items.equipment_unit_id IS NOT NULL").
		Where("orders.order_status NOT IN ?", []string{"dibatalkan", "selesai"}).
		Where("orders.payment_status NOT IN ?", []string{"expired", "failed"}).
		Where("orders.rental_start_date <= ? AND orders.rental_end_date >= ?", endDate.Format("2006-01-02"), startDate.Format("2006-01-02"))

	q := tx.Where("product_id = ? AND condition_status != ?", productID, "Maintenance").
		Where("id NOT IN (?)", subQuery).
		Order("id ASC")

	if lockForUpdate {
		q = q.Set("gorm:query_option", "FOR UPDATE")
	}

	if err := q.Find(&units).Error; err != nil {
		return nil, err
	}
	return units, nil
}