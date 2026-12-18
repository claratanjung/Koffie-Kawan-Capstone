# Audit Migrasi Git Koffie Kawan

Tanggal: 18 Desember 2026
Cakupan: pemeriksaan read-only tree Git lama (`HEAD`) terhadap monorepo pada workspace. Satu-satunya file yang dibuat oleh audit ini adalah laporan ini.

## Kesimpulan

**Isi migrasi frontend lengkap: tidak ditemukan source frontend lama yang hilang.** Semua 25 path yang sebelumnya berada di root memiliki path pasangannya di `frontend/`. Sembilan file sama persis dengan blob lama; 16 file berubah. Perbedaan itu perlu dipahami sebagai perubahan integrasi/pengembangan, bukan kehilangan saat pemindahan.

**File yang saat ini staged untuk dihapus sebanyak 8.618 seluruhnya generated:** 8.602 path di `node_modules/` dan 16 path di `dist/`. Tidak ada source code di antara staged deletion tersebut.

Migrasi **aman secara isi untuk disiapkan menjadi commit**, tetapi jangan commit index saat ini secara buta. Source lama masih tampil sebagai penghapusan unstaged, sedangkan folder monorepo baru masih untracked. Pastikan satu commit migrasi mencakup salinan di `frontend/`, seluruh folder layanan, konfigurasi, dan penghapusan file generated. Audit ini tidak melakukan staging atau commit.

## Perbandingan frontend lama dan `frontend/`

Audit membandingkan path root yang ada pada `HEAD`: `src/**`, `index.html`, `package.json`, `package-lock.json`, dan `vite.config.js`.

- Path lama: 25; pasangan yang ada di `frontend/`: 25; hilang: 0.
- Sama persis byte-for-byte dengan versi `HEAD`: 9 (index.html, package.json, package-lock.json, vite.config.js, logo, initialData.js, main.jsx, exportExcel.js, exportExcel.test.js).
- Berbeda dari versi `HEAD`: 16 (App.jsx, AppLayout.jsx, UI.jsx, initialData.test.js, DataContext.jsx, index.css, Assistant, Dashboard, Login, Menus, Orders, Recipes, Reports, Settings, Stock, dan utils/format.js).
- Berkas berbeda di atas tetap ada pada lokasi pasangannya. Perubahan terbesar berada pada DataContext, halaman Stock, Assistant, dan Recipes; sesuai integrasi aplikasi ke API/backend dan fungsi monorepo. Perubahan tes `initialData.test.js` juga ada. Perubahan-perubahan ini bukan salinan byte identik, jadi tinjau diff sebagai bagian dari code review sebelum commit.
- Folder frontend juga memiliki berkas tambahan yang tidak ada di daftar root lama: `src/data/sourceData.js`, `src/services/{adapters,api,ai}.js`, `src/services/adapters.test.js`, Dockerfile, konfigurasi Nginx, README, dan `.env.example`.
- Semua halaman (`Assistant`, `Dashboard`, `Login`, `Menus`, `Orders`, `Recipes`, `Reports`, `Settings`, `Stock`), komponen (`AppLayout`, `UI`), hook (`DataContext`), asset logo, utilitas (`exportExcel`, `format`), dan kedua test lama ditemukan di `frontend/`.

### Manifest dan lockfile

`frontend/package.json` dan `frontend/package-lock.json` sama byte-for-byte dengan file versi lama pada `HEAD`. `npm ls --depth=0 --prefix frontend` berhasil dan dependency tree terpasang konsisten: React, React DOM, React Router, Recharts, Lucide, fflate, Vite, dan plugin React. Tes frontend sebelumnya di workspace ini juga mencatat `npm ci`, 10/10 test, dan build berhasil. Tidak ada manifest root yang diperlukan setelah pemindahan; frontend dijalankan dari folder `frontend/`.

## Pemeriksaan area monorepo lain

- **backend/**: sumber Go, `go.mod`/`go.sum`, handler, middleware, router, service, model, repository, test, migrasi, Dockerfile, README, dan contoh env tersedia.
- **ai/**: aplikasi FastAPI, requirements, konfigurasi Docker, test, knowledge, model, docs, notebook/evaluasi, serta dataset runtime tersedia.
- **ds/**: notebook capstone, workbook, README, dan empat keluaran CSV tersedia.
- **database/**: README menjelaskan database dan lokasi migrasi kanonis.
- **scripts/**: `prepare-deploy.mjs` tersedia.
- **docker-compose.yml**: mendefinisikan database, AI, backend, dan frontend; PostgreSQL memakai named volume; service backend menunggu database dan AI sehat, frontend menunggu backend sehat; hanya frontend mempublikasikan port host. Nginx meneruskan `/api/` ke backend dan memakai fallback SPA.

Pemeriksaan ini memastikan file/folder dan relasi konfigurasi utama tersedia; bukan pengujian Docker runtime atau smoke test deployment.

## Git ignore dan environment files

`.gitignore` root mencakup `.env` dan `.env.*` dengan pengecualian `.env.example`, `.tools/`, `node_modules`, `dist`, build, coverage, cache Vite/Next, virtualenv Python, pytest cache, bytecode, dan coverage file. Ignore tambahan lokal pada `ai/` dan `backend/` juga tersedia.

`git check-ignore` mengonfirmasi `.env`, `frontend/.env`, `frontend/node_modules`, `frontend/dist`, `ai/.venv`, dan `backend/.env` diabaikan. Pencarian daftar file tracked tidak menemukan environment file selain contoh. File `.env.example` root, frontend, backend, dan AI tersedia. Pemeriksaan nama/kelas nilai menunjukkan field secret memakai placeholder atau kosong; nilai konfigurasi umum seperti nama service, port, dan timeout adalah contoh, bukan kredensial asli. Tidak ada nilai secret yang disalin ke laporan.

## Status 8.618 generated files

Staged deletion saat ini dikelompokkan sebagai:

| Lokasi | Jumlah | Penilaian |
|---|---:|---|
| `node_modules/` | 8.602 | Dependency terpasang; dapat dibuat kembali dari package manifest/lockfile. |
| `dist/` | 16 | Output build; dapat dibuat kembali dengan build frontend. |
| Path lain | 0 | Tidak ada staged deletion di luar dua folder generated tersebut. |

File lokal tidak dihapus oleh perubahan index yang diperiksa. Pengeluaran dari tracking tidak menghapusnya dari history Git lama; perubahan ini juga belum di-commit.

## Remote dan status staging

Remote `origin` yang terbaca saat audit adalah `https://github.com/Koffie-Kawan/Koffie-Kawan-Capstone.git` untuk fetch dan push. Audit hanya membaca konfigurasi; remote tidak diubah dan tidak ada push.

`git status` memperlihatkan path frontend lama di root sebagai deletion unstaged (` D`) dan folder/berkas monorepo baru termasuk `frontend/` sebagai untracked (`??`). Generated files di atas sudah staged sebagai deletion (`D `). Artinya, isi migrasi ada di disk, tetapi belum seluruhnya masuk index. Sebelum commit, tinjau diff 16 file frontend yang berubah, lalu siapkan satu perubahan migrasi yang koheren agar file baru tidak tertinggal dan source frontend tidak hanya terhapus dari commit.

## Batas audit

Tidak ada file source yang diubah, dihapus, di-stage, di-commit, atau di-reset selama audit. Tidak ada koneksi remote atau push. Tidak ada file yang diketahui hilang sehingga tidak diperlukan langkah pemulihan. Kesimpulan berdasarkan tree `HEAD` lokal dan working tree saat pemeriksaan.
