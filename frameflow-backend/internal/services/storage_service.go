package services

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"frameflow-backend/internal/config"
)

type StorageService struct {
	cfg        *config.Config
	httpClient *http.Client
}

func NewStorageService(cfg *config.Config) *StorageService {
	return &StorageService{
		cfg:        cfg,
		httpClient: &http.Client{Timeout: 20 * time.Second},
	}
}

func (s *StorageService) UploadKTP(filename string, contentType string, fileBytes []byte) (string, error) {
	if s.cfg.SupabaseURL != "" && s.cfg.SupabaseServiceKey != "" {
		uploadURL := fmt.Sprintf("%s/storage/v1/object/%s/%s", s.cfg.SupabaseURL, s.cfg.SupabaseKTPBucket, filename)
		req, err := http.NewRequest(http.MethodPost, uploadURL, bytes.NewReader(fileBytes))
		if err != nil {
			return "", fmt.Errorf("gagal membuat request Supabase Storage: %w", err)
		}

		req.Header.Set("Authorization", "Bearer "+s.cfg.SupabaseServiceKey)
		req.Header.Set("apikey", s.cfg.SupabaseServiceKey)
		req.Header.Set("Content-Type", contentType)
		req.Header.Set("x-upsert", "true")

		resp, err := s.httpClient.Do(req)
		if err != nil {
			return "", fmt.Errorf("gagal mengunggah KTP ke Supabase Storage: %w", err)
		}
		defer resp.Body.Close()

		if resp.StatusCode < 200 || resp.StatusCode >= 300 {
			body, _ := io.ReadAll(resp.Body)
			return "", fmt.Errorf("Supabase Storage error (%d): %s", resp.StatusCode, string(body))
		}

		publicURL := fmt.Sprintf("%s/storage/v1/object/public/%s/%s", s.cfg.SupabaseURL, s.cfg.SupabaseKTPBucket, filename)
		return publicURL, nil
	}

	_ = os.MkdirAll(filepath.Join("uploads", "ktp"), 0755)
	localPath := filepath.Join("uploads", "ktp", filename)
	if err := os.WriteFile(localPath, fileBytes, 0644); err != nil {
		return "", fmt.Errorf("gagal menyimpan file KTP secara lokal: %w", err)
	}

	return fmt.Sprintf("%s/uploads/ktp/%s", s.cfg.AppBaseURL, filename), nil
}