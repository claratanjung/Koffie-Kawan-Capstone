package service

import (
	"context"
	"math"
	"testing"

	"github.com/koffi-kawan/platform-backend/internal/model"
	"github.com/koffi-kawan/platform-backend/internal/repository"
)

func TestCalculateConsumptionConvertsRecipeUnitsToPurchaseUnits(t *testing.T) {
	recipes := []model.Recipe{
		{MenuID: "MNU-001", IngredientID: "BHN-001", Quantity: 18, Unit: "gr"},
		{MenuID: "MNU-004", IngredientID: "BHN-006", Quantity: 2, Unit: "botol"},
		{MenuID: "MNU-001", IngredientID: "BHN-021", Quantity: 1, Unit: "pcs"},
	}
	bahan := []model.Bahan{
		{ID: "BHN-001", Nama: "Biji Kopi", Satuan: "Kg", IsiPerSatuan: 1000},
		{ID: "BHN-006", Nama: "Yakult", Satuan: "Pak", IsiPerSatuan: 5},
		{ID: "BHN-021", Nama: "Gelas Plastik", Satuan: "Pak", IsiPerSatuan: 50},
	}
	got := calculateConsumption([]model.OrderItem{{MenuID: "MNU-001", Qty: 2}, {MenuID: "MNU-004", Qty: 1}}, recipes, bahan)
	want := map[string]float64{"BHN-001": 0.036, "BHN-006": 0.4, "BHN-021": 0.04}
	for id, expected := range want {
		if math.Abs(got[id]-expected) > 1e-9 {
			t.Fatalf("%s: got %v want %v", id, got[id], expected)
		}
	}
}

func TestCreateOrderUsesDatabaseMenuPriceAndName(t *testing.T) {
	svc := NewKoffieService(repository.NewMemoryKoffieRepository())
	order, err := svc.CreateOrder(context.Background(), model.CreateOrderRequest{
		Items: []model.OrderItem{{MenuID: "MNU-001", Name: "Harga palsu", Price: 1, Qty: 2}},
	})
	if err != nil {
		t.Fatal(err)
	}
	if order.Total != 42000 {
		t.Fatalf("total = %d, want 42000", order.Total)
	}
	if len(order.Items) != 1 || order.Items[0].Name != "Kopi Susu Kawan" || order.Items[0].Price != 21000 {
		t.Fatalf("order item not canonicalized: %#v", order.Items)
	}
}
