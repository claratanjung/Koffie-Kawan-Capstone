# Database Koffie Kawan

PostgreSQL dijalankan sebagai service `database` dari `../docker-compose.yml`. Data persisten disimpan di Docker volume `postgres_data`; database tidak diekspos langsung ke internet.

Sumber skema dan migrasi yang digunakan backend berada di `../backend/migrations/`. Backend menjalankan migrasi secara otomatis saat mulai. Folder migrasi tidak diduplikasi di sini agar tidak ada dua sumber skema yang bisa berbeda.

Sebelum mengganti database yang sudah berisi data nyata, backup dan tinjau semua migrasi terlebih dahulu. Data Excel yang diimpor backend merupakan fixture historis/demo.
