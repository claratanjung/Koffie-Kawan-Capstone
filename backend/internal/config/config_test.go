package config

import (
	"testing"
)

func TestProductionConfigDoesNotRequireAIService(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("DB_DRIVER", "postgres")
	t.Setenv("JWT_SECRET", "01234567890123456789012345678901")
	t.Setenv("AI_SERVICE_URL", "")
	t.Setenv("AI_SERVICE_API_KEY", "")

	cfg, err := Load()
	if err != nil {
		t.Fatalf("production config should load without AI service: %v", err)
	}
	if cfg.AIServiceURL != "" || cfg.AIServiceAPIKey != "" {
		t.Fatalf("expected AI integration to remain unconfigured, got URL %q and non-empty key=%t", cfg.AIServiceURL, cfg.AIServiceAPIKey != "")
	}
}
