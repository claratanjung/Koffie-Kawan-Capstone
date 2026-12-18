package tests

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"

	"github.com/koffi-kawan/platform-backend/internal/model"
)

func TestOwnerCanCreateCashierAndDuplicateAccountsAreRejected(t *testing.T) {
	srv, jwtManager := setupTestServer()
	ownerToken := issueTestToken(t, jwtManager, "owner-id", "owner@example.test", "pemilik")
	createPayload := map[string]any{
		"name": "Kasir Baru", "email": "cashier-new@example.test", "username": "cashier-new",
		"password": "cashier-secret-123", "role": "kasir",
	}

	anonymous := performJSON(srv, http.MethodPost, "/api/v1/users", "", createPayload)
	if anonymous.Code != http.StatusUnauthorized {
		t.Fatalf("anonymous user creation expected 401, got %d", anonymous.Code)
	}

	created := performJSON(srv, http.MethodPost, "/api/v1/users", ownerToken, createPayload)
	if created.Code != http.StatusCreated {
		t.Fatalf("owner user creation expected 201, got %d: %s", created.Code, created.Body.String())
	}
	var envelope struct {
		Data model.User `json:"data"`
	}
	if err := json.Unmarshal(created.Body.Bytes(), &envelope); err != nil {
		t.Fatalf("decode created user: %v", err)
	}
	if envelope.Data.Role != "kasir" || envelope.Data.Username != "cashier-new" || envelope.Data.PasswordHash != "" {
		t.Fatalf("unexpected or sensitive created user response: %+v", envelope.Data)
	}
	if got := created.Body.String(); containsAny(got, "cashier-secret-123", "password_hash") {
		t.Fatalf("created user response leaked password material: %s", got)
	}

	login := performJSON(srv, http.MethodPost, "/api/v1/auth/login", "", map[string]any{
		"username": "cashier-new", "password": "cashier-secret-123",
	})
	if login.Code != http.StatusOK {
		t.Fatalf("created cashier could not log in; expected 200, got %d: %s", login.Code, login.Body.String())
	}
	listed := performJSON(srv, http.MethodGet, "/api/v1/users", ownerToken, nil)
	if listed.Code != http.StatusOK || strings.Contains(listed.Body.String(), "password_hash") || strings.Contains(listed.Body.String(), "cashier-secret-123") {
		t.Fatalf("owner user list should return safe user data, got %d: %s", listed.Code, listed.Body.String())
	}

	duplicateUsername := performJSON(srv, http.MethodPost, "/api/v1/users", ownerToken, map[string]any{
		"name": "Kasir Lain", "email": "cashier-other@example.test", "username": "CASHIER-NEW",
		"password": "another-secret-123", "role": "kasir",
	})
	if duplicateUsername.Code != http.StatusConflict {
		t.Fatalf("duplicate username expected 409, got %d: %s", duplicateUsername.Code, duplicateUsername.Body.String())
	}

	duplicateEmail := performJSON(srv, http.MethodPost, "/api/v1/users", ownerToken, map[string]any{
		"name": "Kasir Lain", "email": "CASHIER-NEW@example.test", "username": "cashier-other",
		"password": "another-secret-123", "role": "kasir",
	})
	if duplicateEmail.Code != http.StatusConflict {
		t.Fatalf("duplicate email expected 409, got %d: %s", duplicateEmail.Code, duplicateEmail.Body.String())
	}

	invalidRole := performJSON(srv, http.MethodPost, "/api/v1/users", ownerToken, map[string]any{
		"name": "Admin Baru", "email": "admin@example.test", "username": "admin-new",
		"password": "another-secret-123", "role": "admin",
	})
	if invalidRole.Code != http.StatusBadRequest {
		t.Fatalf("unsupported role expected 400, got %d: %s", invalidRole.Code, invalidRole.Body.String())
	}
}

func TestCashierCannotCreateOrReadManagedUsers(t *testing.T) {
	srv, jwtManager := setupTestServer()
	cashierToken := issueTestToken(t, jwtManager, "cashier-id", "cashier@example.test", "kasir")
	for _, tc := range []struct {
		method string
		path   string
		body   any
	}{
		{http.MethodPost, "/api/v1/users", map[string]any{"name": "Someone", "email": "someone@example.test", "username": "someone", "password": "some-password", "role": "pemilik"}},
		{http.MethodGet, "/api/v1/users", nil},
	} {
		response := performJSON(srv, tc.method, tc.path, cashierToken, tc.body)
		if response.Code != http.StatusForbidden {
			t.Errorf("cashier %s %s expected 403, got %d: %s", tc.method, tc.path, response.Code, response.Body.String())
		}
	}
}

func containsAny(value string, parts ...string) bool {
	for _, part := range parts {
		if strings.Contains(value, part) {
			return true
		}
	}
	return false
}
