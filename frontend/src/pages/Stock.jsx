import { useMemo, useState } from 'react'
import { ArrowDownToLine, Edit2, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useData } from '../hooks/DataContext'
import { shortDate, today } from '../utils/format'
import { dailyUsage, materialForecast, sourceForecastPeriod, usageSummary } from '../data/sourceData'
import { DataTable, FormField, Modal, SearchBox, StatusBadge } from '../components/UI'
import Recipes from './Recipes'

const blank = { name: '', category: '', unit: '', recipeUnit: '', contents: '', buyPrice: '' }
const tabs = [
  { id: 'stock', label: 'Stok Bahan' },
  { id: 'recipes', label: 'Resep' },
  { id: 'history', label: 'Riwayat Stok' },
  { id: 'forecast', label: 'Prediksi Stok' },
]
const amount = (value) => Number(value).toLocaleString('id-ID', { maximumFractionDigits: 2 })
const usageIngredients = new Map(usageSummary.map((item) => [item.ingredientId, item]))

function movementType(value) {
  const type = String(value || '').toLocaleLowerCase('id-ID')
  if (type.includes('masuk')) return 'Stok Masuk'
  if (type.includes('keluar') || type.includes('pemakaian')) return 'Stok Keluar'
  return 'Penyesuaian'
}

export default function Stock() {
  const { ingredients, createIngredient, updateIngredient, deleteIngredient, update, recipes, movements, apiEnabled, setStockLevel, adjustStock } = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Semua kategori')
  const [historyQuery, setHistoryQuery] = useState('')
  const [historyType, setHistoryType] = useState('Semua aktivitas')
  const [historyFrom, setHistoryFrom] = useState('')
  const [historyTo, setHistoryTo] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [quantity, setQuantity] = useState('')
  const [minimum, setMinimum] = useState('')
  const [reason, setReason] = useState('')
  const [selected, setSelected] = useState(null)
  const requestedTab = searchParams.get('tab')
  const activeTab = tabs.some((tab) => tab.id === requestedTab) ? requestedTab : 'stock'
  const selectTab = (tab) => setSearchParams(tab === 'stock' ? {} : { tab }, { replace: true })
  const categories = [...new Set(ingredients.map((item) => item.category))]
  const rows = useMemo(() => ingredients.filter((item) => (category === 'Semua kategori' || item.category === category)
    && item.name.toLocaleLowerCase('id-ID').includes(query.trim().toLocaleLowerCase('id-ID'))), [ingredients, category, query])
  const historyRows = useMemo(() => {
    if (activeTab !== 'history') return []
    const recordedUsage = dailyUsage.flatMap((day) => Object.entries(day).flatMap(([ingredientId, used]) => {
      if (ingredientId === 'date' || Number(used) <= 0) return []
      const source = usageIngredients.get(ingredientId)
      if (!source) return []
      return [{
        id: `DATA-${day.date}-${ingredientId}`,
        date: day.date,
        ingredientId,
        ingredientName: source.ingredientName,
        type: 'Stok Keluar',
        change: -Number(used),
        before: null,
        after: null,
      }]
    }))
    const recordedMovements = movements.map((item) => {
      const type = movementType(item.type)
      const change = type === 'Stok Masuk' ? Number(item.quantity)
        : type === 'Stok Keluar' ? -Number(item.quantity)
          : item.before == null ? Number(item.quantity)
            : Number(item.after) - Number(item.before)
      return { ...item, type, change }
    })
    const term = historyQuery.trim().toLocaleLowerCase('id-ID')
    return [...recordedUsage, ...recordedMovements]
      .filter((item) => (!historyFrom || item.date >= historyFrom)
        && (!historyTo || item.date <= historyTo)
        && (historyType === 'Semua aktivitas' || item.type === historyType)
        && (!term || `${item.ingredientName} ${item.reason || ''}`.toLocaleLowerCase('id-ID').includes(term)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
  }, [activeTab, movements, historyFrom, historyTo, historyType, historyQuery])
  const latestUsageDate = dailyUsage[dailyUsage.length - 1]?.date
  const forecastExpired = Boolean(sourceForecastPeriod?.end && sourceForecastPeriod.end < today())
  const forecastRows = useMemo(() => materialForecast.flatMap((forecast) => {
    const ingredient = ingredients.find((item) => item.id === forecast.ingredientId)
    if (!ingredient) return []
    const stockIsSet = ingredient.stock !== null && ingredient.stock !== undefined
    const stock = stockIsSet ? Number(ingredient.stock) : null
    const required = Number(forecast.predictedWithBuffer)
    const shortfall = Math.max(0, required - (stock ?? 0))
    const recommendedPurchase = forecastExpired ? null : stockIsSet
      ? Math.ceil(shortfall / forecast.contentsPerUnit)
      : forecast.purchaseUnitsNeeded
    return [{ ...forecast, ingredient, stock, required, recommendedPurchase, stockIsSet }]
  }), [ingredients, forecastExpired])

  const openNew = () => { setModal('new'); setForm(blank); setError('') }
  const openEdit = (item) => { setSelected(item); setForm({ ...item }); setModal('edit'); setError('') }
  const openStock = (item, type) => {
    setSelected(item)
    setQuantity(type === 'adjust' && item.stock !== null ? String(item.stock) : '')
    setReason('')
    setMinimum(item.minimum ?? '')
    setModal(type)
    setError('')
  }
  const submitIngredient = async (event) => {
    event.preventDefault()
    const contents = Number(form.contents)
    const buyPrice = Number(form.buyPrice)
    if (!form.name.trim() || !form.category.trim() || !form.unit.trim() || !form.recipeUnit.trim()
      || form.buyPrice === '' || !Number.isFinite(contents) || contents <= 0
      || !Number.isFinite(buyPrice) || buyPrice < 0) return setError('Lengkapi semua data bahan baku dengan nilai yang valid.')
    const value = { ...form, contents, buyPrice }
    try {
      if (modal === 'new') {
        await createIngredient(value)
        setNotice('Bahan baku berhasil ditambahkan.')
      } else {
        await updateIngredient(selected.id, value)
        update('recipes', (items) => items.map((recipe) => recipe.ingredientId === selected.id
          ? { ...recipe, ingredientName: value.name, unit: value.recipeUnit } : recipe))
        setNotice('Perubahan bahan baku berhasil disimpan.')
      }
      setModal(null)
    } catch (saveError) { setError(saveError.message || 'Data bahan gagal disimpan.') }
  }
  const submitStock = async (event) => {
    event.preventDefault()
    const adjusting = modal === 'adjust'
    const value = Number(quantity)
    if (!Number.isFinite(value) || value < 0 || (!adjusting && value === 0)) {
      return setError(adjusting ? 'Jumlah stok tidak boleh negatif.' : 'Jumlah harus lebih besar dari 0.')
    }
    if (!adjusting && (selected.stock === null || !Number.isFinite(Number(selected.stock)))) {
      return setError('Saldo stok belum diatur. Lakukan penyesuaian stok terlebih dahulu.')
    }
    if (!adjusting && modal === 'out' && Number(selected.stock) < value) return setError('Jumlah stok keluar melebihi stok yang tersedia.')
    if (adjusting && minimum !== '' && (!Number.isFinite(Number(minimum)) || Number(minimum) < 0)) {
      return setError('Batas minimum harus berupa angka nol atau lebih.')
    }
    const note = reason.trim() || (adjusting ? 'Penyesuaian stok fisik' : modal === 'in' ? 'Stok masuk' : 'Stok keluar')
    try {
      if (adjusting) await setStockLevel(selected.id, { stock: value, minimum: minimum === '' ? 0 : Number(minimum), reason: note })
      else await adjustStock(selected.id, modal === 'in' ? 'in' : 'out', value, note)
      setNotice(adjusting ? 'Stok berhasil disesuaikan.' : modal === 'in' ? 'Stok masuk berhasil dicatat.' : 'Stok keluar berhasil dicatat.')
      setModal(null)
    } catch (saveError) { setError(saveError.message || 'Perubahan stok gagal disimpan.') }
  }
  const remove = (item) => {
    if (recipes.some((recipe) => recipe.ingredientId === item.id)) {
      return window.alert('Bahan baku ini masih digunakan dalam resep. Ubah resep terkait sebelum menghapus bahan.')
    }
    if (!window.confirm(`Hapus bahan baku ${item.name}?`)) return
    deleteIngredient(item.id)
    setNotice(`${item.name} berhasil dihapus.`)
  }
  const status = (item) => {
    if (item.stock === null) return '-'
    if (Number(item.stock) === 0) return <StatusBadge tone="warning">Stok Habis</StatusBadge>
    if (item.minimum === null) return '-'
    if (Number(item.stock) <= Number(item.minimum)) return <StatusBadge tone="warning">Stok Menipis</StatusBadge>
    return <StatusBadge tone="success">Tersedia</StatusBadge>
  }
  const columns = [
    { key: 'name', label: 'Nama bahan', render: (row) => <span className="ingredient-name-cell"><strong>{row.name}</strong><small>Kode: {row.id}</small></span> },
    { key: 'category', label: 'Kategori' },
    { key: 'recipeUnit', label: 'Satuan' },
    { key: 'stock', label: 'Jumlah stok', render: (row) => row.stock === null ? '-' : `${amount(row.stock)} ${row.recipeUnit}` },
    { key: 'minimum', label: 'Batas minimum', render: (row) => row.minimum === null ? '-' : `${amount(row.minimum)} ${row.recipeUnit}` },
    { key: 'status', label: 'Status stok', render: status },
    { key: 'actions', label: 'Aksi', render: (row) => <div className="row-actions stock-actions stock-actions-labeled">
      {!apiEnabled && <button type="button" className="stock-action-button" title="Edit bahan" aria-label={`Edit bahan ${row.name}`} onClick={() => openEdit(row)}><Edit2 size={16} /></button>}
      <button type="button" className="stock-action-button" title="Tambah stok" aria-label={`Tambah stok ${row.name}`} onClick={() => openStock(row, 'in')}><ArrowDownToLine size={16} /></button>
      <button type="button" className="stock-action-button" title="Penyesuaian stok" aria-label={`Penyesuaian stok ${row.name}`} onClick={() => openStock(row, 'adjust')}><SlidersHorizontal size={16} /></button>
      {!apiEnabled && <button type="button" className="stock-action-button danger-icon" title="Hapus bahan" aria-label={`Hapus bahan ${row.name}`} onClick={() => remove(row)}><Trash2 size={16} /></button>}
    </div> },
  ]
  const historyColumns = [
    { key: 'date', label: 'Tanggal', render: (row) => shortDate(row.date) },
    { key: 'ingredientName', label: 'Nama bahan', render: (row) => <span className="ingredient-name-cell"><strong>{row.ingredientName}</strong><small>Kode: {row.ingredientId}</small></span> },
    { key: 'type', label: 'Jenis aktivitas', render: (row) => <StatusBadge tone={row.type === 'Stok Masuk' ? 'success' : row.type === 'Stok Keluar' ? 'warning' : 'neutral'}>{row.type}</StatusBadge> },
    { key: 'change', label: 'Jumlah perubahan', render: (row) => `${row.change > 0 ? '+' : ''}${amount(row.change)} ${usageIngredients.get(row.ingredientId)?.recipeUnit || ingredients.find((item) => item.id === row.ingredientId)?.recipeUnit || ''}` },
    { key: 'before', label: 'Stok sebelum', render: (row) => row.before == null ? '-' : `${amount(row.before)} ${ingredients.find((item) => item.id === row.ingredientId)?.recipeUnit || ''}` },
    { key: 'after', label: 'Stok sesudah', render: (row) => row.after == null ? '-' : `${amount(row.after)} ${ingredients.find((item) => item.id === row.ingredientId)?.recipeUnit || ''}` },
    { key: 'reason', label: 'Keterangan', render: () => '-' },
  ]
  const forecastColumns = [
    { key: 'name', label: 'Nama bahan', render: (row) => <span className="ingredient-name-cell"><strong>{row.ingredient.name}</strong><small>Kode: {row.ingredientId}</small></span> },
    { key: 'stock', label: 'Stok saat ini', render: (row) => row.stockIsSet ? `${amount(row.stock)} ${row.recipeUnit}` : '-' },
    { key: 'required', label: 'Perkiraan kebutuhan 30 hari', render: (row) => `${amount(row.required)} ${row.recipeUnit}` },
    { key: 'recommendedPurchase', label: forecastExpired ? 'Hasil prediksi (arsip)' : 'Rekomendasi pembelian', render: (row) => `${forecastExpired ? row.purchaseUnitsNeeded : row.recommendedPurchase ?? row.purchaseUnitsNeeded} ${row.purchaseUnit}` },
    { key: 'status', label: 'Status', render: (row) => forecastExpired
      ? <StatusBadge tone="neutral">Periode lewat</StatusBadge>
      : !row.stockIsSet
        ? '-'
      : row.recommendedPurchase > 0
        ? <StatusBadge tone="warning">Perlu dibeli</StatusBadge>
        : <StatusBadge tone="success">Stok cukup</StatusBadge> },
  ]

  return <>
    {notice && <div className="success-notice" role="status">{notice}<button onClick={() => setNotice('')}>Tutup</button></div>}
    <nav className="stock-tabs" aria-label="Bagian manajemen stok">{tabs.map((tab) => <button key={tab.id} type="button" className={`stock-tab ${activeTab === tab.id ? 'active' : ''}`} aria-pressed={activeTab === tab.id} onClick={() => selectTab(tab.id)}>{tab.label}</button>)}</nav>
    {activeTab === 'stock' && <section className="panel data-panel">
      <div className="table-toolbar table-toolbar-action"><SearchBox value={query} onChange={setQuery} placeholder="Cari nama bahan..." /><select className="select-control" aria-label="Filter kategori bahan" value={category} onChange={(event) => setCategory(event.target.value)}><option>Semua kategori</option>{categories.map((item) => <option key={item}>{item}</option>)}</select><span className="result-count">{rows.length} bahan</span>{!apiEnabled && <div className="toolbar-action"><button className="button button-primary" onClick={openNew}><Plus size={17} /> Tambah Bahan</button></div>}</div>
      <DataTable columns={columns} rows={rows} emptyText="Bahan baku tidak ditemukan." />
    </section>}
    {activeTab === 'recipes' && <Recipes />}
    {activeTab === 'history' && <section className="panel data-panel">
      <div className="panel-heading stock-history-heading"><div><h2>Riwayat stok dan pemakaian</h2><p>Riwayat perubahan stok dan pemakaian bahan baku.</p></div><span className="result-count">{historyRows.length} catatan</span></div>
      <div className="table-toolbar stock-history-toolbar">
        <FormField label="Dari tanggal"><input type="date" value={historyFrom} max={historyTo || undefined} onChange={(event) => setHistoryFrom(event.target.value)} /></FormField>
        <FormField label="Sampai tanggal"><input type="date" value={historyTo} min={historyFrom || undefined} onChange={(event) => setHistoryTo(event.target.value)} /></FormField>
        <FormField label="Jenis aktivitas"><select value={historyType} onChange={(event) => setHistoryType(event.target.value)}><option>Semua aktivitas</option><option>Stok Masuk</option><option>Stok Keluar</option><option>Penyesuaian</option></select></FormField>
        <div className="form-field"><span>Cari bahan</span><SearchBox ariaLabel="Cari bahan" value={historyQuery} onChange={setHistoryQuery} placeholder="Nama bahan..." /></div>
        <button className="button button-outline" onClick={() => { setHistoryFrom(''); setHistoryTo(''); setHistoryType('Semua aktivitas'); setHistoryQuery('') }}>Reset filter</button>
      </div>
      <DataTable columns={historyColumns} rows={historyRows} emptyText="Tidak ada riwayat stok untuk filter ini." />
    </section>}
    {activeTab === 'forecast' && <section className="panel data-panel">
      <div className="panel-heading stock-forecast-heading"><div><h2>Prediksi Kebutuhan Bahan</h2><p>Periode {sourceForecastPeriod ? `${shortDate(sourceForecastPeriod.start)}–${shortDate(sourceForecastPeriod.end)}` : '30 hari'}</p></div></div>
      <p className="stock-forecast-explanation">Prediksi ini membantu memperkirakan kebutuhan bahan baku agar persediaan dapat disiapkan lebih awal.</p>
      <div className="stock-forecast-note" role="status">{forecastExpired ? 'Periode prediksi ini sudah lewat. Angka hanya ditampilkan sebagai arsip dan tidak dapat digunakan sebagai rekomendasi pembelian saat ini.' : 'Prediksi ini berasal dari dataset Data Science dan bukan pembaruan real-time.'}{latestUsageDate ? ` Data historis terakhir: ${shortDate(latestUsageDate)}.` : ''}</div>
      <DataTable columns={forecastColumns} rows={forecastRows} emptyText="Hasil prediksi belum tersedia dari sumber data." />
      <p className="stock-forecast-footnote">{forecastExpired ? 'Jalankan kembali notebook Data Science dengan data terbaru sebelum memakai prediksi untuk keputusan stok.' : 'Rekomendasi pembelian menyesuaikan stok saat ini jika saldo sudah diatur.'}</p>
    </section>}
    {(modal === 'new' || modal === 'edit') && <Modal title={modal === 'new' ? 'Tambah bahan baku' : `Edit bahan baku · ${selected.name} (${selected.id})`} onClose={() => setModal(null)}><form className="modal-form" onSubmit={submitIngredient}>
      <FormField label="Nama bahan" required><input autoFocus required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></FormField>
      <FormField label="Kategori" required><input required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></FormField>
      <div className="form-row"><FormField label="Satuan pembelian" required><input required value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} placeholder="Kg, Botol..." /></FormField><FormField label="Satuan stok/resep" required><input required value={form.recipeUnit} onChange={(event) => setForm({ ...form, recipeUnit: event.target.value })} placeholder="gr, ml..." /></FormField></div>
      <div className="form-row"><FormField label="Isi per satuan pembelian" required><input required type="number" min="0.01" step="any" value={form.contents} onChange={(event) => setForm({ ...form, contents: event.target.value })} /></FormField><FormField label="Harga beli (Rp)" required><input required type="number" min="0" value={form.buyPrice} onChange={(event) => setForm({ ...form, buyPrice: event.target.value })} /></FormField></div>
      {error && <div className="form-error" role="alert">{error}</div>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setModal(null)}>Batal</button><button className="button button-primary">Simpan bahan</button></div>
    </form></Modal>}
    {['adjust', 'in', 'out'].includes(modal) && selected && <Modal title={modal === 'adjust' ? `Penyesuaian stok · ${selected.name}` : modal === 'in' ? `Tambah stok · ${selected.name}` : `Stok keluar · ${selected.name}`} onClose={() => setModal(null)}><form className="modal-form" onSubmit={submitStock}>
      <div className="current-stock"><span>Kode bahan: <strong>{selected.id}</strong></span><span>Stok saat ini: <strong>{selected.stock === null ? '-' : `${amount(selected.stock)} ${selected.recipeUnit}`}</strong></span></div>
      <FormField label={modal === 'adjust' ? `Jumlah stok setelah penyesuaian (${selected.recipeUnit})` : `Jumlah (${selected.recipeUnit})`} required><input autoFocus type="number" min={modal === 'adjust' ? 0 : 0.01} step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></FormField>
      {modal === 'adjust' && <FormField label={`Batas minimum (${selected.recipeUnit})`}><input type="number" min="0" step="any" value={minimum} onChange={(event) => setMinimum(event.target.value)} placeholder="Belum diatur" /></FormField>}
      <FormField label="Keterangan"><input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={modal === 'in' ? 'Contoh: pembelian dari pemasok' : modal === 'out' ? 'Contoh: bahan rusak' : 'Contoh: hasil stok opname'} /></FormField>
      {error && <div className="form-error" role="alert">{error}</div>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setModal(null)}>Batal</button><button className="button button-primary">{modal === 'adjust' ? 'Simpan penyesuaian' : modal === 'in' ? 'Simpan stok masuk' : 'Simpan stok keluar'}</button></div>
    </form></Modal>}
  </>
}
