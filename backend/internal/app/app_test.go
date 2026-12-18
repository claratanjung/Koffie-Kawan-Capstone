package app

import (
	"context"
	"testing"

	"github.com/koffi-kawan/platform-backend/internal/config"
)

func TestProductionRejectsMemoryDatabase(t *testing.T) {
	_, err := New(context.Background(), &config.Config{AppEnv: "production", DBDriver: "memory"})
	if err == nil {
		t.Fatal("expected production memory database configuration to be rejected")
	}
}
