import { useMemo, useState } from 'react'
import { Bot, Eraser, Send, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useData } from '../hooks/DataContext'
import { aggregateSales, money, today } from '../utils/format'
import { materialForecast, menuPerformance, sourceDataAsOfDate, sourceForecastPeriod } from '../data/sourceData'
import { askAssistant } from '../services/ai'

const suggestions = [
  'Menu apa yang paling laris?',
  'Bagaimana penjualan bulan ini?',
  'Bahan baku apa yang stoknya menipis?',
  'Apa rekomendasi pembelian bahan baku?',
  'Menu apa yang cocok dipromosikan?',
]

function analyze(question, { transactions, menus, ingredients, recipes }) {
  const prompt = question.toLowerCase()
  const sales = aggregateSales(transactions)
  const month = today().slice(0, 7)
  const monthRows = transactions.filter((tx) => tx.date.startsWith(month))
  const monthlySales = monthRows.reduce((sum, tx) => sum + tx.total, 0)
  const low = ingredients.filter((item) => item.stock !== null && item.minimum !== null && item.stock <= item.minimum)
  const unset = ingredients.filter((item) => item.stock === null || item.minimum === null)
  const needRows = materialForecast.map((forecast) => ({
    item: ingredients.find((row) => row.id === forecast.ingredientId),
    quantity: forecast.predictedWithBuffer,
    purchaseUnitsNeeded: forecast.purchaseUnitsNeeded,
    purchaseUnit: forecast.purchaseUnit,
  }))
    .filter(({ item }) => item).sort((a, b) => b.quantity - a.quantity)

  if (/(laris|terjual|favorit|populer)/.test(prompt)) {
    if (!sales.length) return 'Belum ada data transaksi untuk menentukan menu terlaris. Setelah penjualan dicatat, peringkat menu akan dihitung dari jumlah porsi.'
    return `Berdasarkan ${transactions.length} transaksi yang tercatat, menu terlaris adalah ${sales.slice(0, 3).map((item, index) => `${index + 1}) ${item.name} (${item.quantity} porsi; ${money(item.sales)})`).join('; ')}. Peringkat dihitung dari jumlah porsi pada transaksi lokal.`
  }
  if (/(bulan|penjualan|omzet|pendapatan)/.test(prompt)) {
    if (!monthRows.length) return `Belum ada transaksi pada bulan ini (${month}). Data historis tersedia sebanyak ${transactions.length} transaksi; filter periode di Laporan Keuangan untuk melihat tren sebelumnya.`
    return `Pada ${month}, tercatat ${monthRows.length} transaksi dengan total penjualan ${money(monthlySales)}. Rata-rata nilai transaksi ${money(monthlySales / monthRows.length)}. Nilai ini hanya mencakup transaksi di bulan berjalan pada data aplikasi.`
  }
  if (/(hpp|laba|margin|keuntungan)/.test(prompt)) {
    const hpp = transactions.reduce((sum, transaction) => sum + Number(transaction.hpp || 0), 0)
    const grossProfit = transactions.reduce((sum, transaction) => sum + Number(transaction.grossProfit || 0), 0)
    const sales = transactions.reduce((sum, transaction) => sum + Number(transaction.total || 0), 0)
    const bestMargin = menuPerformance.slice().sort((a, b) => b.margin - a.margin)[0]
    return `Dari data historis, omzet ${money(sales)}, HPP tercatat ${money(hpp)}, dan laba kotor tercatat ${money(grossProfit)} (margin keseluruhan ${(sales ? grossProfit / sales * 100 : 0).toLocaleString('id-ID', { maximumFractionDigits: 2 })}%). Margin tertinggi pada data performa menu adalah ${bestMargin.menuName} (${bestMargin.margin.toLocaleString('id-ID', { maximumFractionDigits: 2 })}%).`
  }
  if (/(menipis|stok|minimum|habis)/.test(prompt) && !/(rekomendasi|pembelian|beli|pesan)/.test(prompt)) {
    if (!low.length && !unset.length) return `Tidak ada bahan baku di bawah batas minimum dari ${ingredients.length} bahan yang telah diatur.`
    const lowText = low.length ? `Stok di batas minimum atau lebih rendah: ${low.map((item) => `${item.name} (${item.stock} ${item.recipeUnit}, minimum ${item.minimum})`).join('; ')}.` : 'Belum ada stok yang berada di bawah minimum.'
    const unsetText = unset.length ? ` Saldo/minimum belum diatur untuk ${unset.length} bahan, sehingga statusnya belum dapat dinilai.` : ''
    return `${lowText}${unsetText}`
  }
  if (/(rekomendasi|pembelian|beli|pesan)/.test(prompt)) {
    if (sourceForecastPeriod?.end && sourceForecastPeriod.end < today()) {
      return `Hasil Data Science yang tersedia hanya memproyeksikan ${sourceForecastPeriod.start} sampai ${sourceForecastPeriod.end}, berdasarkan data sampai ${sourceDataAsOfDate}. Periode itu sudah berakhir, jadi saya tidak dapat memakainya sebagai rekomendasi pembelian sekarang. Perbarui dataset dan jalankan ulang notebook Data Science.`
    }
    if (!needRows.length) return 'Belum ada data transaksi dan resep yang cukup untuk menghitung kebutuhan bahan. Masukkan resep dan transaksi terlebih dahulu.'
    const recommendations = needRows.slice(0, 5).map(({ item, quantity, purchaseUnitsNeeded, purchaseUnit }) => {
      if (item.stock === null) return `${item.name}: prediksi dengan cadangan ${quantity} ${item.recipeUnit}; perkiraan pembelian ${purchaseUnitsNeeded} ${purchaseUnit}; saldo belum diatur.`
      const gap = Math.max(0, quantity - item.stock)
      return `${item.name}: prediksi dengan cadangan ${quantity} ${item.recipeUnit}, stok ${item.stock} ${item.recipeUnit}${gap ? `; kekurangan ${gap} ${item.recipeUnit}` : '; stok tercatat mencukupi prediksi'}; estimasi pembelian ${purchaseUnitsNeeded} ${purchaseUnit}`
    })
    return `Rekomendasi berdasarkan file prediksi kebutuhan 30 hari: ${recommendations.join('; ')}. ${unset.length ? `${unset.length} bahan masih belum disetel; lakukan stok opname sebelum pembelian.` : 'Tinjau stok fisik sebelum memesan.'}`
  }
  if (/(promosi|dipromosikan|promo)/.test(prompt)) {
    if (sales.length < 2) return 'Data transaksi belum cukup untuk membandingkan performa menu. Tambahkan transaksi agar rekomendasi promosi berbasis penjualan dapat dibuat.'
    const soldIds = new Set(sales.map((item) => item.name))
    const least = sales.slice().sort((a, b) => a.quantity - b.quantity).slice(0, 3)
    const untracked = menus.filter((item) => item.active && !soldIds.has(item.name)).slice(0, 3)
    return `Menu dengan penjualan terendah pada catatan saat ini: ${least.map((item) => `${item.name} (${item.quantity} porsi)`).join(', ')}.${untracked.length ? ` Menu aktif tanpa penjualan tercatat: ${untracked.map((item) => item.name).join(', ')}.` : ''} Pertimbangkan menampilkan menu-menu tersebut sebagai rekomendasi atau bundel dan ukur hasil penjualan berikutnya; data ini tidak membuktikan penyebab rendahnya penjualan.`
  }
  return `Saya menganalisis data lokal Koffie Kawan. Saat ini ada ${menus.length} menu, ${ingredients.length} bahan baku, ${recipes.length} baris resep, dan ${transactions.length} transaksi dengan total penjualan ${money(transactions.reduce((sum, tx) => sum + tx.total, 0))}. Tanyakan tentang menu terlaris, tren penjualan, status stok, pembelian, atau promosi agar saya dapat menghitung jawaban yang lebih spesifik.`
}

export default function Assistant() {
  return <OwnerAssistant />
}

function CashierAssistant() {
  return <section className="assistant-panel">
    <div className="assistant-chat-tools"><span>Asisten pemesanan · AI API belum tersedia</span></div>
    <div className="chat-stream"><div className="assistant-welcome">
      <div className="assistant-avatar"><Bot size={23} /></div>
      <h2>Pemesanan lewat chat belum tersedia</h2>
      <p>Project ini belum memiliki endpoint AI untuk memahami pesanan dalam bahasa sehari-hari. Gunakan POS agar pesanan tetap tervalidasi dan tersimpan dengan benar.</p>
      <Link className="button button-primary" to="/orders">Buka POS</Link>
    </div></div>
  </section>
}

function OwnerAssistant() {
  const { aiHistory, update, transactions, menus, ingredients, recipes, apiEnabled } = useData()
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const history = aiHistory || []
  const inputs = useMemo(() => ({ transactions, menus, ingredients, recipes }), [transactions, menus, ingredients, recipes])
  const send = async (value = text) => {
    const question = value.trim()
    if (!question || loading) return
    const userMessage = { id: `chat-${Date.now()}`, role: 'user', text: question, time: new Date().toISOString() }
    update('aiHistory', (rows) => [...rows, userMessage])
    setText('')
    setLoading(true)
    try {
      const answerText = apiEnabled ? (await askAssistant(question)).text : analyze(question, inputs)
      update('aiHistory', (rows) => [...rows, { id: `chat-${Date.now()}-answer`, role: 'assistant', text: answerText, time: new Date().toISOString() }])
    } catch (error) {
      update('aiHistory', (rows) => [...rows, { id: `chat-${Date.now()}-error`, role: 'assistant', text: error.message, time: new Date().toISOString() }])
    } finally {
      setLoading(false)
    }
  }
  const clear = () => {
    if (history.length && window.confirm('Hapus seluruh riwayat analisis lokal?')) update('aiHistory', [])
  }
  return <section className="assistant-panel">
      <div className="assistant-chat-tools"><span>{apiEnabled ? 'Analisis AI melalui backend · data operasional dari server' : 'Mode demo · analisis atas dataset dummy lokal'} </span>{history.length > 0 && <button onClick={clear} aria-label="Hapus riwayat analisis"><Eraser size={14} /></button>}</div>
      <div className="chat-stream">{!history.length && <div className="assistant-welcome"><div className="assistant-avatar"><Bot size={23} /></div><h2>Ada yang ingin dianalisis?</h2><p>{apiEnabled ? 'Pertanyaan dikirim melalui backend. Konteks bisnis seharusnya diambil server dari database.' : 'Mode demo memakai dataset dummy Data Science, bukan transaksi operasional.'}</p><div className="suggestion-list">{suggestions.map((item) => <button key={item} onClick={() => send(item)}>{item}<span>↗</span></button>)}</div></div>}
        {history.map((message) => <div key={message.id} className={`chat-message ${message.role === 'user' ? 'chat-user' : 'chat-assistant'}`}><span className="chat-avatar">{message.role === 'user' ? <UserRound size={17} /> : <Bot size={17} />}</span><div className="chat-bubble"><span className="chat-role">{message.role === 'user' ? 'Anda' : 'Analisis Koffie Kawan'}</span><p>{message.text}</p></div></div>)}
        {loading && <div className="chat-message chat-assistant"><span className="chat-avatar"><Bot size={17} /></span><div className="chat-bubble"><span className="typing-indicator"><i /><i /><i /></span><small>{apiEnabled ? 'Menghubungi AI Assistant...' : 'Menganalisis dataset demo...'}</small></div></div>}
      </div>
      {history.length > 0 && <div className="chat-suggestions-inline">{suggestions.slice(0, 3).map((item) => <button key={item} onClick={() => send(item)}>{item}</button>)}</div>}
      <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); send() }}><textarea value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send() } }} rows="1" placeholder="Tanyakan tentang penjualan, stok, atau menu..." /><button className="button button-primary" disabled={!text.trim() || loading} aria-label="Kirim pertanyaan"><Send size={17} /></button></form>
    </section>
}
