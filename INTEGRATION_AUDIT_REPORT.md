# Laporan audit, integrasi, dan penataan Koffie Kawan

Tanggal pemeriksaan: 18 Desember 2026

## Struktur workspace

```text
frontend/   React/Vite, Nginx, Dockerfile, dan pengujian frontend
backend/    REST API Go/Gin, migrasi SQL, Dockerfile
ai/         FastAPI, model/knowledge, data DS runtime, Dockerfile
ds/        notebook, workbook sumber, dan hasil CSV DS
 database/  dokumentasi PostgreSQL dan migrasi
 docker-compose.yml
```

Folder aplikasi internal dipertahankan. Seluruh ZIP sumber di Downloads tidak diubah. Data runtime chatbot tersedia di `ai/data/ds/`; salinan/hasil DS berada di `ds/`.

## Perubahan lanjutan

- `.gitignore` mencakup environment files (dengan pengecualian `.env.example`), node_modules, build/dist, coverage, cache Vite/Next, virtualenv Python, pytest cache, dan `.tools/` lokal.
- File yang sebelumnya telanjur tracked dari `node_modules/` dan `dist/` sudah dikeluarkan dari Git index (8618 staged deletions: 8602 dependency dan 16 output build). Penghapusan hanya staged; file lokal tetap ada. Tidak ada source atau history yang dihapus/ditulis ulang. Perubahan ini belum di-commit.
- Error kompilasi backend dibereskan: sentinel stok, helper pointer data seed, serta import `strings`; `gofmt` dijalankan. Module Go dirapikan ke directive `go 1.25`; Dockerfile memakai Go 1.27.5 dan Alpine 3.25.
- AI produksi mewajibkan internal service key; contoh env tidak memuat nilai default key. Root Compose memberikan Gemini key hanya ke AI dan internal key hanya kepada backend serta AI.
- Kontrak AI dan integrasi frontend/backend didokumentasikan di `ai/docs/API_CONTRACT.md`.

## Hasil verifikasi yang benar-benar dijalankan

| Komponen | Perintah/pemeriksaan | Hasil |
|---|---|---|
| Frontend | `npm ci` di `frontend/` | Lulus; 111 paket, 0 vulnerability dilaporkan. Ada peringatan dependency Recharts deprecated. |
| Frontend | `npm test` | Lulus: 10/10. |
| Frontend | `npm run build` | Lulus: Vite mentransformasi 2.026 modul. |
| Backend | `go test ./...` memakai toolchain Go 1.27.5 | Lulus seluruh package; handler, service, dan tests lulus. |
| AI | install `ai/requirements.txt`, `pip check` | Lulus; tidak ada broken requirements. |
| AI | `python -m pytest -q` | Lulus: 99 passed. |
| DS | validasi CSV melalui parser CSV; 8 file di `ds/` dan 8 di `ai/data/ds/` | Lulus; header unik, jumlah kolom konsisten, baris tidak kosong. File: evaluasi_model_prediksi (84x7), pemakaian_harian_bahan (303x22), performa_menu (26x7), prediksi_kebutuhan_bahan_30_hari (21x9); ukuran sama pada dua lokasi. |
| Git | `git ls-files -ci --exclude-standard` | 0 file tracked yang saat ini diabaikan. Tracked env files: 0. `.env` lokal diabaikan. |
| Git | `git diff --check` | Lulus; hanya warning konversi akhir baris Windows pada README. |
| Compose | parse YAML dan pemeriksaan statis service/dependency/volume/key | Lulus sebagai pemeriksaan statis, bukan validasi Docker Compose CLI. |

Kontrak API diperiksa secara statis: login/bootstrap, shape data dashboard, order/create, dan response AI cocok dengan kode klien/server. Frontend mengirim pesan/session ke backend; service key dan Gemini key tidak ditemukan di source/build browser. Backend membatasi reset-demo dan AI kepada role Pemilik; endpoint owner dan kasir memakai middleware role. Tidak ada reset endpoint yang dipanggil selama audit.

## Git dan rekomendasi migrasi

Remote `origin` saat ini tetap `https://github.com/Koffie-Kawan/Front-end.git` untuk fetch/push. Remote tidak diubah dan tidak ada push. Karena root sekarang berisi frontend, backend, AI, DS, database, dan Compose, rekomendasi jangka panjang adalah repository monorepo baru (atau rename repository setelah keputusan tim), bukan menjadikan monorepo permanen di repo yang bernama Front-end.

Langkah aman: buat repo monorepo kosong; pertahankan repo/branch dan seluruh history lama; tinjau serta commit perubahan pemindahan dan pengeluaran generated files; tambahkan remote baru dengan nama terpisah (jangan timpa `origin`); push branch biasa tanpa force; verifikasi tree/history pada remote baru; baru ubah default remote setelah keputusan tim. Belum ada langkah remote/push yang dilakukan.

Catatan status lokal: Git menunjukkan staged penghapusan generated files lama serta perubahan layout/pemindahan root frontend. Source frontend ada di `frontend/`; penghapusan staged yang dibuat audit hanya path `node_modules/` dan `dist/`. Belum ada commit.

## Docker dan deployment

Compose mengatur PostgreSQL 16 dengan volume bernama `postgres_data`, AI dan backend pada jaringan internal, backend menunggu database dan AI sehat, frontend menunggu backend sehat, dan hanya frontend yang mempublikasikan port. Nginx meneruskan `/api/` ke backend dan melayani SPA. Dockerfile ketiga service memiliki healthcheck terkait. Environment wajib untuk database/JWT/internal key menggunakan ekspresi required; Gemini key opsional. Nilai secret tidak dicantumkan dalam laporan.

Docker CLI tidak terpasang/tersedia pada PATH lingkungan audit. Maka perintah `docker compose config`, `build`, `up -d`, `ps` tidak dapat dijalankan. Tidak ada image/service runtime yang dibangun atau dijalankan. Smoke test akses frontend, healthcheck live, login Pemilik, dashboard dari PostgreSQL, jawaban AI, dan pembacaan DS oleh AI belum terverifikasi end-to-end. Jangan anggap hasil pemeriksaan statis sebagai pengganti smoke test tersebut.

## Temuan terbuka dan checklist sebelum deployment

- [ ] Sediakan Docker Engine/Compose, lalu jalankan `docker compose config`, `docker compose build`, `docker compose up -d`, dan `docker compose ps` dari root.
- [ ] Lakukan smoke test frontend, backend health, AI health, login Pemilik, dashboard dengan PostgreSQL, AI Assistant, dan akses AI ke CSV DS.
- [ ] Pastikan secret `.env` deployment unik, tidak commit `.env`, atur kredensial bootstrap owner, dan verifikasi HTTPS serta domain melalui platform deployment.
- [ ] Tentukan repository monorepo baru dan jalankan migrasi Git aman; jangan force push.
- [ ] Tinjau warning dependency Recharts deprecated.

Tidak ada database yang dihapus, deploy publik, push, atau perubahan remote selama audit.
