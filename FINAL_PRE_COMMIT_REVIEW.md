# FINAL PRE-COMMIT REVIEW — Koffie Kawan

Tanggal review: 18 Desember 2026

## Status terbaru

Temuan keamanan backend pada review ini telah ditangani dalam source dan automated test. Status sebelumnya `NOT READY TO COMMIT` sudah digantikan oleh hasil `READY TO COMMIT` pada [SECURITY_FIX_REPORT.md](SECURITY_FIX_REPORT.md). Tes Docker/runtime tetap belum dilakukan karena Docker CLI tidak tersedia; jalankan sebelum deploy publik.

# NOT READY TO COMMIT (status lama; superseded)

Migrasi file frontend secara umum lengkap dan tes lokal lulus. Namun review menemukan celah otorisasi backend yang harus diputuskan/diperbaiki sebelum commit integrasi: registrasi publik dapat membuat akun Kasir, dan endpoint perubahan bahan/stok dapat dipanggil oleh semua role terautentikasi. Healthcheck backend juga tetap memberi HTTP 200 ketika database terdeteksi down. Tidak ada source yang diubah dalam review ini.

## Cara membandingkan frontend lama dan baru

Perbandingan dilakukan dari blob yang benar-benar tersimpan di `HEAD`, bukan dengan `git diff --no-index HEAD:src frontend/src`.

Metode hash yang aman untuk Windows PowerShell:

```powershell
$old = git rev-parse 'HEAD:src/App.jsx'
$new = git hash-object 'frontend/src/App.jsx'
$old -eq $new
```

Untuk melihat isi lama, `git show 'HEAD:src/App.jsx'`; bandingkan dengan `Get-Content -Raw 'frontend/src/App.jsx'`. Di Git Bash, diff per file dapat dibuat tanpa mengubah repo dengan file sementara:

```bash
tmpfile="${TMPDIR:-/tmp}/koffie-App.old.jsx"
git show HEAD:src/App.jsx > "$tmpfile"
diff -u "$tmpfile" frontend/src/App.jsx
```

Pemeriksaan seluruh 25 path lama (`src/**`, `index.html`, `package.json`, `package-lock.json`, `vite.config.js`) menemukan 25 pasangan di `frontend/`, tidak ada yang hilang. Sembilan pasangan byte-identik dengan blob lama; 16 berbeda dan ditinjau pada tingkat alur/tujuan perubahan:

| File lama | Isi perubahan utama yang ditinjau |
|---|---|
| `src/App.jsx` | Lazy routes, assistant/settings, owner-only route guards, navigasi resep. |
| `src/components/AppLayout.jsx` | Status sinkronisasi, assistant owner-only, menu role. |
| `src/components/UI.jsx` | Label aksesibilitas SearchBox. |
| `src/data/initialData.test.js` | Test data master, dataset transaksi, pemakaian, forecast, dan stok. |
| `src/hooks/DataContext.jsx` | Login/token API, bootstrap, mutasi backend, checkout, reset dan mode demo. |
| `src/index.css` | Style tambahan dan layout stok/responsif. |
| `src/pages/Assistant.jsx` | Panggilan backend AI dan informasi dataset demo. |
| `src/pages/Dashboard.jsx` | Tampilan operasional/API, owner/cashier, pemberitahuan data seed. |
| `src/pages/Login.jsx` | Login API saat terhubung; demo hanya mode development. |
| `src/pages/Menus.jsx` | Mutasi menu API dan kontrol edit owner. |
| `src/pages/Orders.jsx` | Checkout/pembayaran API dan ringkasan transaksi. |
| `src/pages/Recipes.jsx` | Resep backend read-only; modifikasi hanya mode demo. |
| `src/pages/Reports.jsx` | Filter sumber data dan pemisahan operasional/seed. |
| `src/pages/Settings.jsx` | Reset async backend dan kontrol owner. |
| `src/pages/Stock.jsx` | Pengelolaan stok, history, resep, forecast DS. |
| `src/utils/format.js` | Tanggal Jakarta dan validasi saldo stok. |

File tambahan frontend yang ditemukan: `src/data/sourceData.js`, `src/services/{adapters,api,ai}.js`, `src/services/adapters.test.js`, Dockerfile, konfigurasi Nginx, README, dan `.env.example`. `package.json` dan `package-lock.json` di `frontend/` identik dengan versi root pada `HEAD`; `npm ls --depth=0` cocok dengan dependency terpasang.

## Integrasi API dan pemeriksaan role

- Frontend memakai `/api/v1` pada origin yang sama ketika `VITE_API_URL` kosong di production; Nginx meneruskan `/api/` ke backend. Klien mengirim Bearer token dan menangani 401 dengan logout.
- Login mengirim username/password ke `/auth/login`; backend mengembalikan access token dan user role. Frontend memetakan `pemilik` ke `owner`, role lainnya ke `cashier`.
- Bentuk bootstrap yang dipakai adapter frontend (`menu`, `bahan`, `recipes`, `orders`, `stockLogs`) konsisten dengan kontrak backend. Pembuatan order menggunakan `items`, `pay`, `paymentMethod`, `cashReceived`; backend mengabaikan nama/harga dari browser dan memakai data menu server, memvalidasi resep/stok, serta mencatat pengurangan stok.
- AI Assistant hanya mengirim pesan/session ke backend. Backend mengambil konteks dari database dan service key tidak dipasang ke frontend. AI dan reset-demo dibatasi role Pemilik di backend. Pengelolaan menu dan endpoint user juga dibatasi Pemilik.
- Cashier memiliki route UI untuk POS/menu/riwayat. Frontend menyembunyikan dashboard stok dan kontrol owner, tetapi route UI bukan batas keamanan server.

### Blocker otorisasi

1. **Registrasi publik membuat akun Kasir.** `POST /api/v1/auth/register` didefinisikan di grup publik (`backend/internal/router/router.go`), dan service membuat akun baru dengan role `kasir` (`backend/internal/service/auth_service.go`). Ini memungkinkan pihak anonim mendaftarkan akun dan memperoleh akses staff. Tidak ada layar register di frontend, tetapi endpoint backend tetap terbuka. Sebelum production tentukan kebijakan: nonaktifkan registrasi publik atau wajibkan invitation/otorisasi Pemilik.
2. **Endpoint mutasi bahan/stok tidak dibatasi ke Pemilik.** Grup `protected /bahan` hanya mensyaratkan JWT; `POST`, `PUT`, stok masuk, dan stok keluar tidak memakai `AuthorizeRoles("pemilik")` (`backend/internal/router/router.go`). Cashier dapat melewati UI dan memanggil API langsung. Tambahkan otorisasi server untuk operasi yang memang khusus Pemilik dan uji 403 untuk token Kasir. Tinjau juga apakah akses baca stok/log dan bootstrap perlu disaring per role.
3. **Data bootstrap/orders tersedia untuk semua akun staff.** `GET /bootstrap` dan endpoint baca `/orders` hanya memerlukan login; bootstrap mencakup data bahan, resep, dan seluruh transaksi. UI laporan cashier memang history-only, tetapi data mentah tetap tersedia lewat API. Pastikan akses tersebut sesuai kebijakan bisnis atau berikan response/endpoint yang dibatasi.
4. **Healthcheck backend tidak merefleksikan database down.** Handler mengisi `database: down` tetapi tetap mengirim HTTP 200 (`backend/internal/handler/health_handler.go`). Docker healthcheck hanya memeriksa status HTTP, jadi backend bisa berstatus healthy saat koneksi DB putus. Jadikan readiness gagal/non-2xx bila DB wajib tidak dapat diakses.

## Nginx, Compose, environment, port, dan healthcheck

Pemeriksaan konfigurasi statis:

- Nginx listen port 80; `/api/` diproxy ke `backend:8080/api/`; route lain memakai `try_files` SPA.
- Compose host mempublikasikan hanya frontend (`APP_HTTP_PORT` default 8088 ke 80). Backend internal di 8080, AI internal di 8000, PostgreSQL internal di 5432; tidak ada port host database/AI/backend.
- Dockerfile AI default ke port 7860 untuk standalone, tetapi Compose memberi `PORT=8000`; healthcheck Compose menargetkan 8000 dan sesuai konfigurasi runtime.
- Backend healthcheck menarget `/api/v1/health`; frontend healthcheck memeriksa Nginx; AI healthcheck memeriksa `/health`. PostgreSQL menggunakan `pg_isready`. Backend menunggu database dan AI sehat; frontend menunggu backend sehat. Catatan: status HTTP backend saat DB mati adalah temuan di atas.
- `postgres_data` adalah named volume. Gemini key hanya diteruskan ke AI. Internal service key tersedia di backend dan AI, tidak di browser. JWT/database/bootstrap secrets berada di environment server. `.env.example` hanya memuat placeholder/nilai konfigurasi umum; `.env` asli tidak masuk tracked files.
- Password PostgreSQL pada `DATABASE_URL` diinterpolasi sebagai URL. Generator deploy menghasilkan hex yang aman untuk URL; jika operator mengganti password secara manual dengan karakter reserved URL, password perlu di-encode atau DSN dibuat dengan cara yang menangani encoding.
- Docker CLI tidak tersedia di mesin review, sehingga `docker compose config/build/up/ps` dan smoke test antarservice tidak dijalankan.

## Generated files, secret, dan status Git

- `.gitignore` root mengabaikan `.env`/`.env.*` (kecuali `.env.example`), `node_modules`, `dist`, build, coverage, cache Vite/Next, virtualenv, pytest cache, bytecode, dan `.tools/`; ignore lokal AI/backend juga ada.
- `git check-ignore` sebelumnya mengonfirmasi `.env`, `frontend/.env`, dependency/build output, serta virtualenv diabaikan. Pemeriksaan tracked ignored files menghasilkan 0; tracked env asli menghasilkan 0.
- 8.618 staged deletion terdiri dari 8.602 path `node_modules/` dan 16 path `dist/`; 0 staged deletion lain. Path generated dapat dibangun/diinstal ulang, tidak ada source code dalam kelompok penghapusan itu, dan pengeluaran dari index tidak menghapusnya dari history lama.
- `.env.example` root/frontend/backend/AI tersedia; tidak ditemukan secret asli di contoh. Nilai konfigurasi non-secret seperti port, nama service, dan timeout adalah nilai contoh.
- Saat ini perubahan frontend baru dan folder monorepo terlihat untracked, file root lama deletion unstaged, generated files deletion staged. Commit yang mencakup hanya index saat ini akan tidak lengkap. Jangan commit sebelum menyiapkan satu perubahan migrasi koheren dan meninjau 16 file berbeda.
- Remote `origin` saat review terbaca `https://github.com/Koffie-Kawan/Koffie-Kawan-Capstone.git`. Review tidak mengubah remote dan tidak melakukan push.

## Tes yang dijalankan untuk review ini

| Pemeriksaan | Hasil |
|---|---|
| Frontend `npm test` | Lulus: 10/10. |
| Frontend production build ke direktori sementara di luar workspace | Lulus: 2.026 modul. Workspace source/dist tidak menjadi target output. |
| Backend `go test ./...` | Lulus seluruh package memakai Go 1.27.5 dan cache lokal ignored. Percobaan awal memakai cache default gagal karena akses sandbox; tes diulang dengan cache `.tools/`. |
| AI `pytest -q` | Lulus: 99 passed. |
| `git diff --check` | Tidak menemukan whitespace error; ada warning normal konversi akhir baris Windows pada README. |
| Docker runtime | Tidak dapat dijalankan: Docker CLI tidak tersedia. |

Smoke test login Pemilik, data dashboard dari PostgreSQL, AI live, akses CSV dari container, dan readiness service belum diverifikasi karena Docker tidak tersedia.

## Syarat agar dapat diberi READY TO COMMIT

- [ ] Tutup atau lindungi registrasi Kasir publik sesuai kebijakan akses yang dipilih.
- [ ] Tegakkan role Pemilik di backend untuk mutasi bahan/stok; verifikasi endpoint dengan token owner dan cashier.
- [ ] Tinjau pembatasan data bootstrap/order untuk akun cashier.
- [ ] Perbaiki readiness backend agar status DB down membuat healthcheck gagal.
- [ ] Jalankan tes regresi dan review ulang tanpa mengubah remote; setelah Docker tersedia, jalankan konfigurasi/build/smoke Compose.
- [ ] Stage perubahan migrasi secara lengkap dalam satu set koheren dan pastikan source baru ikut sebelum commit.

Review ini tidak menjalankan `git add`, `commit`, `push`, atau `reset`; tidak mengubah remote; dan tidak mengubah/menghapus source code.
