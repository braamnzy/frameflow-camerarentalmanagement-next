package config

import (
	"os"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	Port                 string
	DatabaseURL          string
	JWTSecret            string
	CORSAllowedOrigins   string
	AppBaseURL           string
	SupabaseURL          string
	SupabaseServiceKey   string
	SupabaseKTPBucket    string
	MidtransServerKey    string
	MidtransIsProduction bool
	AdminWhatsAppNumber  string
}

func Load() *Config {
	_ = godotenv.Load()
	return &Config{
		Port:                 getEnv("PORT", "8080"),
		DatabaseURL:          getEnv("DATABASE_URL", ""),
		JWTSecret:            getEnv("JWT_SECRET", "frameflow-super-secret-jwt-key-2026"),
		CORSAllowedOrigins:   getEnv("CORS_ALLOWED_ORIGINS", "*"),
		AppBaseURL:           strings.TrimRight(getEnv("APP_BASE_URL", "http://localhost:8080"), "/"),
		SupabaseURL:          strings.TrimRight(getEnv("SUPABASE_URL", ""), "/"),
		SupabaseServiceKey:   getEnv("SUPABASE_SERVICE_ROLE_KEY", ""),
		SupabaseKTPBucket:    getEnv("SUPABASE_KTP_BUCKET", "frameflow-ktp"),
		MidtransServerKey:    getEnv("MIDTRANS_SERVER_KEY", ""),
		MidtransIsProduction: strings.EqualFold(getEnv("MIDTRANS_IS_PRODUCTION", "false"), "true"),
		AdminWhatsAppNumber:  getEnv("ADMIN_WHATSAPP_NUMBER", "6281234567890"),
	}
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}