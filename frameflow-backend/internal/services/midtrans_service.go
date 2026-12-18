package services

import (
	"bytes"
	"crypto/sha512"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"frameflow-backend/internal/config"
	"frameflow-backend/internal/models"
)

type MidtransService struct {
	cfg        *config.Config
	httpClient *http.Client
}

type MidtransStatusResponse struct {
	OrderID           string `json:"order_id"`
	TransactionStatus string `json:"transaction_status"`
	FraudStatus       string `json:"fraud_status"`
	PaymentType       string `json:"payment_type"`
	GrossAmount       string `json:"gross_amount"`
	StatusCode        string `json:"status_code"`
}

type SnapResponse struct {
	Token       string `json:"token"`
	RedirectURL string `json:"redirect_url"`
}

func NewMidtransService(cfg *config.Config) *MidtransService {
	return &MidtransService{
		cfg:        cfg,
		httpClient: &http.Client{Timeout: 20 * time.Second},
	}
}

func (m *MidtransService) CreateSnapTransaction(order *models.Order, user *models.User) (*SnapResponse, error) {
	if m.cfg.MidtransServerKey == "" {
		mockToken := fmt.Sprintf("mock-snap-%s", strings.ToLower(order.OrderCode))
		mockURL := fmt.Sprintf("https://app.sandbox.midtrans.com/snap/v2/vtweb/%s", mockToken)
		return &SnapResponse{
			Token:       mockToken,
			RedirectURL: mockURL,
		}, nil
	}

	snapEndpoint := "https://app.sandbox.midtrans.com/snap/v1/transactions"
	if m.cfg.MidtransIsProduction {
		snapEndpoint = "https://app.midtrans.com/snap/v1/transactions"
	}

	payload := map[string]interface{}{
		"transaction_details": map[string]interface{}{
			"order_id":     order.OrderCode,
			"gross_amount": order.TotalAmount,
		},
		"customer_details": map[string]interface{}{
			"first_name": user.FullName,
			"email":      user.Email,
			"phone":      user.PhoneNumber,
		},
	}

	jsonBody, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequest(http.MethodPost, snapEndpoint, bytes.NewReader(jsonBody))
	if err != nil {
		return nil, err
	}

	authString := base64.StdEncoding.EncodeToString([]byte(m.cfg.MidtransServerKey + ":"))
	req.Header.Set("Authorization", "Basic "+authString)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")

	resp, err := m.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("gagal menghubungi Midtrans Snap API: %w", err)
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(resp.Body)
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("Midtrans Snap API error (%d): %s", resp.StatusCode, string(bodyBytes))
	}

	var snapResp SnapResponse
	if err := json.Unmarshal(bodyBytes, &snapResp); err != nil {
		return nil, fmt.Errorf("gagal parsing response Midtrans Snap: %w", err)
	}

	return &snapResp, nil
}

func (m *MidtransService) VerifyWebhookSignature(orderID, statusCode, grossAmount, signatureKey string) bool {
	serverKey := strings.TrimSpace(m.cfg.MidtransServerKey)
	if serverKey == "" {
		return false
	}
	raw := strings.TrimSpace(orderID) + strings.TrimSpace(statusCode) + strings.TrimSpace(grossAmount) + serverKey
	hash := sha512.Sum512([]byte(raw))
	expected := hex.EncodeToString(hash[:])

	if !strings.EqualFold(expected, strings.TrimSpace(signatureKey)) {
		fmt.Printf("[DEBUG MIDTRANS] raw=%q | recvSig=%s | expSig=%s\n", raw, signatureKey, expected)
		return false
	}
	return true
}

func (m *MidtransService) GetTransactionStatus(orderCode string) (*MidtransStatusResponse, error) {
	if m.cfg.MidtransServerKey == "" {
		return nil, fmt.Errorf("midtrans server key belum dikonfigurasi")
	}

	statusURL := fmt.Sprintf("https://api.sandbox.midtrans.com/v2/%s/status", orderCode)
	if m.cfg.MidtransIsProduction {
		statusURL = fmt.Sprintf("https://api.midtrans.com/v2/%s/status", orderCode)
	}

	req, err := http.NewRequest(http.MethodGet, statusURL, nil)
	if err != nil {
		return nil, err
	}

	authString := base64.StdEncoding.EncodeToString([]byte(m.cfg.MidtransServerKey + ":"))
	req.Header.Set("Authorization", "Basic "+authString)
	req.Header.Set("Accept", "application/json")

	resp, err := m.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("status belum tersedia di midtrans (%d)", resp.StatusCode)
	}

	var result MidtransStatusResponse
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}
	return &result, nil
}