package service

import (
	"context"
	"strings"
	"testing"

	"github.com/koffi-kawan/platform-backend/internal/model"
	"github.com/koffi-kawan/platform-backend/internal/repository"
)

func TestStockInRequiresExplicitVerificationOfSeedZero(t *testing.T) {
	svc := NewKoffieService(repository.NewMemoryKoffieRepository())
	ctx := context.Background()
	if _, err := svc.StockIn(ctx, "BHN-001", model.StockAdjustRequest{Qty: 1}); err == nil || !strings.Contains(err.Error(), "stok opname") {
		t.Fatalf("expected unverified seed balance to be rejected, got %v", err)
	}
	if _, err := svc.UpdateBahan(ctx, "BHN-001", model.UpdateBahanRequest{Stok: 0, Min: 0}); err != nil {
		t.Fatal(err)
	}
	updated, err := svc.StockIn(ctx, "BHN-001", model.StockAdjustRequest{Qty: 1})
	if err != nil {
		t.Fatal(err)
	}
	if updated.Stok != 1 {
		t.Fatalf("stock = %v, want 1", updated.Stok)
	}
}
