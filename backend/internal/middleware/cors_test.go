package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestCORSAllowsConfiguredAndVercelPreviewOrigins(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.Use(CORS([]string{"https://koffie-kawan.vercel.app", "https://*.vercel.app"}))
	router.Any("/check", func(c *gin.Context) { c.Status(http.StatusOK) })

	tests := []struct {
		origin string
		want   string
	}{
		{"https://koffie-kawan.vercel.app", "https://koffie-kawan.vercel.app"},
		{"https://preview-123.vercel.app", "https://preview-123.vercel.app"},
		{"https://vercel.app", ""},
		{"https://evilvercel.app", ""},
		{"https://preview.other.com", ""},
	}
	for _, tc := range tests {
		req := httptest.NewRequest(http.MethodGet, "/check", nil)
		req.Header.Set("Origin", tc.origin)
		res := httptest.NewRecorder()
		router.ServeHTTP(res, req)
		if got := res.Header().Get("Access-Control-Allow-Origin"); got != tc.want {
			t.Errorf("origin %q: got allow-origin %q, want %q", tc.origin, got, tc.want)
		}
	}
}

func TestCORSPreservesPreflightSupport(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.Use(CORS([]string{"https://*.vercel.app"}))
	req := httptest.NewRequest(http.MethodOptions, "/api/v1/orders", nil)
	req.Header.Set("Origin", "https://preview-123.vercel.app")
	res := httptest.NewRecorder()
	router.ServeHTTP(res, req)
	if res.Code != http.StatusNoContent || res.Header().Get("Access-Control-Allow-Origin") != "https://preview-123.vercel.app" {
		t.Fatalf("unexpected preflight response: status=%d headers=%v", res.Code, res.Header())
	}
}
