# Security Fix Report — Koffie Kawan

Tanggal: 18 Desember 2026

## Kesimpulan: READY TO COMMIT

Blocker keamanan backend yang diperiksa sudah ditangani dan automated test yang diminta lulus. Kesimpulan ini berlaku untuk perubahan source dan test yang dijelaskan di laporan. Docker tidak tersedia, jadi integrasi container dan smoke test deployment belum terverifikasi; selesaikan sebelum deploy publik. Tidak ada akun/password default yang dibuat dan tidak ada perubahan schema database.

## File yang diubah

- `backend/internal/router/router.go` — registrasi menjadi endpoint owner-only; seluruh route bahan/stok dibatasi Pemilik; stock log read dibatasi Pemilik.
- `backend/internal/handler/koffie_handler.go` — penyaringan bootstrap dan order berdasarkan role/pemilik transaksi, termasuk pemeriksaan akses detail, pembayaran, status, dan replace order.
- `backend/internal/handler/health_handler.go` — status database gagal menghasilkan HTTP 503 dengan pesan generik.
- `backend/internal/handler/health_handler_test.go` — test health database sehat/down dan tidak membocorkan error internal.
- `backend/tests/api_test.go` — test registrasi anonim ditolak, Pemilik dapat membuat Kasir, dan Kasir tetap tidak dapat mengelola akun.
- `backend/tests/security_access_test.go` — test otorisasi bahan/stok, bootstrap, daftar/detail/order lintas Kasir, serta checkout POS.
- `backend/docs/openapi.yaml` — dokumentasi registrasi menunjukkan autentikasi Pemilik.
- `backend/README.md` — matriks akses endpoint backend.
- `ai/docs/API_CONTRACT.md` — kontrak FE-BE diperbarui untuk akses berbasis role dan filter order.
- `FINAL_PRE_COMMIT_REVIEW.md` — status review sebelumnya ditandai sudah disupersede oleh perbaikan dan laporan terbaru.
- `SECURITY_FIX_REPORT.md` — laporan ini.

Tidak ada file frontend yang perlu diubah: frontend sudah membaca menu dan transaksi dari bootstrap, dan adapter memperlakukan field bahan/resep/log kosong sebagai array kosong untuk Kasir.

## Perbaikan

### Registrasi dan akun

`POST /api/v1/auth/register` tidak lagi berada di route publik. Login tetap publik; registrasi sekarang melewati JWT dan `AuthorizeRoles("pemilik")`. Pengunjung anonim menerima 401, Kasir menerima 403, dan Pemilik tetap dapat membuat akun Kasir melalui service registrasi yang sudah ada. Service selalu menetapkan role baru sebagai `kasir`; payload tidak dapat memilih role. Akun owner tetap harus diprovisikan lewat mekanisme bootstrap yang sudah ada. Tidak ada kredensial default baru.

### Bahan dan stok

Route `GET/POST/PUT /api/v1/bahan`, `POST /api/v1/bahan/:id/in`, `POST /api/v1/bahan/:id/out`, dan `GET /api/v1/stock-logs` sekarang memerlukan role Pemilik. Seluruh mutasi mendapat pemeriksaan pada server; menyembunyikan UI bukan satu-satunya pembatas. Tidak ada endpoint penghapusan bahan di router saat ini.

### Batas data Kasir dan transaksi

Pemilik tetap mendapat payload bootstrap lengkap, semua order, bahan, resep, stok, serta stock logs. Kasir mendapat katalog menu dan order yang `cashier`-nya cocok dengan email dari klaim JWT; field `bahan`, `recipes`, dan `stockLogs` tidak diserialisasi dengan data. Endpoint `GET /orders` menerapkan filter yang sama. `GET /orders/:id`, pembayaran, perubahan status, dan penggantian order hanya dapat dilakukan Pemilik atau Kasir yang memiliki order tersebut; order milik orang lain merespons 404 agar keberadaan order tidak bocor.

Order baru sudah mencatat kasir: handler menimpa field `cashier` dari body menggunakan email JWT. Kolom `cashier` pada model dan schema database telah tersedia. Order seed/legacy yang hanya berlabel umum seperti `Kasir` tidak diklaim sebagai milik akun tertentu; karena tidak cocok dengan email akun, record tersebut hanya terlihat oleh Pemilik. **Tidak diperlukan migrasi database.** Jika kelak dibutuhkan histori per-orang untuk record lama, perlu sumber atribusi yang dapat dipercaya sebelum migrasi backfill; audit ini tidak mengarang atribusi.

POS tetap berfungsi untuk Kasir. Endpoint create order tetap mengizinkan staff terautentikasi; backend mengikat kasir ke JWT, menentukan harga dari menu database, memeriksa stok/resep saat pembayaran, lalu mencatat transaksi. Test menjalankan checkout QRIS yang dibayar oleh Kasir.

### Healthcheck

`GET /api/v1/health` mengembalikan HTTP 503 saat `DBPinger.Ping` gagal, dengan pesan generik `Database unavailable`; detail driver/koneksi tidak dikirim ke client. Jika database sehat atau handler berjalan tanpa DB dependency pada mode non-DB, respons 200 tetap dipertahankan. Healthcheck Docker backend memeriksa endpoint yang sama sehingga status database down tidak lagi dilaporkan healthy.

## Endpoint dan role

| Endpoint | Akses |
|---|---|
| `POST /api/v1/auth/login` | Publik. |
| `POST /api/v1/auth/register` | Pemilik dengan JWT; hanya membuat akun Kasir. Anonim 401, role lain 403. |
| `GET /api/v1/health` | Publik; 200 jika sehat, 503 jika database gagal. Respons tidak mengandung detail error internal. |
| `GET /api/v1/menus` | Publik; katalog menu untuk layar POS. |
| `GET /api/v1/bootstrap` | JWT; Pemilik mendapat data lengkap, Kasir hanya menu dan order miliknya. |
| `GET /api/v1/bahan`, `GET /api/v1/stock-logs` | Pemilik. Kasir 403. |
| `POST /api/v1/bahan`, `PUT /api/v1/bahan/:id`, `POST /api/v1/bahan/:id/in`, `POST /api/v1/bahan/:id/out` | Pemilik. Kasir 403. |
| `POST/PUT /api/v1/menus`, `PATCH /api/v1/menus/:id/toggle`, user management, reset-demo, AI inference | Pemilik sesuai middleware yang sudah ada. |
| `GET /api/v1/orders`, `GET /api/v1/orders/:id` | Pemilik semua order; Kasir hanya order dengan email `cashier` yang cocok dengan JWT. Detail order asing 404. |
| `POST /api/v1/orders` | Staff terautentikasi; Kasir boleh checkout POS. Identitas kasir ditentukan server dari JWT. |
| `POST /api/v1/orders/:id/pay`, `PATCH /api/v1/orders/:id/status` | Pemilik atau Kasir pemilik order tersebut. Order milik Kasir lain 404. |

## Hasil automated test

| Perintah | Hasil |
|---|---|
| `go test ./...` di `backend/` dengan Go 1.27.5 | Lulus seluruh package, termasuk test API baru. |
| `npm test` di `frontend/` | Lulus: 10/10. |
| `npm run build` di `frontend/` dengan output ke direktori temporary di luar workspace | Lulus: 2.026 modul. Source dan `frontend/dist` tidak dijadikan output build. |
| `pytest -q` di `ai/` | Lulus: 99 passed. |

Test backend baru secara spesifik memverifikasi: registrasi anonim 401 dan registrasi owner berhasil; mutasi stok seluruhnya 403 untuk Kasir dan berhasil untuk Pemilik; pembacaan stok/log ditolak bagi Kasir; bootstrap Kasir tidak memuat bahan/resep/log dan hanya memuat transaksinya; daftar/detail/update/pay/replace transaksi lintas Kasir ditolak; Pemilik melihat semua data; POS Kasir dapat menyelesaikan checkout berbayar; healthcheck database sehat 200 dan down 503 tanpa detail error.

## Belum teruji

- Docker CLI tidak tersedia, jadi `docker compose config/build/up/ps` dan test healthcheck di container tidak dijalankan.
- Smoke test live memakai PostgreSQL, login owner dari bootstrap, dashboard, Nginx proxy, AI service, dan data DS dari container belum dilakukan.
- Endpoint dan filter role diuji melalui integration test HTTP dengan repository in-memory; belum diuji pada data PostgreSQL deployment yang sedang berjalan.

Tidak ada Docker integration test yang diklaim lulus.

## Database dan Git

Tidak ada file migrasi/schema database yang diubah. Field order `cashier` yang sudah ada digunakan untuk mengikat transaksi baru ke email akun; data historis tanpa identitas spesifik tidak diberikan ke Kasir.

Tidak dilakukan `git add`, `git commit`, `git push`, `git reset`, perubahan remote, atau penghapusan source. Perubahan masih berada di working tree. Periksa status/staging monorepo secara terpisah sebelum membuat commit.
