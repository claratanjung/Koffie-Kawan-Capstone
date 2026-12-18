package handler

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
)

type healthTestDB struct{ err error }

func (db healthTestDB) Ping(context.Context) error { return db.err }

func TestHealthReturnsServiceUnavailableWhenDatabaseIsDown(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.GET("/health", NewHealthHandler("koffie-test", "test", healthTestDB{err: errors.New("private database detail")}).Check)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/health", nil))
	if w.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 for unavailable database, got %d", w.Code)
	}
	if w.Body.String() == "" || strings.Contains(w.Body.String(), "private database detail") {
		t.Fatalf("health error response is empty or leaked internal detail: %s", w.Body.String())
	}
}

func TestHealthReturnsOKWhenDatabaseIsHealthy(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.GET("/health", NewHealthHandler("koffie-test", "test", healthTestDB{}).Check)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/health", nil))
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for healthy database, got %d: %s", w.Code, w.Body.String())
	}
}
