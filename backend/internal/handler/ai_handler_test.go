package handler

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/koffi-kawan/platform-backend/internal/model"
	"github.com/koffi-kawan/platform-backend/internal/service"
)

type captureAIService struct {
	request model.AIInferenceRequest
	called  bool
	result  *model.AIInferenceResponse
	err     error
}

func (s *captureAIService) RunInference(_ context.Context, req model.AIInferenceRequest) (*model.AIInferenceResponse, error) {
	s.called = true
	s.request = req
	if s.err != nil {
		return nil, s.err
	}
	if s.result != nil {
		return s.result, nil
	}
	return &model.AIInferenceResponse{Success: true, Result: map[string]interface{}{"intent": "tanya_stok", "reply": "stok"}}, nil
}

type fakeAIContextProvider struct {
	data *model.BootstrapData
	err  error
}

func (p *fakeAIContextProvider) Bootstrap(context.Context) (*model.BootstrapData, error) {
	return p.data, p.err
}

func invokeAIHandler(role string, body string, svc service.AIService, providers ...AIContextProvider) *httptest.ResponseRecorder {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	provider := AIContextProvider(&fakeAIContextProvider{data: &model.BootstrapData{}})
	if len(providers) > 0 {
		provider = providers[0]
	}
	h := NewAIHandler(svc, provider)
	r.POST("/ai", func(c *gin.Context) { c.Set("user_role", role); h.Inference(c) })
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/ai", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	r.ServeHTTP(w, req)
	return w
}

func TestAIHandlerOverridesClientRoleFromJWT(t *testing.T) {
	svc := &captureAIService{}
	body := `{"task":"chat","payload":{"message":"stok?","context":{"role":"kasir"}}}`
	w := invokeAIHandler("pemilik", body, svc)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w.Code, w.Body.String())
	}
	ctx, ok := svc.request.Payload["context"].(map[string]interface{})
	if !ok || ctx["role"] != "pemilik" {
		t.Fatalf("JWT role was not applied to context: %#v", svc.request.Payload["context"])
	}
}

func TestAIHandlerUsesDatabaseContextAndKeepsFullHistory(t *testing.T) {
	svc := &captureAIService{}
	data := &model.BootstrapData{
		Menu:   []model.Menu{{ID: "m1", Nama: "Kopi", Harga: 21000, Aktif: true}},
		Bahan:  []model.Bahan{{ID: "b1", Nama: "Kopi", Stok: 0, Satuan: "Kg"}},
		Orders: []model.Order{{ID: "old", Code: "TRX-OLD", CreatedAt: "2025-01-01T00:00:00Z", Paid: true, Total: 1000}},
	}
	provider := &fakeAIContextProvider{data: data}
	body := `{"task":"chat","payload":{"message":"omzet seluruh periode?","context":{"role":"kasir","orders":[]}}}`
	w := invokeAIHandler("pemilik", body, svc, provider)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w.Code, w.Body.String())
	}
	ctx, ok := svc.request.Payload["context"].(map[string]interface{})
	if !ok || ctx["role"] != "pemilik" {
		t.Fatalf("backend context/role missing: %#v", svc.request.Payload["context"])
	}
	orders, ok := ctx["orders"].([]model.Order)
	if !ok || len(orders) != 1 || orders[0].Code != "TRX-OLD" {
		t.Fatalf("database history was truncated or client data trusted: %#v", ctx["orders"])
	}
	stock, ok := ctx["stock"].([]map[string]interface{})
	if !ok || len(stock) != 0 {
		t.Fatalf("unverified zero stock must be omitted: %#v", ctx["stock"])
	}
}

func TestAIHandlerRejectsCashier(t *testing.T) {
	svc := &captureAIService{}
	w := invokeAIHandler("kasir", `{"task":"chat","payload":{"message":"omzet?"}}`, svc)
	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403, got %d", w.Code)
	}
	if svc.called {
		t.Fatal("AI service must not be called for cashier")
	}
}

func TestAIHandlerReportsUnconfiguredAIWithoutLeakingDetails(t *testing.T) {
	svc := &captureAIService{err: service.ErrAIServiceNotConfigured}
	w := invokeAIHandler("pemilik", `{"task":"chat","payload":{"message":"ringkas penjualan"}}`, svc)
	if w.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503, got %d: %s", w.Code, w.Body.String())
	}
	if !strings.Contains(w.Body.String(), "AI_SERVICE_URL") || strings.Contains(w.Body.String(), "localhost") {
		t.Fatalf("expected helpful safe configuration message, got %s", w.Body.String())
	}
}

func TestAIHandlerReportsUnavailableAIWithoutLeakingUpstreamDetails(t *testing.T) {
	svc := &captureAIService{err: errors.Join(service.ErrAIServiceUnavailable, errors.New("internal connection details"))}
	w := invokeAIHandler("pemilik", `{"task":"chat","payload":{"message":"ringkas penjualan"}}`, svc)
	if w.Code != http.StatusBadGateway {
		t.Fatalf("expected 502, got %d: %s", w.Code, w.Body.String())
	}
	if strings.Contains(w.Body.String(), "internal connection details") {
		t.Fatalf("upstream details leaked: %s", w.Body.String())
	}
}

func TestAIHandlerBlocksOrderIntent(t *testing.T) {
	svc := &captureAIService{result: &model.AIInferenceResponse{Success: true, Result: map[string]interface{}{"intent": "pesan_menu"}}}
	w := invokeAIHandler("pemilik", `{"task":"chat","payload":{"message":"pesan kopi"}}`, svc)
	if w.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422, got %d", w.Code)
	}
	var payload map[string]interface{}
	if err := json.Unmarshal(w.Body.Bytes(), &payload); err != nil {
		t.Fatal(err)
	}
}
