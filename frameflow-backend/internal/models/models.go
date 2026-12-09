package models

import "time"

type User struct {
	ID               uint      `gorm:"primaryKey" json:"id"`
	FullName         string    `gorm:"size:120;not null" json:"full_name"`
	Email            string    `gorm:"size:120;unique;not null" json:"email"`
	PasswordHash     string    `gorm:"type:text;not null" json:"-"`
	PhoneNumber      string    `gorm:"size:25;not null" json:"phone_number"`
	Address          *string   `gorm:"type:text" json:"address"`
	Role             string    `gorm:"size:20;not null;default:customer" json:"role"`
	KTPNumber        *string   `gorm:"size:20" json:"ktp_number"`
	KTPImageURL      *string   `gorm:"type:text" json:"ktp_image_url"`
	KTPStatus        string    `gorm:"size:25;not null;default:unverified" json:"ktp_status"`
	KTPRejectionNote *string   `gorm:"type:text" json:"ktp_rejection_note"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`
}

type Category struct {
	ID          uint    `gorm:"primaryKey" json:"id"`
	Name        string  `gorm:"size:80;unique;not null" json:"name"`
	Slug        string  `gorm:"size:80;unique;not null" json:"slug"`
	Description *string `gorm:"type:text" json:"description"`
}

type Product struct {
	ID                uint                   `gorm:"primaryKey" json:"id"`
	CategoryID        uint                   `gorm:"not null" json:"category_id"`
	Name              string                 `gorm:"size:150;not null" json:"name"`
	Slug              string                 `gorm:"size:160;unique;not null" json:"slug"`
	Brand             string                 `gorm:"size:60;not null" json:"brand"`
	Description       string                 `gorm:"type:text;not null" json:"description"`
	Specifications    map[string]interface{} `gorm:"type:jsonb;serializer:json;default:'{}'" json:"specifications"`
	ImageURL          *string                `gorm:"type:text" json:"image_url"`
	MountType         string                 `gorm:"size:50;default:universal" json:"mount_type"`
	IsRentable        bool                   `gorm:"default:true" json:"is_rentable"`
	RentalPricePerDay int64                  `gorm:"default:0" json:"rental_price_per_day"`
	IsSellable        bool                   `gorm:"default:false" json:"is_sellable"`
	SalePrice         int64                  `gorm:"default:0" json:"sale_price"`
	SaleStock         int                    `gorm:"default:0" json:"sale_stock"`
	CreatedAt         time.Time              `json:"created_at"`
	UpdatedAt         time.Time              `json:"updated_at"`
}

type ProductCompatibility struct {
	ID                  uint   `gorm:"primaryKey" json:"id"`
	ProductID           uint   `gorm:"not null" json:"product_id"`
	CompatibleProductID uint   `gorm:"not null" json:"compatible_product_id"`
	CompatibilityNote   string `gorm:"size:200;default:'Native Mount (Langsung Pasang)'" json:"compatibility_note"`
}

type EquipmentUnit struct {
	ID              uint      `gorm:"primaryKey" json:"id"`
	ProductID       uint      `gorm:"not null" json:"product_id"`
	SerialNumber    string    `gorm:"size:80;unique;not null" json:"serial_number"`
	ConditionStatus string    `gorm:"size:30;not null;default:Tersedia" json:"condition_status"`
	ConditionNotes  *string   `gorm:"type:text" json:"condition_notes"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type Order struct {
	ID              uint       `gorm:"primaryKey" json:"id"`
	OrderCode       string     `gorm:"size:40;unique;not null" json:"order_code"`
	UserID          uint       `gorm:"not null" json:"user_id"`
	OrderType       string     `gorm:"size:20;not null" json:"order_type"`
	RentalStartDate *time.Time `gorm:"type:date" json:"rental_start_date"`
	RentalEndDate   *time.Time `gorm:"type:date" json:"rental_end_date"`
	RentalDays      int        `gorm:"default:0" json:"rental_days"`
	CustomerNotes   *string    `gorm:"type:text" json:"customer_notes"`
	TotalAmount     int64      `gorm:"not null" json:"total_amount"`
	PaymentStatus   string     `gorm:"size:25;not null;default:unpaid" json:"payment_status"`
	OrderStatus     string     `gorm:"size:30;not null;default:menunggu_pembayaran" json:"order_status"`
	SnapToken       *string    `gorm:"size:255" json:"snap_token"`
	SnapRedirectURL *string    `gorm:"type:text" json:"snap_redirect_url"`
	PickedUpAt      *time.Time `json:"picked_up_at"`
	ReturnedAt      *time.Time `json:"returned_at"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
}

type OrderItem struct {
	ID              uint   `gorm:"primaryKey" json:"id"`
	OrderID         uint   `gorm:"not null" json:"order_id"`
	ProductID       uint   `gorm:"not null" json:"product_id"`
	EquipmentUnitID *uint  `json:"equipment_unit_id"`
	ItemType        string `gorm:"size:15;not null" json:"item_type"`
	Quantity        int    `gorm:"not null;default:1" json:"quantity"`
	UnitPrice       int64  `gorm:"not null" json:"unit_price"`
	Subtotal        int64  `gorm:"not null" json:"subtotal"`
}

type PaymentLog struct {
	ID                uint                   `gorm:"primaryKey" json:"id"`
	OrderID           uint                   `gorm:"not null" json:"order_id"`
	MidtransOrderID   string                 `gorm:"size:60;not null" json:"midtrans_order_id"`
	TransactionStatus string                 `gorm:"size:40;not null" json:"transaction_status"`
	PaymentType       *string                `gorm:"size:40" json:"payment_type"`
	GrossAmount       string                 `gorm:"size:30;not null" json:"gross_amount"`
	RawPayload        map[string]interface{} `gorm:"type:jsonb;serializer:json;not null" json:"raw_payload"`
	CreatedAt         time.Time              `json:"created_at"`
}
