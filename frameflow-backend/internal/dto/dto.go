package dto

import "github.com/gofiber/fiber/v2"

type APIResponse struct {
	Success bool        `json:"success"`
	Message string      `json:"message"`
	Data    interface{} `json:"data,omitempty"`
	Errors  interface{} `json:"errors,omitempty"`
}

func JSONSuccess(c *fiber.Ctx, status int, message string, data interface{}) error {
	return c.Status(status).JSON(APIResponse{
		Success: true,
		Message: message,
		Data:    data,
	})
}

func JSONError(c *fiber.Ctx, status int, message string, errs interface{}) error {
	return c.Status(status).JSON(APIResponse{
		Success: false,
		Message: message,
		Errors:  errs,
	})
}

type RegisterRequest struct {
	FullName    string `json:"full_name"`
	Email       string `json:"email"`
	Password    string `json:"password"`
	PhoneNumber string `json:"phone_number"`
	Address     string `json:"address"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type CreateOrderItemRequest struct {
	ProductID uint   `json:"product_id"`
	ItemType  string `json:"item_type"`
	Quantity  int    `json:"quantity"`
}

type CreateOrderRequest struct {
	RentalStartDate string                   `json:"rental_start_date"`
	RentalEndDate   string                   `json:"rental_end_date"`
	CustomerNotes   string                   `json:"customer_notes"`
	Items           []CreateOrderItemRequest `json:"items"`
}

type VerifyKTPRequest struct {
	Action        string `json:"action"`
	RejectionNote string `json:"rejection_note"`
}

type ProductUpsertRequest struct {
	CategoryID        uint                   `json:"category_id"`
	Name              string                 `json:"name"`
	Slug              string                 `json:"slug"`
	Brand             string                 `json:"brand"`
	Description       string                 `json:"description"`
	Specifications    map[string]interface{} `json:"specifications"`
	ImageURL          *string                `json:"image_url"`
	MountType         string                 `json:"mount_type"`
	IsRentable        *bool                  `json:"is_rentable"`
	RentalPricePerDay int64                  `json:"rental_price_per_day"`
	IsSellable        *bool                  `json:"is_sellable"`
	SalePrice         int64                  `json:"sale_price"`
	SaleStock         int                    `json:"sale_stock"`
}

type AddCompatibilityRequest struct {
	CompatibleProductID uint   `json:"compatible_product_id"`
	CompatibilityNote   string `json:"compatibility_note"`
}

type CreateUnitRequest struct {
	ProductID      uint   `json:"product_id"`
	SerialNumber   string `json:"serial_number"`
	ConditionNotes string `json:"condition_notes"`
}

type UpdateUnitStatusRequest struct {
	ConditionStatus string  `json:"condition_status"`
	ConditionNotes  *string `json:"condition_notes"`
}

type UpdateOrderStatusRequest struct {
	OrderStatus string `json:"order_status"`
}

type MidtransWebhookPayload struct {
	TransactionTime   string `json:"transaction_time"`
	TransactionStatus string `json:"transaction_status"`
	TransactionID     string `json:"transaction_id"`
	StatusMessage     string `json:"status_message"`
	StatusCode        string `json:"status_code"`
	SignatureKey      string `json:"signature_key"`
	PaymentType       string `json:"payment_type"`
	OrderID           string `json:"order_id"`
	GrossAmount       string `json:"gross_amount"`
	FraudStatus       string `json:"fraud_status"`
}