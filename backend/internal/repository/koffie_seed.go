package repository

import (
	"fmt"
	"time"

	"github.com/koffi-kawan/platform-backend/internal/model"
)

func strPtr(value string) *string { return &value }

func intPtr(value int) *int { return &value }

// DefaultSeedMenus mirrors the canonical menu master in the project workbook.
func DefaultSeedMenus() []model.Menu {
	return []model.Menu{
		{ID: "MNU-001", Nama: "Kopi Susu Kawan", Kategori: "Minuman", Grup: "Minuman", Harga: 21000, Aktif: true},
		{ID: "MNU-002", Nama: "Kopi Susu Jawa", Kategori: "Minuman", Grup: "Minuman", Harga: 21000, Aktif: true},
		{ID: "MNU-003", Nama: "Kopi Susu Pisang", Kategori: "Minuman", Grup: "Minuman", Harga: 21000, Aktif: true},
		{ID: "MNU-004", Nama: "Yakult", Kategori: "Minuman", Grup: "Minuman", Harga: 23000, Aktif: true},
		{ID: "MNU-005", Nama: "Mango Yakult", Kategori: "Minuman", Grup: "Minuman", Harga: 23000, Aktif: true},
		{ID: "MNU-006", Nama: "Lychee Yakult", Kategori: "Minuman", Grup: "Minuman", Harga: 23000, Aktif: true},
		{ID: "MNU-007", Nama: "Kiwi Yakult", Kategori: "Minuman", Grup: "Minuman", Harga: 23000, Aktif: true},
		{ID: "MNU-008", Nama: "Choco Banana", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-009", Nama: "Choco Hazelnut", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-010", Nama: "Choco Origin", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-011", Nama: "Chococinno", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-012", Nama: "Choco Pandan", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-013", Nama: "Redvelvet", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-014", Nama: "Matcha", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-015", Nama: "Strawberry", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-016", Nama: "Americano", Kategori: "Minuman", Grup: "Minuman", Harga: 21000, Aktif: true},
		{ID: "MNU-017", Nama: "Long Black", Kategori: "Minuman", Grup: "Minuman", Harga: 21000, Aktif: true},
		{ID: "MNU-018", Nama: "Cappuccino", Kategori: "Minuman", Grup: "Minuman", Harga: 21000, Aktif: true},
		{ID: "MNU-019", Nama: "Coffee Latte", Kategori: "Minuman", Grup: "Minuman", Harga: 21000, Aktif: true},
		{ID: "MNU-020", Nama: "Caramel", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-021", Nama: "Pandan", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-022", Nama: "Hazelnut", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-023", Nama: "Vanilla", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-024", Nama: "Butterscotch", Kategori: "Minuman", Grup: "Minuman", Harga: 24000, Aktif: true},
		{ID: "MNU-025", Nama: "Extra Espresso", Kategori: "Add-on", Grup: "Add-on", Harga: 4000, Aktif: true},
		{ID: "MNU-026", Nama: "Extra Sirup", Kategori: "Add-on", Grup: "Add-on", Harga: 6000, Aktif: true},
	}
}

// DefaultSeedBahan mirrors the 21 ingredients in the workbook. Stock starts at zero; perform stock opname before sales.
func DefaultSeedBahan() []model.Bahan {
	return []model.Bahan{
		{ID: "BHN-001", Kode: "BHN-001", Nama: "Biji Kopi", Kategori: "Kopi", Satuan: "Kg", SatuanResep: "gr", IsiPerSatuan: 1000.0, HargaBeli: 150000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-002", Kode: "BHN-002", Nama: "Susu UHT", Kategori: "Produk Susu", Satuan: "Kotak", SatuanResep: "ml", IsiPerSatuan: 1000.0, HargaBeli: 18000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-003", Kode: "BHN-003", Nama: "Susu Kental Manis (SKM)", Kategori: "Produk Susu", Satuan: "Kaleng", SatuanResep: "gr", IsiPerSatuan: 370.0, HargaBeli: 13000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-004", Kode: "BHN-004", Nama: "Gula Aren", Kategori: "Pemanis", Satuan: "Kg", SatuanResep: "gr", IsiPerSatuan: 1000.0, HargaBeli: 35000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-005", Kode: "BHN-005", Nama: "Gula Pasir", Kategori: "Pemanis", Satuan: "Kg", SatuanResep: "gr", IsiPerSatuan: 1000.0, HargaBeli: 17000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-006", Kode: "BHN-006", Nama: "Yakult", Kategori: "Produk Susu", Satuan: "Pak", SatuanResep: "botol", IsiPerSatuan: 5.0, HargaBeli: 11000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-007", Kode: "BHN-007", Nama: "Sirup Pisang", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 65000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-008", Kode: "BHN-008", Nama: "Sirup Mangga", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 65000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-009", Kode: "BHN-009", Nama: "Sirup Lychee", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 65000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-010", Kode: "BHN-010", Nama: "Sirup Kiwi", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 65000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-011", Kode: "BHN-011", Nama: "Sirup Strawberry", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 65000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-012", Kode: "BHN-012", Nama: "Sirup Pandan", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 65000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-013", Kode: "BHN-013", Nama: "Sirup Hazelnut", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 90000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-014", Kode: "BHN-014", Nama: "Sirup Vanilla", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 90000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-015", Kode: "BHN-015", Nama: "Sirup Caramel", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 90000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-016", Kode: "BHN-016", Nama: "Sirup Butterscotch", Kategori: "Pemanis/Perasa", Satuan: "Botol", SatuanResep: "ml", IsiPerSatuan: 750.0, HargaBeli: 90000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-017", Kode: "BHN-017", Nama: "Bubuk Cokelat", Kategori: "Bubuk Rasa", Satuan: "Kg", SatuanResep: "gr", IsiPerSatuan: 1000.0, HargaBeli: 85000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-018", Kode: "BHN-018", Nama: "Bubuk Matcha", Kategori: "Bubuk Rasa", Satuan: "Kg", SatuanResep: "gr", IsiPerSatuan: 1000.0, HargaBeli: 180000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-019", Kode: "BHN-019", Nama: "Bubuk Redvelvet", Kategori: "Bubuk Rasa", Satuan: "Kg", SatuanResep: "gr", IsiPerSatuan: 1000.0, HargaBeli: 95000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-020", Kode: "BHN-020", Nama: "Es Batu", Kategori: "Pendukung", Satuan: "Kg", SatuanResep: "gr", IsiPerSatuan: 1000.0, HargaBeli: 3000, Stok: 0, Min: 0, Prediksi: 0},
		{ID: "BHN-021", Kode: "BHN-021", Nama: "Gelas Plastik", Kategori: "Kemasan", Satuan: "Pak", SatuanResep: "pcs", IsiPerSatuan: 50.0, HargaBeli: 25000, Stok: 0, Min: 0, Prediksi: 0},
	}
}

// DefaultSeedRecipes mirrors the 112 recipe rows in the workbook.
func DefaultSeedRecipes() []model.Recipe {
	return []model.Recipe{
		{ID: "RSP-001", MenuID: "MNU-001", MenuName: "Kopi Susu Kawan", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-002", MenuID: "MNU-001", MenuName: "Kopi Susu Kawan", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 100.0, Unit: "ml"},
		{ID: "RSP-003", MenuID: "MNU-001", MenuName: "Kopi Susu Kawan", IngredientID: "BHN-003", IngredientName: "Susu Kental Manis (SKM)", Quantity: 20.0, Unit: "gr"},
		{ID: "RSP-004", MenuID: "MNU-001", MenuName: "Kopi Susu Kawan", IngredientID: "BHN-004", IngredientName: "Gula Aren", Quantity: 15.0, Unit: "gr"},
		{ID: "RSP-005", MenuID: "MNU-001", MenuName: "Kopi Susu Kawan", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-006", MenuID: "MNU-001", MenuName: "Kopi Susu Kawan", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-007", MenuID: "MNU-002", MenuName: "Kopi Susu Jawa", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-008", MenuID: "MNU-002", MenuName: "Kopi Susu Jawa", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 100.0, Unit: "ml"},
		{ID: "RSP-009", MenuID: "MNU-002", MenuName: "Kopi Susu Jawa", IngredientID: "BHN-004", IngredientName: "Gula Aren", Quantity: 25.0, Unit: "gr"},
		{ID: "RSP-010", MenuID: "MNU-002", MenuName: "Kopi Susu Jawa", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-011", MenuID: "MNU-002", MenuName: "Kopi Susu Jawa", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-012", MenuID: "MNU-003", MenuName: "Kopi Susu Pisang", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-013", MenuID: "MNU-003", MenuName: "Kopi Susu Pisang", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 100.0, Unit: "ml"},
		{ID: "RSP-014", MenuID: "MNU-003", MenuName: "Kopi Susu Pisang", IngredientID: "BHN-007", IngredientName: "Sirup Pisang", Quantity: 20.0, Unit: "ml"},
		{ID: "RSP-015", MenuID: "MNU-003", MenuName: "Kopi Susu Pisang", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-016", MenuID: "MNU-003", MenuName: "Kopi Susu Pisang", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-017", MenuID: "MNU-004", MenuName: "Yakult", IngredientID: "BHN-006", IngredientName: "Yakult", Quantity: 2.0, Unit: "botol"},
		{ID: "RSP-018", MenuID: "MNU-004", MenuName: "Yakult", IngredientID: "BHN-005", IngredientName: "Gula Pasir", Quantity: 10.0, Unit: "gr"},
		{ID: "RSP-019", MenuID: "MNU-004", MenuName: "Yakult", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-020", MenuID: "MNU-004", MenuName: "Yakult", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-021", MenuID: "MNU-005", MenuName: "Mango Yakult", IngredientID: "BHN-006", IngredientName: "Yakult", Quantity: 2.0, Unit: "botol"},
		{ID: "RSP-022", MenuID: "MNU-005", MenuName: "Mango Yakult", IngredientID: "BHN-008", IngredientName: "Sirup Mangga", Quantity: 20.0, Unit: "ml"},
		{ID: "RSP-023", MenuID: "MNU-005", MenuName: "Mango Yakult", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-024", MenuID: "MNU-005", MenuName: "Mango Yakult", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-025", MenuID: "MNU-006", MenuName: "Lychee Yakult", IngredientID: "BHN-006", IngredientName: "Yakult", Quantity: 2.0, Unit: "botol"},
		{ID: "RSP-026", MenuID: "MNU-006", MenuName: "Lychee Yakult", IngredientID: "BHN-009", IngredientName: "Sirup Lychee", Quantity: 20.0, Unit: "ml"},
		{ID: "RSP-027", MenuID: "MNU-006", MenuName: "Lychee Yakult", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-028", MenuID: "MNU-006", MenuName: "Lychee Yakult", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-029", MenuID: "MNU-007", MenuName: "Kiwi Yakult", IngredientID: "BHN-006", IngredientName: "Yakult", Quantity: 2.0, Unit: "botol"},
		{ID: "RSP-030", MenuID: "MNU-007", MenuName: "Kiwi Yakult", IngredientID: "BHN-010", IngredientName: "Sirup Kiwi", Quantity: 20.0, Unit: "ml"},
		{ID: "RSP-031", MenuID: "MNU-007", MenuName: "Kiwi Yakult", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-032", MenuID: "MNU-007", MenuName: "Kiwi Yakult", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-033", MenuID: "MNU-008", MenuName: "Choco Banana", IngredientID: "BHN-017", IngredientName: "Bubuk Cokelat", Quantity: 30.0, Unit: "gr"},
		{ID: "RSP-034", MenuID: "MNU-008", MenuName: "Choco Banana", IngredientID: "BHN-007", IngredientName: "Sirup Pisang", Quantity: 15.0, Unit: "ml"},
		{ID: "RSP-035", MenuID: "MNU-008", MenuName: "Choco Banana", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 120.0, Unit: "ml"},
		{ID: "RSP-036", MenuID: "MNU-008", MenuName: "Choco Banana", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-037", MenuID: "MNU-008", MenuName: "Choco Banana", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-038", MenuID: "MNU-009", MenuName: "Choco Hazelnut", IngredientID: "BHN-017", IngredientName: "Bubuk Cokelat", Quantity: 30.0, Unit: "gr"},
		{ID: "RSP-039", MenuID: "MNU-009", MenuName: "Choco Hazelnut", IngredientID: "BHN-013", IngredientName: "Sirup Hazelnut", Quantity: 15.0, Unit: "ml"},
		{ID: "RSP-040", MenuID: "MNU-009", MenuName: "Choco Hazelnut", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 120.0, Unit: "ml"},
		{ID: "RSP-041", MenuID: "MNU-009", MenuName: "Choco Hazelnut", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-042", MenuID: "MNU-009", MenuName: "Choco Hazelnut", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-043", MenuID: "MNU-010", MenuName: "Choco Origin", IngredientID: "BHN-017", IngredientName: "Bubuk Cokelat", Quantity: 40.0, Unit: "gr"},
		{ID: "RSP-044", MenuID: "MNU-010", MenuName: "Choco Origin", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 120.0, Unit: "ml"},
		{ID: "RSP-045", MenuID: "MNU-010", MenuName: "Choco Origin", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-046", MenuID: "MNU-010", MenuName: "Choco Origin", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-047", MenuID: "MNU-011", MenuName: "Chococinno", IngredientID: "BHN-017", IngredientName: "Bubuk Cokelat", Quantity: 30.0, Unit: "gr"},
		{ID: "RSP-048", MenuID: "MNU-011", MenuName: "Chococinno", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-049", MenuID: "MNU-011", MenuName: "Chococinno", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 100.0, Unit: "ml"},
		{ID: "RSP-050", MenuID: "MNU-011", MenuName: "Chococinno", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-051", MenuID: "MNU-011", MenuName: "Chococinno", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-052", MenuID: "MNU-012", MenuName: "Choco Pandan", IngredientID: "BHN-017", IngredientName: "Bubuk Cokelat", Quantity: 30.0, Unit: "gr"},
		{ID: "RSP-053", MenuID: "MNU-012", MenuName: "Choco Pandan", IngredientID: "BHN-012", IngredientName: "Sirup Pandan", Quantity: 15.0, Unit: "ml"},
		{ID: "RSP-054", MenuID: "MNU-012", MenuName: "Choco Pandan", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 120.0, Unit: "ml"},
		{ID: "RSP-055", MenuID: "MNU-012", MenuName: "Choco Pandan", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-056", MenuID: "MNU-012", MenuName: "Choco Pandan", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-057", MenuID: "MNU-013", MenuName: "Redvelvet", IngredientID: "BHN-019", IngredientName: "Bubuk Redvelvet", Quantity: 30.0, Unit: "gr"},
		{ID: "RSP-058", MenuID: "MNU-013", MenuName: "Redvelvet", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 120.0, Unit: "ml"},
		{ID: "RSP-059", MenuID: "MNU-013", MenuName: "Redvelvet", IngredientID: "BHN-003", IngredientName: "Susu Kental Manis (SKM)", Quantity: 15.0, Unit: "gr"},
		{ID: "RSP-060", MenuID: "MNU-013", MenuName: "Redvelvet", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-061", MenuID: "MNU-013", MenuName: "Redvelvet", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-062", MenuID: "MNU-014", MenuName: "Matcha", IngredientID: "BHN-018", IngredientName: "Bubuk Matcha", Quantity: 15.0, Unit: "gr"},
		{ID: "RSP-063", MenuID: "MNU-014", MenuName: "Matcha", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 120.0, Unit: "ml"},
		{ID: "RSP-064", MenuID: "MNU-014", MenuName: "Matcha", IngredientID: "BHN-005", IngredientName: "Gula Pasir", Quantity: 15.0, Unit: "gr"},
		{ID: "RSP-065", MenuID: "MNU-014", MenuName: "Matcha", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-066", MenuID: "MNU-014", MenuName: "Matcha", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-067", MenuID: "MNU-015", MenuName: "Strawberry", IngredientID: "BHN-011", IngredientName: "Sirup Strawberry", Quantity: 25.0, Unit: "ml"},
		{ID: "RSP-068", MenuID: "MNU-015", MenuName: "Strawberry", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 120.0, Unit: "ml"},
		{ID: "RSP-069", MenuID: "MNU-015", MenuName: "Strawberry", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-070", MenuID: "MNU-015", MenuName: "Strawberry", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-071", MenuID: "MNU-016", MenuName: "Americano", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-072", MenuID: "MNU-016", MenuName: "Americano", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 150.0, Unit: "gr"},
		{ID: "RSP-073", MenuID: "MNU-016", MenuName: "Americano", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-074", MenuID: "MNU-017", MenuName: "Long Black", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-075", MenuID: "MNU-017", MenuName: "Long Black", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 150.0, Unit: "gr"},
		{ID: "RSP-076", MenuID: "MNU-017", MenuName: "Long Black", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-077", MenuID: "MNU-018", MenuName: "Cappuccino", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-078", MenuID: "MNU-018", MenuName: "Cappuccino", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 120.0, Unit: "ml"},
		{ID: "RSP-079", MenuID: "MNU-018", MenuName: "Cappuccino", IngredientID: "BHN-005", IngredientName: "Gula Pasir", Quantity: 10.0, Unit: "gr"},
		{ID: "RSP-080", MenuID: "MNU-018", MenuName: "Cappuccino", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-081", MenuID: "MNU-018", MenuName: "Cappuccino", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-082", MenuID: "MNU-019", MenuName: "Coffee Latte", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-083", MenuID: "MNU-019", MenuName: "Coffee Latte", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 150.0, Unit: "ml"},
		{ID: "RSP-084", MenuID: "MNU-019", MenuName: "Coffee Latte", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-085", MenuID: "MNU-019", MenuName: "Coffee Latte", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-086", MenuID: "MNU-020", MenuName: "Caramel", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-087", MenuID: "MNU-020", MenuName: "Caramel", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 100.0, Unit: "ml"},
		{ID: "RSP-088", MenuID: "MNU-020", MenuName: "Caramel", IngredientID: "BHN-015", IngredientName: "Sirup Caramel", Quantity: 20.0, Unit: "ml"},
		{ID: "RSP-089", MenuID: "MNU-020", MenuName: "Caramel", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-090", MenuID: "MNU-020", MenuName: "Caramel", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-091", MenuID: "MNU-021", MenuName: "Pandan", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-092", MenuID: "MNU-021", MenuName: "Pandan", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 100.0, Unit: "ml"},
		{ID: "RSP-093", MenuID: "MNU-021", MenuName: "Pandan", IngredientID: "BHN-012", IngredientName: "Sirup Pandan", Quantity: 20.0, Unit: "ml"},
		{ID: "RSP-094", MenuID: "MNU-021", MenuName: "Pandan", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-095", MenuID: "MNU-021", MenuName: "Pandan", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-096", MenuID: "MNU-022", MenuName: "Hazelnut", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-097", MenuID: "MNU-022", MenuName: "Hazelnut", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 100.0, Unit: "ml"},
		{ID: "RSP-098", MenuID: "MNU-022", MenuName: "Hazelnut", IngredientID: "BHN-013", IngredientName: "Sirup Hazelnut", Quantity: 20.0, Unit: "ml"},
		{ID: "RSP-099", MenuID: "MNU-022", MenuName: "Hazelnut", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-100", MenuID: "MNU-022", MenuName: "Hazelnut", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-101", MenuID: "MNU-023", MenuName: "Vanilla", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-102", MenuID: "MNU-023", MenuName: "Vanilla", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 100.0, Unit: "ml"},
		{ID: "RSP-103", MenuID: "MNU-023", MenuName: "Vanilla", IngredientID: "BHN-014", IngredientName: "Sirup Vanilla", Quantity: 20.0, Unit: "ml"},
		{ID: "RSP-104", MenuID: "MNU-023", MenuName: "Vanilla", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-105", MenuID: "MNU-023", MenuName: "Vanilla", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-106", MenuID: "MNU-024", MenuName: "Butterscotch", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 18.0, Unit: "gr"},
		{ID: "RSP-107", MenuID: "MNU-024", MenuName: "Butterscotch", IngredientID: "BHN-002", IngredientName: "Susu UHT", Quantity: 100.0, Unit: "ml"},
		{ID: "RSP-108", MenuID: "MNU-024", MenuName: "Butterscotch", IngredientID: "BHN-016", IngredientName: "Sirup Butterscotch", Quantity: 20.0, Unit: "ml"},
		{ID: "RSP-109", MenuID: "MNU-024", MenuName: "Butterscotch", IngredientID: "BHN-020", IngredientName: "Es Batu", Quantity: 120.0, Unit: "gr"},
		{ID: "RSP-110", MenuID: "MNU-024", MenuName: "Butterscotch", IngredientID: "BHN-021", IngredientName: "Gelas Plastik", Quantity: 1.0, Unit: "pcs"},
		{ID: "RSP-111", MenuID: "MNU-025", MenuName: "Extra Espresso", IngredientID: "BHN-001", IngredientName: "Biji Kopi", Quantity: 9.0, Unit: "gr"},
		{ID: "RSP-112", MenuID: "MNU-026", MenuName: "Extra Sirup", IngredientID: "BHN-014", IngredientName: "Sirup Vanilla", Quantity: 10.0, Unit: "ml"},
	}
}

// OrderCodeFor generates a TRX-YYMMDD-NNN formatted transaction code.
func OrderCodeFor(t time.Time, seq int) string {
	return fmt.Sprintf("TRX-%02d%02d%02d-%03d", t.Year()%100, int(t.Month()), t.Day(), seq)
}

// DefaultSeedOrders returns sample historical & today's orders so Pesanan & Laporan are immediately populated.
func DefaultSeedOrders() ([]model.Order, int) {
	now := time.Now()
	at := func(h, m int) string {
		d := time.Date(now.Year(), now.Month(), now.Day(), h, m, 0, 0, now.Location())
		if d.After(now) {
			d = now.Add(-30 * time.Minute)
		}
		return d.UTC().Format(time.RFC3339)
	}

	t1 := at(9, 50)
	t2 := at(10, 15)
	t3 := at(10, 42)
	t4 := at(10, 58)

	orders := []model.Order{
		{
			ID: "o1", Code: OrderCodeFor(now.AddDate(0, 0, -2), 1),
			CreatedAt: now.AddDate(0, 0, -2).UTC().Format(time.RFC3339), PaidAt: strPtr(now.AddDate(0, 0, -2).UTC().Format(time.RFC3339)),
			Source: "Kasir", Items: []model.OrderItem{{MenuID: "MNU-021", Name: "Pandan", Price: 24000, Qty: 2}},
			Total: 48000, PaymentMethod: strPtr("Tunai"), Paid: true, CashReceived: intPtr(50000), Change: 2000,
			Status: "selesai", StockApplied: true, Cashier: "Kasir",
		},
		{
			ID: "o2", Code: OrderCodeFor(now.AddDate(0, 0, -1), 2),
			CreatedAt: now.AddDate(0, 0, -1).UTC().Format(time.RFC3339), PaidAt: strPtr(now.AddDate(0, 0, -1).UTC().Format(time.RFC3339)),
			Source: "Kasir", Items: []model.OrderItem{{MenuID: "MNU-002", Name: "Kopi Susu Jawa", Price: 21000, Qty: 2}},
			Total: 42000, PaymentMethod: strPtr("QRIS"), Paid: true,
			Status: "selesai", StockApplied: true, Cashier: "Kasir",
		},
		{
			ID: "o3", Code: OrderCodeFor(now, 3),
			CreatedAt: t1, Source: "Chatbot", Items: []model.OrderItem{},
			Total: 0, Paid: false, Status: "perlu_manual", StockApplied: false,
			RawText: "kopi susu yg biasa 2 sama minuman yg ijo itu", Cashier: "",
		},
		{
			ID: "o4", Code: OrderCodeFor(now, 4),
			CreatedAt: t2, PaidAt: strPtr(t2), Source: "Kasir",
			Items: []model.OrderItem{{MenuID: "MNU-018", Name: "Cappuccino", Price: 21000, Qty: 1}},
			Total: 21000, PaymentMethod: strPtr("Tunai"), Paid: true, CashReceived: intPtr(50000), Change: 29000,
			Status: "selesai", StockApplied: true, Cashier: "Kasir",
		},
		{
			ID: "o5", Code: OrderCodeFor(now, 5),
			CreatedAt: t3, PaidAt: strPtr(t3), Source: "Kasir",
			Items: []model.OrderItem{{MenuID: "MNU-002", Name: "Kopi Susu Jawa", Price: 21000, Qty: 2}},
			Total: 42000, PaymentMethod: strPtr("QRIS"), Paid: true,
			Status: "diproses", StockApplied: true, Cashier: "Kasir",
		},
		{
			ID: "o6", Code: OrderCodeFor(now, 6),
			CreatedAt: t4, Source: "Chatbot", Customer: "Rani",
			Items: []model.OrderItem{
				{MenuID: "MNU-016", Name: "Americano", Price: 21000, Qty: 1},
				{MenuID: "MNU-004", Name: "Yakult", Price: 23000, Qty: 1},
			},
			Total: 44000, PaymentMethod: strPtr("QRIS"), Paid: false,
			Status: "baru", StockApplied: false, Cashier: "",
		},
	}

	return orders, len(orders)
}
