package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/koffi-kawan/platform-backend/internal/model"
)

func performJSON(srv http.Handler, method, path, token string, body any) *httptest.ResponseRecorder {
	var encoded []byte
	if body != nil {
		encoded, _ = json.Marshal(body)
	}
	req := httptest.NewRequest(method, path, bytes.NewReader(encoded))
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	w := httptest.NewRecorder()
	srv.ServeHTTP(w, req)
	return w
}

func registerTestCashier(t *testing.T, srv http.Handler, ownerToken, email string) model.AuthResponse {
	t.Helper()
	w := performJSON(srv, http.MethodPost, "/api/v1/auth/register", ownerToken, map[string]any{
		"name": "Cashier Test", "email": email, "password": "Cashier-test-123!",
	})
	if w.Code != http.StatusCreated {
		t.Fatalf("owner account creation returned %d: %s", w.Code, w.Body.String())
	}
	var envelope struct {
		Data model.AuthResponse `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &envelope); err != nil {
		t.Fatalf("decode created account: %v", err)
	}
	if envelope.Data.User.Role != "kasir" || envelope.Data.AccessToken == "" {
		t.Fatalf("owner account creation returned unexpected account: role=%q token-set=%v", envelope.Data.User.Role, envelope.Data.AccessToken != "")
	}
	return envelope.Data
}

func TestCashierBootstrapAndOrdersAreScopedToOwnTransactions(t *testing.T) {
	srv, jwtManager := setupTestServer()
	ownerToken := issueTestToken(t, jwtManager, "owner-1", "owner@example.com", "pemilik")
	cashierA := registerTestCashier(t, srv, ownerToken, "cashier-a@example.com")
	cashierB := registerTestCashier(t, srv, ownerToken, "cashier-b@example.com")

	created := performJSON(srv, http.MethodPost, "/api/v1/orders", cashierA.AccessToken, map[string]any{
		"source": "Kasir", "pay": false,
		"items": []map[string]any{{"menuId": "MNU-001", "name": "forged", "price": 1, "qty": 1}},
	})
	if created.Code != http.StatusCreated {
		t.Fatalf("cashier POS order creation returned %d: %s", created.Code, created.Body.String())
	}
	var createdEnvelope struct {
		Data model.Order `json:"data"`
	}
	if err := json.Unmarshal(created.Body.Bytes(), &createdEnvelope); err != nil {
		t.Fatalf("decode created order: %v", err)
	}
	orderID := createdEnvelope.Data.ID
	if createdEnvelope.Data.Cashier != "cashier-a@example.com" || createdEnvelope.Data.Total != 21000 {
		t.Fatalf("backend did not bind order to authenticated cashier/server menu: %+v", createdEnvelope.Data)
	}

	var cashierBootstrap struct {
		Data model.BootstrapData `json:"data"`
	}
	w := performJSON(srv, http.MethodGet, "/api/v1/bootstrap", cashierA.AccessToken, nil)
	if w.Code != http.StatusOK {
		t.Fatalf("cashier bootstrap returned %d", w.Code)
	}
	if err := json.Unmarshal(w.Body.Bytes(), &cashierBootstrap); err != nil {
		t.Fatalf("decode cashier bootstrap: %v", err)
	}
	if len(cashierBootstrap.Data.Menu) == 0 || len(cashierBootstrap.Data.Bahan) != 0 || len(cashierBootstrap.Data.Recipes) != 0 || len(cashierBootstrap.Data.StockLogs) != 0 {
		t.Fatalf("cashier bootstrap exposed unexpected operational data: menus=%d bahan=%d recipes=%d stockLogs=%d",
			len(cashierBootstrap.Data.Menu), len(cashierBootstrap.Data.Bahan), len(cashierBootstrap.Data.Recipes), len(cashierBootstrap.Data.StockLogs))
	}
	if len(cashierBootstrap.Data.Orders) != 1 || cashierBootstrap.Data.Orders[0].ID != orderID {
		t.Fatalf("cashier bootstrap should contain only the caller's order: %+v", cashierBootstrap.Data.Orders)
	}

	var cashierOrders struct {
		Data []model.Order `json:"data"`
	}
	w = performJSON(srv, http.MethodGet, "/api/v1/orders", cashierA.AccessToken, nil)
	if w.Code != http.StatusOK || json.Unmarshal(w.Body.Bytes(), &cashierOrders) != nil || len(cashierOrders.Data) != 1 || cashierOrders.Data[0].ID != orderID {
		t.Fatalf("cashier order list was not scoped to own transaction: status=%d body=%s", w.Code, w.Body.String())
	}
	if w = performJSON(srv, http.MethodGet, "/api/v1/orders/"+orderID, cashierB.AccessToken, nil); w.Code != http.StatusNotFound {
		t.Fatalf("other cashier should not read order detail, got %d", w.Code)
	}
	if w = performJSON(srv, http.MethodPatch, "/api/v1/orders/"+orderID+"/status", cashierB.AccessToken, map[string]any{"status": "selesai"}); w.Code != http.StatusNotFound {
		t.Fatalf("other cashier should not update order status, got %d", w.Code)
	}
	if w = performJSON(srv, http.MethodPost, "/api/v1/orders/"+orderID+"/pay", cashierB.AccessToken, map[string]any{"paymentMethod": "QRIS"}); w.Code != http.StatusNotFound {
		t.Fatalf("other cashier should not pay order, got %d", w.Code)
	}
	if w = performJSON(srv, http.MethodPost, "/api/v1/orders", cashierB.AccessToken, map[string]any{
		"replaceId": orderID, "pay": false, "items": []map[string]any{{"menuId": "MNU-001", "qty": 1}},
	}); w.Code != http.StatusNotFound {
		t.Fatalf("other cashier should not replace order, got %d", w.Code)
	}

	var ownerBootstrap struct {
		Data model.BootstrapData `json:"data"`
	}
	w = performJSON(srv, http.MethodGet, "/api/v1/bootstrap", ownerToken, nil)
	if w.Code != http.StatusOK || json.Unmarshal(w.Body.Bytes(), &ownerBootstrap) != nil {
		t.Fatalf("owner bootstrap failed: status=%d body=%s", w.Code, w.Body.String())
	}
	if len(ownerBootstrap.Data.Bahan) == 0 || len(ownerBootstrap.Data.Recipes) == 0 || len(ownerBootstrap.Data.Orders) <= len(cashierBootstrap.Data.Orders) {
		t.Fatalf("owner did not receive full operational data: bahan=%d recipes=%d stockLogs=%d orders=%d",
			len(ownerBootstrap.Data.Bahan), len(ownerBootstrap.Data.Recipes), len(ownerBootstrap.Data.StockLogs), len(ownerBootstrap.Data.Orders))
	}
	if w = performJSON(srv, http.MethodGet, "/api/v1/orders/"+orderID, ownerToken, nil); w.Code != http.StatusOK {
		t.Fatalf("owner should read any order, got %d", w.Code)
	}
	var ownerOrders struct {
		Data []model.Order `json:"data"`
	}
	w = performJSON(srv, http.MethodGet, "/api/v1/orders", ownerToken, nil)
	if w.Code != http.StatusOK || json.Unmarshal(w.Body.Bytes(), &ownerOrders) != nil || len(ownerOrders.Data) <= len(cashierBootstrap.Data.Orders) {
		t.Fatalf("owner should list all orders, got %d: %s", w.Code, w.Body.String())
	}
	if w = performJSON(srv, http.MethodGet, "/api/v1/orders", cashierB.AccessToken, nil); w.Code != http.StatusOK || !bytes.Contains(w.Body.Bytes(), []byte(`"data":[]`)) {
		t.Fatalf("cashier with no orders should receive an empty list, got %d: %s", w.Code, w.Body.String())
	}
}

func TestOwnerOnlyIngredientAndStockEndpoints(t *testing.T) {
	srv, jwtManager := setupTestServer()
	ownerToken := issueTestToken(t, jwtManager, "owner-1", "owner@example.com", "pemilik")
	cashier := registerTestCashier(t, srv, ownerToken, "stock-cashier@example.com")

	readPaths := []string{"/api/v1/bahan", "/api/v1/stock-logs"}
	for _, path := range readPaths {
		if w := performJSON(srv, http.MethodGet, path, cashier.AccessToken, nil); w.Code != http.StatusForbidden {
			t.Errorf("cashier GET %s: expected 403, got %d", path, w.Code)
		}
		if w := performJSON(srv, http.MethodGet, path, ownerToken, nil); w.Code != http.StatusOK {
			t.Errorf("owner GET %s: expected 200, got %d", path, w.Code)
		}
	}

	mutations := []struct {
		method string
		path   string
		body   any
	}{
		{http.MethodPost, "/api/v1/bahan", map[string]any{"nama": "Bahan Uji", "kategori": "Bahan", "satuan": "kg", "qty": 10, "min": 1}},
		{http.MethodPut, "/api/v1/bahan/BHN-001", map[string]any{"stok": 10, "min": 1}},
		{http.MethodPost, "/api/v1/bahan/BHN-001/in", map[string]any{"qty": 2}},
		{http.MethodPost, "/api/v1/bahan/BHN-001/out", map[string]any{"qty": 1}},
	}
	for _, tc := range mutations {
		if w := performJSON(srv, tc.method, tc.path, cashier.AccessToken, tc.body); w.Code != http.StatusForbidden {
			t.Errorf("cashier %s %s: expected 403, got %d: %s", tc.method, tc.path, w.Code, w.Body.String())
		}
	}

	created := performJSON(srv, http.MethodPost, "/api/v1/bahan", ownerToken, map[string]any{
		"nama": "Bahan Uji", "kategori": "Bahan", "satuan": "kg", "qty": 10, "min": 1,
	})
	if created.Code != http.StatusCreated {
		t.Fatalf("owner create bahan returned %d: %s", created.Code, created.Body.String())
	}
	var createdEnvelope struct {
		Data model.Bahan `json:"data"`
	}
	if err := json.Unmarshal(created.Body.Bytes(), &createdEnvelope); err != nil {
		t.Fatalf("decode created bahan: %v", err)
	}
	id := createdEnvelope.Data.ID
	for _, tc := range []struct {
		method string
		path   string
		body   any
	}{
		{http.MethodPut, "/api/v1/bahan/" + id, map[string]any{"stok": 10, "min": 1}},
		{http.MethodPost, "/api/v1/bahan/" + id + "/in", map[string]any{"qty": 5}},
		{http.MethodPost, "/api/v1/bahan/" + id + "/out", map[string]any{"qty": 2}},
	} {
		if w := performJSON(srv, tc.method, tc.path, ownerToken, tc.body); w.Code != http.StatusOK {
			t.Errorf("owner %s %s: expected 200, got %d: %s", tc.method, tc.path, w.Code, w.Body.String())
		}
	}
}

func TestCashierCanCompletePOSCheckout(t *testing.T) {
	srv, jwtManager := setupTestServer()
	ownerToken := issueTestToken(t, jwtManager, "owner-1", "owner@example.com", "pemilik")
	cashier := registerTestCashier(t, srv, ownerToken, "pos-cashier@example.com")
	for _, id := range []string{"BHN-001", "BHN-002", "BHN-003", "BHN-004", "BHN-020", "BHN-021"} {
		w := performJSON(srv, http.MethodPut, "/api/v1/bahan/"+id, ownerToken, map[string]any{"stok": 10000, "min": 0})
		if w.Code != http.StatusOK {
			t.Fatalf("owner stock verification for POS fixture %s returned %d: %s", id, w.Code, w.Body.String())
		}
	}
	w := performJSON(srv, http.MethodPost, "/api/v1/orders", cashier.AccessToken, map[string]any{
		"source": "Kasir", "pay": true, "paymentMethod": "QRIS",
		"items": []map[string]any{{"menuId": "MNU-001", "name": "tampered", "price": 1, "qty": 1}},
	})
	if w.Code != http.StatusCreated {
		t.Fatalf("cashier paid checkout returned %d: %s", w.Code, w.Body.String())
	}
	var envelope struct {
		Data model.Order `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &envelope); err != nil {
		t.Fatalf("decode paid order: %v", err)
	}
	if !envelope.Data.Paid || envelope.Data.Cashier != "pos-cashier@example.com" || envelope.Data.Total != 21000 {
		t.Fatalf("unexpected paid POS order: %+v", envelope.Data)
	}
}
