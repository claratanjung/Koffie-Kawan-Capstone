import { useMemo } from 'react'
import { ArrowUpRight, Bean, CreditCard, ShoppingBag, Wallet } from 'lucide-react'
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { useData } from '../hooks/DataContext'
import { materialForecast, sourceForecastPeriod } from '../data/sourceData'
import { aggregateSales, money, shortDate, today } from '../utils/format'
import { StatusBadge } from '../components/UI'

const colors = ['#684a35', '#a88a6a', '#d2bd9f']
const sum = (rows) => rows.reduce((value, row) => value + Number(row.total), 0)
const isToday = (row) => row.date === today()

export default function Dashboard() {
  const { user, transactions, ingredients, apiEnabled } = useData()
  const includesSeedDataset = transactions.some((tx) => tx.source === 'Excel')
  const owner = user.role === 'owner'
  const operationalTransactions = transactions.filter((tx) => tx.source !== 'Excel')
  const todayTransactions = operationalTransactions.filter(isToday)
  const visibleTransactions = owner ? operationalTransactions : todayTransactions
  const total = sum(visibleTransactions)
  const todayItemCount = todayTransactions.reduce((value, row) => value + row.items.reduce((n, item) => n + item.quantity, 0), 0)
  const best = aggregateSales(visibleTransactions).slice(0, 5)
  const low = ingredients.filter((item) => item.stock !== null && item.minimum !== null && item.stock <= item.minimum)
  const unset = ingredients.filter((item) => item.stock === null || item.minimum === null)
  const recent = [...visibleTransactions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 5)
  const predicted = materialForecast.slice(0, 5)
  const chartData = useMemo(() => {
    const days = new Map()
    operationalTransactions.forEach((tx) => days.set(tx.date, (days.get(tx.date) || 0) + tx.total))
    return [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-14).map(([date, sales]) => ({ date: date.slice(5), sales }))
  }, [operationalTransactions])
  const payments = ['Tunai', 'QRIS', 'Transfer'].map((method) => ({
    name: method, value: visibleTransactions.filter((tx) => tx.paymentMethod === method).reduce((n, tx) => n + tx.total, 0),
  })).filter((row) => row.value > 0)

  return <div className="dashboard-page">
    {(!apiEnabled || includesSeedDataset) && <div className="notice" role="status">{apiEnabled ? 'Sebagian transaksi berasal dari data contoh Excel yang di-seed ke backend; pisahkan dari transaksi POS saat membaca ringkasan.' : 'Mode demo: angka transaksi berasal dari dataset dummy Data Science dan bukan catatan penjualan operasional.'}</div>}
    {!owner && <div className="dashboard-actions"><Link className="button button-primary" to="/orders"><ShoppingBag size={17} /> Buat pesanan</Link></div>}
    <div className="stat-grid">
      <article className="stat-card"><div className="stat-card-label"><span className="stat-icon brown"><Wallet size={18} /></span><span className="stat-label">Penjualan hari ini</span></div><strong>{money(sum(todayTransactions))}</strong></article>
      <article className="stat-card"><div className="stat-card-label"><span className="stat-icon green"><ShoppingBag size={18} /></span><span className="stat-label">Pesanan hari ini</span></div><strong>{todayTransactions.length}</strong></article>
      <article className="stat-card"><div className="stat-card-label"><span className="stat-icon beige"><CreditCard size={18} /></span><span className="stat-label">Item terjual hari ini</span></div><strong>{todayItemCount}</strong></article>
      <article className="stat-card"><div className="stat-card-label"><span className="stat-icon pale"><Bean size={18} /></span><span className="stat-label">{owner ? 'Stok menipis' : 'Metode pembayaran'}</span></div><strong>{owner ? low.length : payments.length}</strong></article>
    </div>
    {owner && <><div className="dashboard-grid">
      <section className="panel chart-panel"><div className="panel-heading"><div><h2>Tren penjualan</h2></div></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}><CartesianGrid stroke="#eee9e2" vertical={false} /><XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 14, fill: '#8f8982' }} /><YAxis tickFormatter={(value) => `${Math.round(value / 1000)}k`} tickLine={false} axisLine={false} tick={{ fontSize: 14, fill: '#8f8982' }} /><Tooltip formatter={(value) => money(value)} /><Line dataKey="sales" name="Penjualan" stroke="#684a35" strokeWidth={2.5} dot={{ r: 3, fill: '#684a35' }} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer></div></section>
      <section className="panel payment-panel"><div className="panel-heading"><div><h2>Pembayaran</h2></div></div><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={payments} dataKey="value" nameKey="name" innerRadius={48} outerRadius={68} paddingAngle={4}>{payments.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => money(value)} /></PieChart></ResponsiveContainer><div className="donut-center"><small>Total</small><strong>{money(total)}</strong></div></div><div className="legend-list">{payments.map((entry, index) => <div key={entry.name}><span><i style={{ background: colors[index % colors.length] }} />{entry.name}</span><strong>{money(entry.value)}</strong></div>)}</div></section>
    </div>
    <div className="dashboard-grid lower-grid">
      <section className="panel"><div className="panel-heading"><div><h2>Menu terlaris</h2></div><Link to="/reports" className="text-link">Laporan →</Link></div>{best.length ? <div className="rank-list">{best.map((item, index) => <div className="rank-row" key={item.name}><span className="rank-number">{String(index + 1).padStart(2, '0')}</span><div className="rank-info"><strong>{item.name}</strong><span>{item.quantity} porsi terjual</span></div><strong>{money(item.sales)}</strong></div>)}</div> : <div className="empty-state">Belum ada transaksi.</div>}</section>
      <section className="panel"><div className="panel-heading"><div><h2>Status stok</h2></div><Link to="/stock" className="text-link">Kelola →</Link></div><div className="stock-summary"><div className="stock-summary-card"><span>Belum diatur</span><strong>{unset.length}</strong><span className="muted">bahan baku</span></div><div className="stock-summary-card warning"><span>Stok menipis</span><strong>{low.length}</strong><span className="muted">di bawah minimum</span></div></div>{unset.length > 0 && <p className="notice"><Bean size={15} /> Input saldo awal bahan baku untuk mengaktifkan prediksi stok.</p>}{low.slice(0, 3).map((item) => <div className="compact-row" key={item.id}><span>{item.name}</span><StatusBadge tone="warning">{item.stock} {item.recipeUnit}</StatusBadge></div>)}</section>
    </div>
    <div className="dashboard-grid lower-grid">
      {!apiEnabled && <section className="panel"><div className="panel-heading"><div><h2>Prediksi Data Science (arsip)</h2><p>Periode {sourceForecastPeriod?.start}–{sourceForecastPeriod?.end}</p></div></div><div className="stock-forecast-note" role="status">Periode prediksi sudah lewat. Angka hanya untuk melihat hasil dataset, bukan rekomendasi pembelian saat ini.</div>{predicted.map((row) => { const item = ingredients.find((ingredient) => ingredient.id === row.ingredientId); return item && <div className="compact-row prediction-row" key={item.id}><span>{item.name}<small>Aktual {row.actual30Days.toLocaleString('id-ID')} {row.recipeUnit} · prediksi historis {row.predicted30Days.toLocaleString('id-ID')} {row.recipeUnit}</small></span><strong>{row.purchaseUnitsNeeded} {row.purchaseUnit}</strong></div> })}</section>}
      <section className="panel"><div className="panel-heading"><div><h2>Transaksi terbaru</h2></div><Link to="/reports" className="text-link">Semua →</Link></div>{recent.map((tx) => <div className="compact-row" key={tx.id}><div><strong>{tx.id}</strong><small>{shortDate(tx.date)} · {tx.paymentMethod}</small></div><strong>{money(tx.total)}</strong></div>)}</section>
    </div></>}
    {!owner && <><div className="dashboard-grid cashier-grid"><section className="panel"><div className="panel-heading"><div><h2>Ringkasan transaksi hari ini</h2></div></div>{recent.length ? recent.map((tx) => <div className="compact-row" key={tx.id}><div><strong>{tx.id}</strong><small>{tx.items.map((item) => `${item.menuName} × ${item.quantity}`).join(', ')}</small></div><strong>{money(tx.total)}</strong></div>) : <div className="empty-state">Belum ada transaksi hari ini.</div>}</section><section className="panel cashier-action"><span className="stat-icon brown"><ShoppingBag size={20} /></span><h2>Siap melayani pesanan?</h2><Link className="button button-primary" to="/orders">Buat pesanan <ArrowUpRight size={16} /></Link></section></div></>}
  </div>
}
