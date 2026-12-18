# Kontrak API Koffie Kawan FE–BE–AI

Dokumen ini mengikuti implementasi saat ini di frontend React, backend Go, dan AI FastAPI.

## Jalur dan autentikasi

| Pemanggil | Endpoint | Akses |
| --- | --- | --- |
| Frontend | `POST /api/v1/auth/login` | Publik; body `{"username":"pemilik","password":"…"}`. Response memuat `data.access_token`, `data.token`, dan `data.user`. |
| Frontend | `POST /api/v1/auth/register` | JWT Pemilik; hanya Pemilik dapat membuat akun Kasir. Permintaan anonim mendapat 401. |
| Frontend | `GET /api/v1/bootstrap` | JWT wajib. Pemilik menerima menu, bahan, order, stock logs, dan resep; Kasir hanya menerima menu dan order dengan `cashier` sama dengan email JWT. |
| Frontend | `POST /api/v1/menus`, `PUT /api/v1/menus/:id`, `PATCH /api/v1/menus/:id/toggle` | JWT Pemilik. Field menu: `nama`, `harga`, `grup`, `kategori`, `foto`. |
| Frontend | `GET /api/v1/bahan`, `GET /api/v1/stock-logs`, seluruh mutasi `/api/v1/bahan/*` | JWT Pemilik. Update memakai `stok`, `min`, `expired`; mutasi memakai `qty`, `note`. Kuantitas API adalah satuan beli backend. |
| Frontend | `POST /api/v1/orders` | JWT Pemilik/Kasir. Checkout mengirim `source`, `customer`, `pay`, `paymentMethod`, `cashReceived`, `items[{menuId,name,price,qty}]`. Server mengabaikan nama/harga kiriman, mengikat kasir ke email JWT, dan menghitung ulang harga dari menu tersimpan. `pay:true` memvalidasi stok dan memotongnya dalam transaksi. |
| Frontend | `GET /api/v1/orders`, `GET /api/v1/orders/:id` | Pemilik semua transaksi; Kasir hanya transaksi yang `cashier`-nya cocok dengan email JWT. Order historis yang berlabel umum tidak ditampilkan ke Kasir. |
| Frontend | `POST /api/v1/orders/:id/pay`, `PATCH /api/v1/orders/:id/status` | Pemilik atau Kasir pemilik transaksi. Akses Kasir ke order lain dijawab 404. |
| Frontend | `POST /api/v1/reset-demo` | JWT Pemilik; mengembalikan data demo backend. Endpoint ini tidak dapat dipanggil kasir tanpa 403. |
| Backend | `POST {AI_SERVICE_URL}/internal/v1/inference` | Header `X-Internal-Service-Key`, hanya di jaringan internal Compose. |

Response backend memakai envelope `{"success":true,"message":"…","data":…}`; klien FE mengembalikan `data`. Login mengirim Bearer token pada request selanjutnya. Role backend adalah `pemilik`/`kasir`, dipetakan FE menjadi `owner`/`cashier`.

## Alur AI yang diterapkan

1. FE mengirim `POST /api/v1/ai/inference` dengan JWT dan body `{"task":"chat","payload":{"message":"…","session_id":"…"}}`. FE tidak mengirim konteks bisnis atau service key.
2. Router backend membatasi endpoint AI ke Pemilik. Handler mengambil snapshot database, mengganti konteks dari browser, memasang role dari JWT, waktu WIB, menu, stok terverifikasi, dan seluruh order.
3. Backend mengirim `{task,payload}` ke AI melalui `/internal/v1/inference` dan header `X-Internal-Service-Key`.
4. AI membalas `{success,result,error}`. Backend membungkusnya di `data`; FE membaca `data.result.reply`.

AI tetap read-only. Backend menolak task selain `chat` dan menolak intent `pesan_menu`/`order_draft` dengan HTTP 422. Tidak ada tombol konfirmasi order dari AI pada frontend saat ini. Kasir tidak memiliki akses ke AI; dokumentasi AI generik tentang ekstraksi pesanan tidak mengubah batas ini.

Contoh request FE ke backend:

```json
{
  "task": "chat",
  "payload": {
    "message": "Berapa menu paling laris?",
    "session_id": "session-uuid"
  }
}
```

Backend menambahkan `payload.context`; browser tidak dipercaya untuk mengisi `role`, stok, menu, atau transaksi.

## Status error yang terlihat FE

| HTTP | Arti |
| --- | --- |
| 401 | Token tidak ada/kedaluwarsa; FE menghapus sesi dan meminta login lagi. |
| 403 | Role tidak diizinkan, termasuk akses AI atau reset oleh Kasir. |
| 422 | AI mengembalikan intent pesanan yang tidak didukung sebagai transaksi. |
| 502 | AI service tidak tersedia atau gagal merespons. |
| 429 | Rate limit backend; FE menampilkan pesan tunggu. |

Validasi runtime lintas service memerlukan Docker dan database; kontrak di atas diperiksa statis terhadap route, model JSON, adapter FE, dan handler AI.
