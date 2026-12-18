"""Keselarasan chatbot dengan hasil notebook Data Science (data/ds/*.csv). Tanpa LLM."""
from __future__ import annotations

import csv
from pathlib import Path

import pytest

from app.config import get_settings
from app.schemas import ChatPayload

DS = Path(__file__).resolve().parents[1] / "data" / "ds"
CTX = {"now": "2026-10-30T10:00:00+07:00",
       "stock": [{"nama": "Susu UHT", "stok": 4, "min": 5, "satuan": "Kotak"}]}


@pytest.fixture(autouse=True)
def nollm(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def ask(q, role="pemilik"):
    from app.chat import handle_chat
    return handle_chat(ChatPayload(message=q, context={**CTX, "role": role}))


def _rows(name):
    with open(DS / name, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _rp(n):
    return f"Rp{round(float(n)):,}".replace(",", ".")


def test_omzet_seluruh_periode_sama_dengan_ds():
    for q in ("omzet tahun ini", "total omzet keseluruhan", "menu terlaris sepanjang waktu"):
        r = ask(q)["reply"]
        assert "Rp34.999.000" in r and "1000 transaksi" in r
        assert "Chococinno (128" in r


def test_omzet_bulan_ini_tetap_oktober():
    assert "Rp3.484.000" in ask("omzet bulan ini")["reply"]


def test_laba_kotor_sama_dengan_performa_menu():
    perf = _rows("performa_menu.csv")
    total_hpp = sum(float(r["hpp"]) for r in perf)
    assert sum(float(r["laba_kotor"]) for r in perf) == pytest.approx(34_999_000 - total_hpp)
    r = ask("laba kotor keseluruhan")["reply"]
    assert _rp(total_hpp) in r
    assert "Rp25.061.948" in r


def test_pemakaian_bahan_total_biaya():
    r = ask("bahan yang paling banyak dipakai")["reply"]
    assert "Biji Kopi" in r and "Rp9.937.052" in r


def test_prediksi_kebutuhan_stok_dari_model_ds():
    res = ask("prediksi kebutuhan stok bulan depan")
    assert res["intent"] == "tanya_stok"
    assert "Regresi Linear" in res["reply"] and "dummy" in res["reply"].lower()


def test_prediksi_penjualan_tetap_ditolak():
    assert ask("prediksi omzet bulan depan")["intent"] == "di_luar_kemampuan"


@pytest.mark.parametrize("q", ["prediksi kebutuhan stok 30 hari", "laba kotor bulan ini", "bahan yang paling banyak dipakai"])
def test_kasir_tidak_boleh(q):
    assert "hanya bisa dilihat oleh Pemilik" in ask(q, role="kasir")["reply"]
