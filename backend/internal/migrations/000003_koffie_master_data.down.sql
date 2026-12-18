DROP TABLE IF EXISTS recipes;
ALTER TABLE bahan DROP COLUMN IF EXISTS satuan_resep;
ALTER TABLE bahan DROP COLUMN IF EXISTS isi_per_satuan;
ALTER TABLE bahan DROP COLUMN IF EXISTS harga_beli;
-- Master data and historical demo transactions are intentionally not deleted by rollback.
