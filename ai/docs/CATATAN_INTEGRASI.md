# Catatan integrasi Chatbot dengan Backend (Go), Frontend (React) dan Data Science

Status per 17 Desember 2026, berdasarkan pemeriksaan kode `Back-end-main` dan `koffie-kawan-frontend`.

## Sudah selaras
- Kontrak HTTP: `POST /internal/v1/inference`, header `X-Internal-Service-Key`, amplop `{success,result,error}`, env `AI_SERVICE_URL`, `AI_SERVICE_API_KEY`, `AI_SERVICE_TIMEOUT`.
- Nama field konteks (menus, bahan/stock, orders) cocok dengan skema pydantic chatbot.
- Nama dan harga 26 menu di backend sama dengan Excel DS. Data chatbot = Excel DS terbaru (1000 transaksi).

## Yang harus dikerjakan di Backend
1. `/ai/inference` hanya untuk role `pemilik`, dan role diambil dari JWT, bukan dari body request.
2. Backend harus menyusun `context` (menu, stok, pesanan) sebelum meneruskan ke chatbot. Saat ini handler hanya meneruskan `{task,payload}` apa adanya.
3. Seed bahan baku baru 6 dari 21 bahan. Lengkapi 21 bahan, dengan kode yang sama dengan Excel DS (di Excel BHN-001 = Biji Kopi, di seed BHN-001 = Sirup). Chatbot mencocokkan bahan lewat **nama**, bukan kode. Stok dalam satuan beli (Kotak, Kg, Botol).
4. Kolom `bahan.prediksi` masih angka manual. Isi dari `prediksi_kebutuhan_bahan_30_hari.csv`.
5. Tabel log chat (`ai_chat_logs`) belum ada, padahal README menyebutnya.
6. Endpoint publik `/orders/chatbot` dan `/orders/chatbot/unrecognized` berasal dari ruang lingkup lama (chatbot pelanggan). Hapus atau nonaktifkan.

## Yang harus dikerjakan di Frontend
1. FE belum memanggil backend atau chatbot sama sekali (`localStorage` saja, asisten berbasis regex lokal). Hubungkan komponen Asisten ke `/ai/inference`.
2. Data contoh FE masih 50 transaksi, sedangkan DS dan chatbot memakai 1000.
3. Stok FE memakai satuan resep (gr/ml), backend dan chatbot memakai satuan beli.
4. Role FE `owner`/`cashier`, backend `pemilik`/`kasir`. Petakan saat memanggil API.
5. Menu Asisten hanya ditampilkan untuk Pemilik.

## Ruang lingkup
Chatbot sekarang untuk Pemilik (analisis dan rekomendasi). Alur pesanan Kasir masih ada di kode dan README sebagai kemampuan lama, belum dihapus supaya tes dan integrasi lama tetap jalan. Jawaban DS (prediksi stok, laba kotor, pemakaian bahan) sudah dibatasi ke Pemilik.
