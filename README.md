# Koffie Kawan

Monorepo deploy Koffie Kawan. Struktur internal setiap aplikasi dipertahankan.

```text
frontend/   React + Vite, disajikan Nginx
backend/    REST API Go/Gin, JWT, PostgreSQL, migrasi otomatis
database/   dokumentasi database; skema sumber ada di backend/migrations
ai/         layanan internal FastAPI dan dataset runtime di ai/data/ds
ds/         notebook, workbook sumber, dan output dataset DS
```

## Deploy dengan Docker Compose

Persyaratan: Docker Engine dan Docker Compose plugin. Dari root repo:

1. Jalankan `node scripts/prepare-deploy.mjs`. Script membuat `.env` dengan secret acak dan tidak menimpa `.env` yang sudah ada. Node.js dibutuhkan untuk build frontend. Pada Linux, salin `.env.example` menjadi `.env` lalu ganti semua placeholder dengan secret unik.
2. Periksa `BOOTSTRAP_OWNER_EMAIL` dan `APP_HTTP_PORT` pada `.env`. Password owner awal tersimpan di `BOOTSTRAP_OWNER_PASSWORD`; simpan dengan aman. Jangan commit atau bagikan `.env`.
3. Jalankan `docker compose up --build -d`.
4. Buka `http://localhost:8088` (atau port pada `APP_HTTP_PORT`) dan login dengan username serta password bootstrap di `.env`.

Frontend dan API memakai origin yang sama; Nginx meneruskan `/api/` ke backend. PostgreSQL dan AI tidak dipublikasikan ke host. Backend menjalankan migrasi otomatis dan mengimpor fixture demo historis pada database baru.

`GEMINI_API_KEY` boleh kosong; service AI tetap menyediakan fallback lokal. Untuk domain publik, pasang HTTPS melalui reverse proxy/ingress yang digunakan host deploy. Saat provisioning owner selesai, kosongkan variabel `BOOTSTRAP_OWNER_*` pada environment deployment.

## Deploy service terpisah

Folder `frontend/`, `backend/`, dan `ai/` masing-masing berisi Dockerfile dan konfigurasi internal. Konfigurasi gabungan yang disarankan berada di root `docker-compose.yml` agar service key dan jaringan internal tersambung konsisten.

## Data dan batas periode

`ds/` menyimpan berkas sumber dari tim DS. Runtime chatbot membaca CSV di `ai/data/ds/`. Dataset transaksi adalah dummy 1 Januari–30 Oktober 2026; prediksi 31 Oktober–29 November 2026 telah lewat per 18 Desember 2026 dan ditampilkan sebagai arsip.

## Pengembangan lokal

Frontend: `cd frontend`, `npm ci`, `npm test`, `npm run dev`. Untuk mode demo development, biarkan `VITE_API_URL` tidak diisi. Untuk mode API lokal, atur `VITE_API_URL` ke URL backend yang dapat dijangkau browser.

Backend dan chatbot memiliki petunjuk konfigurasi masing-masing pada `backend/README.md` dan `ai/README.md`. Migrasi database serta fixture historis berjalan otomatis saat backend tersambung ke PostgreSQL.
