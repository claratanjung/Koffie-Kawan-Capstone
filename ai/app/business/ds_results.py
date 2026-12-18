"""Hasil analisis tim Data Science yang dibaca chatbot (read-only, deterministik).

Sumber: data/ds/*.csv, keluaran notebook data/ds/CAPSTONE_Koffie_Kawan_DS.ipynb pada dataset
DATA_DUMMY_CAPSTONE_FIX.xlsx (1000 transaksi, Jan-Okt 2026, DATA DUMMY). Angka tidak dihitung ulang oleh
LLM; chatbot hanya membaca CSV lalu menyusun kalimat. Khusus Pemilik (data penjualan/laba/prediksi).

Yang dijawab:
  - prediksi kebutuhan bahan baku 30 hari ke depan (model terbaik hasil perbandingan 4 model di notebook DS)
  - pemakaian dan biaya bahan baku selama periode data
  - menu dengan total laba kotor terbesar
"""
from __future__ import annotations

import csv
import math
import re
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
from functools import lru_cache

from app.catalog import bahan_info, load_catalog
from app.config import ROOT
from app.preprocess import normalize

DS_DIR = ROOT / "data" / "ds"
BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September",
         "Oktober", "November", "Desember"]
BASELINE = "Baseline (rata-rata latih)"
SOURCE_PRED = {"source": "data/ds/prediksi_kebutuhan_bahan_30_hari.csv", "title": "prediksi kebutuhan stok (Data Science)"}
SOURCE_USE = {"source": "data/ds/pemakaian_harian_bahan.csv", "title": "pemakaian bahan baku (Data Science)"}
SOURCE_PROFIT = {"source": "data/ds/performa_menu.csv", "title": "laba kotor per menu (Data Science)"}


def rp(n: float) -> str:
    return "Rp" + f"{round(n):,}".replace(",", ".")


def num(n: float, desimal: int = 0) -> str:
    return f"{n:,.{desimal}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def tgl(d: date) -> str:
    return f"{d.day} {BULAN[d.month - 1]} {d.year}"


@lru_cache
def _read(name: str) -> list[dict]:
    with open(DS_DIR / name, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


@lru_cache
def meta() -> dict:
    """Ringkasan hasil evaluasi model + rentang data, diturunkan dari CSV (bukan ditulis tangan)."""
    per_model: dict[str, list[float]] = {}
    for r in _read("evaluasi_model_prediksi.csv"):
        v = float(r["WAPE_mingguan_%"]) if r["WAPE_mingguan_%"] not in ("", "nan", "NaN") else math.nan
        if not math.isnan(v):
            per_model.setdefault(r["model"], []).append(v)
    mean = {m: sum(v) / len(v) for m, v in per_model.items()}
    best = min(mean, key=mean.get)
    dates = [r["tanggal"] for r in _read("pemakaian_harian_bahan.csv")]
    first, last = date.fromisoformat(min(dates)), date.fromisoformat(max(dates))
    return {"model": best, "wape_model": mean[best], "wape_baseline": mean[BASELINE],
            "data_start": first, "data_end": last,
            "pred_start": last + timedelta(days=1), "pred_end": last + timedelta(days=30)}


# ------------------------------------------------------------------ pemicu pertanyaan
_FORECAST = re.compile(r"\b(prediksi|perkiraan|estimasi|proyeksi|ramal\w*|forecast)\b")
_TOPIC = re.compile(r"\b(stok|bahan|kebutuhan|belanja|beli|restock)\b")
_NEED_AHEAD = re.compile(r"\b(kebutuhan|perlu (dibeli|beli|belanja)|harus (dibeli|beli|belanja)|butuh)\b.*"
                         r"\b(30 hari|bulan depan|sebulan|ke depan|minggu depan|sebulan ke depan)\b")
_USAGE = re.compile(r"\b(pemakaian|dipakai|dipake|terpakai|boros)\b")
_USAGE2 = re.compile(r"\b(biaya|pengeluaran) (bahan|belanja)\b|\bbahan\b.*\b(termahal|paling mahal)\b")
_BAHAN = re.compile(r"\b(bahan|bahan baku|biaya)\b")


def wants_forecast(q: str) -> bool:
    q = normalize(q)
    return bool((_FORECAST.search(q) and _TOPIC.search(q)) or _NEED_AHEAD.search(q))


def wants_usage(q: str) -> bool:
    q = normalize(q)
    return bool((_USAGE.search(q) and _BAHAN.search(q)) or _USAGE2.search(q))


def _match_names(question: str, names: list[str]) -> list[str]:
    q = normalize(question)
    hits = [n for n in names if re.search(rf"\b{re.escape(normalize(n))}\b", q)]
    if hits:
        return hits
    # kata kunci tunggal ("susu", "gula"), kecuali kata itu bagian dari bahan lain yang disebut penuh
    for n in names:
        for w in (w for w in normalize(n).split() if len(w) > 3):
            if re.search(rf"\b{w}\b", q):
                hits.append(n)
                break
    return hits


# ------------------------------------------------------------------ prediksi kebutuhan stok
def _cost_per_resep_unit(nama: str) -> float:
    b = bahan_info().get(nama.lower())
    return b["harga_beli"] / b["isi_per_satuan"] if b else 0.0


def forecast_facts(question: str, stock: list[dict] | None = None, as_of: date | None = None) -> str:
    rows = _read("prediksi_kebutuhan_bahan_30_hari.csv")
    m = meta()
    periode = f"{tgl(m['pred_start'])} sampai {tgl(m['pred_end'])}"
    as_of = as_of or datetime.now(ZoneInfo("Asia/Jakarta")).date()
    if m["pred_end"] < as_of:
        return (f"Hasil prediksi Data Science yang tersedia mencakup {periode}, berdasarkan data sampai "
                f"{tgl(m['data_end'])}. Periode tersebut sudah berakhir pada {tgl(m['pred_end'])}; "
                "angka ini tidak dapat dipakai sebagai rekomendasi stok saat ini. Perbarui data dan jalankan ulang notebook Data Science.")
    hits = _match_names(question, [r["bahan"] for r in rows])
    chosen = [r for r in rows if r["bahan"] in hits] if hits else sorted(
        rows, key=lambda r: float(r["prediksi_30_hari"]) * _cost_per_resep_unit(r["bahan"]), reverse=True)[:5]

    lines = [f"Perkiraan kebutuhan bahan baku 30 hari ({periode}) dari model Data Science ({m['model']}), "
             f"dibuat dari data sampai {tgl(m['data_end'])}:"]
    for r in chosen:
        need, buffered = float(r["prediksi_30_hari"]), float(r["prediksi_dengan_cadangan"])
        lines.append(f"- {r['bahan']}: sekitar {num(need)} {r['satuan_resep']} "
                     f"(aktual 30 hari terakhir {num(float(r['aktual_30_hari_terakhir']))} {r['satuan_resep']}); "
                     f"dengan cadangan 10% setara {r['kebutuhan_satuan_beli']} {r['satuan']}.")
    if not hits:
        lines.append("(5 bahan dengan perkiraan biaya terbesar; sebut nama bahan untuk melihat satu bahan.)")

    if stock:
        by_name = {normalize(s["nama"]): s for s in stock}
        gaps = []
        for r in (chosen if hits else rows):
            s = by_name.get(normalize(r["bahan"]))
            if not s:
                continue
            isi = float(r["isi_per_satuan"])
            kurang = float(r["prediksi_dengan_cadangan"]) - float(s["stok"]) * isi
            gaps.append((r, float(s["stok"]), max(0.0, kurang) / isi))
        gaps = [g for g in gaps if g[2] > 0] if not hits else gaps
        if gaps:
            gaps.sort(key=lambda g: g[2] * float(g[0]["isi_per_satuan"]) * _cost_per_resep_unit(g[0]["bahan"]), reverse=True)
            lines.append("Dibandingkan stok sekarang (stok dianggap dalam satuan beli):")
            for r, stok, kurang_beli in gaps[:5]:
                status = (f"kurang sekitar {math.ceil(kurang_beli)} {r['satuan']}" if kurang_beli > 0
                          else "stok sudah cukup")
                lines.append(f"- {r['bahan']}: stok {num(stok, 1)} {r['satuan']}, {status}.")
        elif not hits:
            lines.append("Bahan yang tercatat di stok sekarang sudah cukup untuk perkiraan ini.")
        lines.append("Bahan yang belum tercatat di data stok tidak ikut dibandingkan.")

    lines.append(f"Catatan: ini perkiraan kebutuhan, bukan jumlah pembelian (kurangi dengan stok fisik). Model dilatih "
                 f"pada data dummy dan akurasinya terbatas (WAPE mingguan rata-rata {num(m['wape_model'], 1)}%, "
                 f"baseline {num(m['wape_baseline'], 1)}%), jadi pakai sebagai gambaran awal, bukan angka pasti.")
    return "\n".join(lines)


# ------------------------------------------------------------------ pemakaian & biaya bahan
@lru_cache
def usage_table() -> list[dict]:
    """Pemakaian total per bahan selama periode data + biaya bahan (takaran resep x harga beli)."""
    harian = _read("pemakaian_harian_bahan.csv")
    kode_to = {b["kode"]: b for b in load_catalog()["bahan"]}
    out = []
    for kode, b in kode_to.items():
        total = sum(float(r[kode]) for r in harian if r.get(kode) not in (None, ""))
        out.append({"nama": b["nama"], "satuan_resep": b["satuan_resep"], "pemakaian": total,
                    "biaya": total * b["harga_beli"] / b["isi_per_satuan"]})
    return sorted(out, key=lambda x: x["biaya"], reverse=True)


def usage_facts(question: str) -> str:
    m, table = meta(), usage_table()
    total = sum(r["biaya"] for r in table)
    hits = _match_names(question, [r["nama"] for r in table])
    chosen = [r for r in table if r["nama"] in hits] if hits else table[:5]
    lines = [f"Pemakaian dan biaya bahan baku {tgl(m['data_start'])} sampai {tgl(m['data_end'])} "
             f"(takaran resep x harga beli, hasil analisis Data Science; total biaya bahan {rp(total)}):"]
    for i, r in enumerate(chosen, 1):
        lines.append(f"{i}. {r['nama']}: {num(r['pemakaian'])} {r['satuan_resep']}, biaya {rp(r['biaya'])} "
                     f"({r['biaya'] / total * 100:.1f}% dari total biaya bahan)")
    lines.append("Angka berasal dari data dummy, bukan transaksi nyata.")
    return "\n".join(lines)


# ------------------------------------------------------------------ laba kotor per menu
def profit_menu_facts(n: int = 3) -> str:
    rows = sorted(_read("performa_menu.csv"), key=lambda r: float(r["laba_kotor"]), reverse=True)[:n]
    m = meta()
    items = "; ".join(f"{i}. {r['nama_menu']} ({rp(float(r['laba_kotor']))}, margin {float(r['margin_persen']):.1f}%, "
                      f"{r['porsi']} porsi)" for i, r in enumerate(rows, 1))
    return (f"Berdasarkan total laba kotor penjualan {tgl(m['data_start'])} sampai {tgl(m['data_end'])} "
            f"(analisis Data Science, data dummy), kontributor terbesar: {items}.")


def answer(question: str, context: dict) -> dict | None:
    """Pertanyaan yang dijawab dari hasil DS (khusus Pemilik). None bila bukan pertanyaan DS."""
    if wants_forecast(question):
        now = context.get("now")
        as_of = None
        if now:
            try:
                as_of = datetime.fromisoformat(str(now).replace("Z", "+00:00")).astimezone(ZoneInfo("Asia/Jakarta")).date()
            except ValueError:
                as_of = None
        return {"intent": "tanya_stok", "reply": forecast_facts(question, context.get("stock"), as_of), "sources": [SOURCE_PRED]}
    if wants_usage(question):
        return {"intent": "tanya_penjualan", "reply": usage_facts(question), "sources": [SOURCE_USE]}
    return None
