package main

import (
	"errors"
	"strings"
	"testing"
)

func TestSafeErrorPreservesDiagnosticAndRedactsSecrets(t *testing.T) {
	databaseURL := "postgres://dbuser:db-password-value@db.example.test/koffie"
	jwtSecret := "jwt-secret-value"
	aiKey := "gemini-api-key-value"
	internalKey := "internal-service-key-value"
	t.Setenv("DATABASE_URL", databaseURL)
	t.Setenv("POSTGRES_PASSWORD", "db-password-value")
	t.Setenv("POSTGRES_USER", "database-user-value")
	t.Setenv("JWT_SECRET", jwtSecret)
	t.Setenv("AI_SERVICE_API_KEY", aiKey)
	t.Setenv("INTERNAL_SERVICE_KEY", internalKey)

	got := safeError(errors.New("database initialization failed for " + databaseURL + "; JWT_SECRET=" + jwtSecret + "; AI_SERVICE_API_KEY=" + aiKey + "; INTERNAL_SERVICE_KEY=" + internalKey + "; POSTGRES_USER=database-user-value"))
	for _, secret := range []string{databaseURL, "db-password-value", "database-user-value", jwtSecret, aiKey, internalKey} {
		if strings.Contains(got, secret) {
			t.Fatalf("safeError leaked secret %q: %s", secret, got)
		}
	}
	if !strings.Contains(got, "database initialization failed") || !strings.Contains(got, "[REDACTED]") {
		t.Fatalf("expected useful redacted diagnostic, got %q", got)
	}
}

func TestSafeErrorRedactsConnectionCredentialsEvenWhenURLIsNotInEnvironment(t *testing.T) {
	got := safeError(errors.New("failed to parse postgres://someone:private-pass@db.example.test/app"))
	if strings.Contains(got, "private-pass") || strings.Contains(got, "someone:") {
		t.Fatalf("connection credentials leaked: %s", got)
	}
	if !strings.Contains(got, "failed to parse") {
		t.Fatalf("diagnostic was lost: %s", got)
	}
}
