# Koffie Kawan — Coffee Shop Management System

Aplikasi frontend React + Vite untuk operasional kedai kopi. Frontend dapat berjalan dalam mode demo lokal atau terhubung ke Backend Go melalui `VITE_API_URL`. Dalam mode backend, data operasional dan autentikasi berasal dari server; riwayat Business Assistant tetap lokal di browser.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka URL lokal yang ditampilkan Vite. Untuk memeriksa produksi dan pengujian:

```bash
npm test
npm run build
npm run preview
```

## Akun demo

| Peran | Username | Email | Kata sandi |
| --- | --- | --- | --- |
| Pemilik (demo lokal) | `owner` | `owner@koffiekawan.com` | `owner123` |
| Kasir (demo lokal) | `kasir` | `kasir@koffiekawan.com` | `kasir123` |

Login menerima username atau email. Akun backend development berbeda: `pemilik` / `pemilik123` dan `kasir` / `kasir123`. Backend produksi harus memakai akun yang diprovisikan secara aman.

Pemilik mengakses dashboard, pesanan, menu, stok, resep, laporan, analisis Business Assistant, dan pengaturan. Kasir mengakses dashboard, pesanan, menu, riwayat transaksi, dan pengaturan terbatas. Hak akses pada mode backend diverifikasi oleh JWT dan middleware backend; proteksi route frontend hanya untuk navigasi.

## Data dan stok

Data demo Data Science mencakup 26 menu, 21 bahan baku, dan 112 baris resep. `src/data/sourceData.js` memuat 1.000 transaksi dummy (1 Januari–30 Oktober 2026), HPP/laba, pemakaian, performa menu, hasil prediksi 30 hari, dan evaluasi model. Data tersebut adalah contoh historis, bukan transaksi operasional. Pada mode backend, endpoint bootstrap menjadi sumber data untuk menu, stok, resep, dan transaksi.

Saldo stok demo dan batas minimum belum diisi karena sumber data tidak menyediakannya. Lakukan stok opname sebelum pesanan dengan resep terkait dapat diselesaikan. Backend memvalidasi resep dan saldo, lalu mencatat transaksi serta pengurangan stok setelah pembayaran berhasil. Perubahan stok dan riwayat pergerakan dicatat di backend.

Manajemen Stok memiliki empat bagian: Stok Bahan, Resep, Riwayat Stok, dan Prediksi Stok. Riwayat menggabungkan perubahan operasional dengan pemakaian historis dataset; saldo sebelum/sesudah tidak ditampilkan untuk catatan historis tanpa data saldo. Prediksi adalah hasil dataset lokal dan tidak diperbarui secara real-time. Rentang sumber berakhir 30 Oktober 2026; prediksi 30 hari tersebut sudah lewat dan perlu diperlakukan sebagai arsip sampai notebook dijalankan kembali dengan data terbaru.

Mode demo menyimpan perubahan di `localStorage`. Pemilik dapat menggunakan **Pengaturan → Reset data demo** untuk mengembalikan data lokal atau backend yang sedang digunakan.

## Integrasi backend

Salin `.env.example` ke `.env` dan isi `VITE_API_URL` dengan origin Backend Go, misalnya `http://localhost:8080`. Jangan menaruh JWT secret, service key, atau Gemini API key di frontend. Jika `VITE_API_URL` kosong, aplikasi berjalan dengan data demo lokal; mode tersebut tidak sesuai untuk deployment operasional.

Business Assistant pada mode backend mengirim pertanyaan ke `POST /api/v1/ai/inference` tanpa konteks bisnis dari browser. Backend harus membangun konteks dari database, mengisi role dari JWT, dan membatasi endpoint untuk Pemilik. AI bersifat read-only; pencatatan transaksi hanya melalui POS.

## Fitur

- POS dengan pencarian/kategori, keranjang, tunai/QRIS/transfer, perhitungan kembalian, validasi stok, dan nota browser-print.
- CRUD menu, bahan baku, dan resep; pergerakan stok serta status stok minimum.
- Laporan periode/metode pembayaran, detail transaksi, grafik, dan ekspor `.xlsx`.
- Ringkasan dashboard dan Business Assistant berbasis analisis deterministik dari data lokal untuk pemilik.

Dalam mode demo, Business Assistant menghitung jawaban dari dataset dummy lokal. Dalam mode backend, jawaban memerlukan Backend Go dan AI FastAPI yang tersedia. Pemesanan lewat chat tidak diaktifkan; kasir menggunakan POS.
