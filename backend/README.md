# Koffie Kawan Backend

Backend REST API untuk Koffie Kawan, dibangun menggunakan Go, Gin, dan PostgreSQL.

## Fitur
- Login JWT menggunakan username atau email.
- Role `pemilik` dan `kasir`; endpoint AI hanya dapat dipanggil `pemilik`.
- Master menu 26 item, bahan baku 21 item, dan resep 112 baris mengikuti workbook `DATA DUMMY CAPSTONE FIX.xlsx`.
- Perhitungan pemakaian stok menggunakan resep tersimpan dan konversi satuan resep ke satuan pembelian.
- 1.000 transaksi historis workbook dimuat sebagai data demo (tidak mengurangi stok operasional).
- Validasi harga pesanan dilakukan di server berdasarkan master menu.
- Integrasi AI hanya untuk analisis/rekomendasi Pemilik melalui `POST /internal/v1/inference` dengan header `X-Internal-Service-Key`.
- Migrasi SQL dijalankan otomatis saat aplikasi terhubung ke PostgreSQL.

## Menjalankan dengan Docker Compose
Untuk deploy sistem lengkap, gunakan `../docker-compose.yml` dari root monorepo. File Compose lama di folder ini hanya untuk pengembangan backend terpisah dan mengharuskan PostgreSQL serta AI service sudah tersedia.

Migrasi `000001`–`000003` dijalankan otomatis. Pada database lama, backup terlebih dahulu sebelum menjalankan versi ini. Migrasi master data menormalkan ID bahan/menu ke `BHN-xxx` dan `MNU-xxx` serta mengimpor fixture historis; jangan jalankan pada database produksi yang berisi transaksi nyata tanpa meninjau migrasinya.

## Akun development
Saat `APP_ENV` bukan `production` dan Backend memakai PostgreSQL, akun demo dibuat otomatis jika belum ada:
- Pemilik: `pemilik` / `pemilik123`
- Kasir: `kasir` / `kasir123`

Akun ini hanya untuk development/demo. Jangan gunakan password tersebut di deployment publik. Di production, isi `BOOTSTRAP_OWNER_USERNAME`, `BOOTSTRAP_OWNER_EMAIL`, dan `BOOTSTRAP_OWNER_PASSWORD` saat provisioning pertama (password minimal 12 karakter); setelah akun dibuat, hapus ketiga variabel tersebut dari environment deployment.

## Endpoint utama
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/register` (JWT Pemilik; membuat akun Kasir)
- `GET /api/v1/bootstrap` (JWT; Pemilik mendapat semua data, Kasir hanya menu dan transaksinya sendiri)
- `POST /api/v1/orders` (JWT; Kasir dapat membuat order POS)
- `GET /api/v1/orders` dan `GET /api/v1/orders/:id` (Pemilik semua order, Kasir order miliknya)
- `POST /api/v1/orders/:id/pay` (JWT; Pemilik atau pemilik transaksi Kasir)
- `GET /api/v1/menus` (katalog publik)
- `GET /api/v1/bahan`, semua mutasi `/api/v1/bahan/*`, dan `GET /api/v1/stock-logs` (JWT Pemilik)
- `POST /api/v1/ai/inference` (JWT + role `pemilik`)
- `GET /api/v1/health`

## Environment
Lihat `.env.example`. Untuk frontend Vite, isi `VITE_API_URL` dengan base URL Backend tanpa suffix `/api/v1`.

## Catatan data demo
Workbook mencakup transaksi 1 Januari–30 Oktober 2026. Transaksi tersebut merupakan data historis untuk demonstrasi laporan, bukan transaksi aktual terkini. Stok awal di-set ke 0 karena workbook tidak mendefinisikan stok opname; lakukan input stok awal sebelum transaksi POS dibayar.
