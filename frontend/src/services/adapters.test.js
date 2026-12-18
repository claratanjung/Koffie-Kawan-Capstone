import test from 'node:test'
import assert from 'node:assert/strict'
import { fromBootstrap } from './adapters.js'

const ingredient = {
  id: 'b1', kode: 'BHN-001', nama: 'Kopi', kategori: 'Kopi', satuan: 'Kg',
  satuanResep: 'gr', isiPerSatuan: 1000, hargaBeli: 150000,
  stok: 0, min: 0, prediksi: 0, expired: '',
}
const menu = { id: 'm1', nama: 'Kopi Susu', grup: 'Minuman', kategori: 'Kopi', harga: 21000, aktif: true }
const order = {
  id: 'o1', code: 'TRX-001', createdAt: '2025-01-01T00:00:00Z', paidAt: '2025-01-01T00:00:00Z',
  source: 'Kasir', customer: '', items: [{ menuId: 'm1', name: 'Kopi Susu', price: 21000, qty: 1 }],
  total: 21000, paid: true, paymentMethod: 'Tunai', cashier: 'Kasir',
}

test('saldo seed 0 dianggap belum terverifikasi, sedangkan koreksi stok 0 tercatat sebagai saldo aktual', () => {
  const unverified = fromBootstrap({ menu: [menu], bahan: [ingredient], orders: [], stockLogs: [], recipes: [] })
  assert.equal(unverified.ingredients[0].stock, null)

  const verified = fromBootstrap({
    menu: [menu], bahan: [ingredient], orders: [], recipes: [],
    stockLogs: [{ id: 'l1', at: '2026-12-17T01:00:00Z', bahanId: 'b1', type: 'koreksi', qty: 0, note: 'stok opname' }],
  })
  assert.equal(verified.ingredients[0].stock, 0)
})

test('satuan stok Backend pembelian dikonversi ke satuan resep dan HPP', () => {
  const state = fromBootstrap({
    menu: [menu], bahan: [{ ...ingredient, stok: 2, min: 1 }],
    recipes: [{ id: 'r1', menuId: 'm1', menuName: 'Kopi Susu', ingredientId: 'b1', ingredientName: 'Kopi', quantity: 18, unit: 'gr' }],
    orders: [order], stockLogs: [],
  })
  assert.equal(state.ingredients[0].stock, 2000)
  assert.equal(state.ingredients[0].minimum, 1000)
  assert.equal(state.transactions[0].items[0].hpp, 2700)
  assert.equal(state.transactions[0].items[0].grossProfit, 18300)
})

test('tanggal transaksi disesuaikan ke kalender Jakarta', () => {
  const state = fromBootstrap({ menu: [menu], bahan: [], orders: [order], stockLogs: [], recipes: [] })
  assert.equal(state.transactions[0].date, '2025-01-01')
})
