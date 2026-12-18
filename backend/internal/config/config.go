package config

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

// Config holds all configuration for the application.
type Config struct {
	AppName string
	AppEnv  string
	AppPort string

	DBDriver          string
	DatabaseURL       string
	DBMaxConns        int32
	DBMinConns        int32
	DBMaxConnLifetime time.Duration
	DBMaxConnIdleTime time.Duration

	JWTSecret    string
	JWTExpiresIn time.Duration

	CORSAllowedOrigins []string
	RateLimitRPS       float64
	RateLimitBurst     int

	AIServiceURL           string
	AIServiceAPIKey        string
	AIServiceTimeout       time.Duration
	BootstrapOwnerUsername string
	BootstrapOwnerEmail    string
	BootstrapOwnerPassword string
}

// Load reads configuration from .env (if present) and environment variables.
func Load() (*Config, error) {
	_ = godotenv.Load()

	jwtExpiresIn, err := time.ParseDuration(getEnv("JWT_EXPIRES_IN", "24h"))
	if err != nil {
		return nil, fmt.Errorf("invalid JWT_EXPIRES_IN duration: %w", err)
	}

	aiTimeout, err := time.ParseDuration(getEnv("AI_SERVICE_TIMEOUT", "30s"))
	if err != nil {
		return nil, fmt.Errorf("invalid AI_SERVICE_TIMEOUT duration: %w", err)
	}

	dbMaxLifetime, err := time.ParseDuration(getEnv("DB_MAX_CONN_LIFETIME", "1h"))
	if err != nil {
		return nil, fmt.Errorf("invalid DB_MAX_CONN_LIFETIME: %w", err)
	}

	dbMaxIdleTime, err := time.ParseDuration(getEnv("DB_MAX_CONN_IDLE_TIME", "30m"))
	if err != nil {
		return nil, fmt.Errorf("invalid DB_MAX_CONN_IDLE_TIME: %w", err)
	}

	cfg := &Config{
		AppName:                getEnv("APP_NAME", "platform-backend"),
		AppEnv:                 getEnv("APP_ENV", "development"),
		AppPort:                getEnv("APP_PORT", "8080"),
		DBDriver:               strings.ToLower(getEnv("DB_DRIVER", "auto")),
		DatabaseURL:            getEnv("DATABASE_URL", "postgres://user:password@localhost:5432/platform_db?sslmode=disable"),
		DBMaxConns:             int32(getEnvInt("DB_MAX_CONNS", 25)),
		DBMinConns:             int32(getEnvInt("DB_MIN_CONNS", 5)),
		DBMaxConnLifetime:      dbMaxLifetime,
		DBMaxConnIdleTime:      dbMaxIdleTime,
		JWTSecret:              getEnv("JWT_SECRET", "change-me"),
		JWTExpiresIn:           jwtExpiresIn,
		CORSAllowedOrigins:     splitCSV(getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5173,http://localhost:5174,https://*.vercel.app")),
		RateLimitRPS:           float64(getEnvInt("RATE_LIMIT_RPS", 20)),
		RateLimitBurst:         getEnvInt("RATE_LIMIT_BURST", 40),
		AIServiceURL:           getEnv("AI_SERVICE_URL", "http://localhost:8000"),
		AIServiceAPIKey:        getEnv("AI_SERVICE_API_KEY", ""),
		AIServiceTimeout:       aiTimeout,
		BootstrapOwnerUsername: getEnv("BOOTSTRAP_OWNER_USERNAME", ""),
		BootstrapOwnerEmail:    getEnv("BOOTSTRAP_OWNER_EMAIL", ""),
		BootstrapOwnerPassword: getEnv("BOOTSTRAP_OWNER_PASSWORD", ""),
	}

	bootstrapFields := 0
	for _, value := range []string{cfg.BootstrapOwnerUsername, cfg.BootstrapOwnerEmail, cfg.BootstrapOwnerPassword} {
		if value != "" {
			bootstrapFields++
		}
	}
	if bootstrapFields != 0 && bootstrapFields != 3 {
		return nil, fmt.Errorf("BOOTSTRAP_OWNER_USERNAME, BOOTSTRAP_OWNER_EMAIL, and BOOTSTRAP_OWNER_PASSWORD must be configured together")
	}
	if cfg.AppEnv == "production" {
		if len(cfg.JWTSecret) < 32 || cfg.JWTSecret == "change-me" {
			return nil, fmt.Errorf("JWT_SECRET must contain at least 32 characters in production")
		}
		if cfg.DBDriver == "memory" {
			return nil, fmt.Errorf("DB_DRIVER=memory is not allowed in production")
		}
		if cfg.AIServiceAPIKey == "" {
			return nil, fmt.Errorf("AI_SERVICE_API_KEY must be configured in production")
		}
		if bootstrapFields == 3 && len(cfg.BootstrapOwnerPassword) < 12 {
			return nil, fmt.Errorf("BOOTSTRAP_OWNER_PASSWORD must contain at least 12 characters")
		}
	}
	return cfg, nil
}

func getEnv(key, fallback string) string {
	if val, ok := os.LookupEnv(key); ok && strings.TrimSpace(val) != "" {
		return strings.TrimSpace(val)
	}
	return fallback
}

func getEnvInt(key string, fallback int) int {
	valStr := getEnv(key, "")
	if valStr == "" {
		return fallback
	}
	val, err := strconv.Atoi(valStr)
	if err != nil {
		return fallback
	}
	return val
}

func splitCSV(value string) []string {
	parts := strings.Split(value, ",")
	out := make([]string, 0, len(parts))
	for _, part := range parts {
		if trimmed := strings.TrimSpace(part); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}
