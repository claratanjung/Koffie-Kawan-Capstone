import { useMemo, useState } from 'react'
import { Image as ImageIcon, Minus, Plus, Printer, Search, ShoppingBag, X } from 'lucide-react'
import { useData } from '../hooks/DataContext'
import { getRecipeNeeds, getStockIssues, money } from '../utils/format'
import { FormField, Modal } from '../components/UI'

export default function Orders() {
  const { menus, ingredients, recipes, checkout: saveCheckout } = useData()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Semua')
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Tunai')
  const [cash, setCash] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(null)
  const [saving, setSaving] = useState(false)
  const categories = ['Semua', ...new Set(menus.filter((item) => item.active).map((item) => item.category))]
  const availableMenus = menus.filter((item) => item.active && (category === 'Semua' || item.category === category)
    && `${item.name} ${item.id}`.toLowerCase().includes(query.toLowerCase()))
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const change = Math.max(0, Number(cash || 0) - total)
  const needs = useMemo(() => getRecipeNeeds(cart.map((item) => ({ menuId: item.menuId, quantity: item.quantity })), recipes), [cart, recipes])
  const stockIssues = getStockIssues(needs, ingredients)
  const changeQuantity = (id, delta) => {
    setCart((items) => items.map((item) => item.menuId === id ? { ...item, quantity: item.quantity + delta } : item).filter((item) => item.quantity > 0))
    if (delta < 0 && cart.length === 1 && cart[0].menuId === id && cart[0].quantity === 1) {
      setCartOpen(false)
      setCustomerName('')
    }
  }
  const addMenu = (menu) => {
    setError('')
    setCart((items) => {
      const existing = items.find((item) => item.menuId === menu.id)
      return existing ? items.map((item) => item.menuId === menu.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...items, { menuId: menu.id, name: menu.name, price: menu.price, quantity: 1 }]
    })
    setCartOpen(true)
  }
  const checkout = async (event) => {
    event.preventDefault()
    setError('')
    if (saving) return
    if (!cart.length) return setError('Tambahkan minimal satu menu ke pesanan.')
    if (!paymentMethod) return setError('Pilih metode pembayaran.')
    const menuWithoutRecipe = cart.find((item) => !recipes.some((recipe) => recipe.menuId === item.menuId))
    if (menuWithoutRecipe) return setError(`Resep ${menuWithoutRecipe.name} belum tersedia. Lengkapi resep sebelum menyelesaikan pesanan.`)
    if (stockIssues.length) {
      const issue = stockIssues[0]
      if (issue.reason === 'unset') return setError(`Stok ${issue.name} belum diatur. Catat saldo stok terlebih dahulu.`)
      if (issue.reason === 'missing') return setError(`Bahan ${issue.name} pada resep tidak ditemukan.`)
      if (issue.reason === 'invalid') return setError(`Saldo stok ${issue.name} tidak valid. Periksa Manajemen Stok.`)
      return setError(`Stok ${issue.name} tidak mencukupi.`)
    }
    if (paymentMethod === 'Tunai' && Number(cash) < total) return setError('Uang diterima harus sama dengan atau lebih besar dari total.')
    setSaving(true)
    try {
      const tx = await saveCheckout({ cart, customerName: customerName.trim(), paymentMethod, cash })
      setSaved(tx)
      setCart([])
      setCartOpen(false)
      setCash('')
      setCustomerName('')
    } catch (checkoutError) {
      setError(checkoutError.message || 'Transaksi gagal disimpan. Coba lagi.')
    } finally {
      setSaving(false)
    }
  }
  const printReceipt = () => window.print()

  return <>
    <div className="pos-layout"><section className="pos-catalog panel"><div className="pos-toolbar"><label className="search-box"><Search size={17} /><input placeholder="Cari menu..." value={query} onChange={(e) => setQuery(e.target.value)} /></label><div className="category-pills">{categories.map((item) => <button key={item} className={category === item ? 'selected' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div></div><div className="menu-grid">{availableMenus.map((menu) => <button className="menu-tile" key={menu.id} onClick={() => addMenu(menu)}>{menu.image ? <img className="menu-tile-image" src={menu.image} alt={menu.name} /> : <span className="menu-tile-image menu-tile-placeholder"><ImageIcon size={24} /></span>}<strong>{menu.name}</strong><span className="menu-tile-price">{money(menu.price)}</span><span className="menu-tile-add"><Plus size={15} /> Tambah</span></button>)}</div>{!availableMenus.length && <div className="empty-state">Menu tidak ditemukan.</div>}</section>
    </div>
    {cart.length > 0 && !cartOpen && <button className="cart-launcher button button-primary" onClick={() => setCartOpen(true)}><ShoppingBag size={17} /><span>Lihat pesanan · {cart.reduce((sum, item) => sum + item.quantity, 0)} item</span><strong>{money(total)}</strong></button>}
    {cartOpen && <Modal title={`Pesanan · ${cart.reduce((sum, item) => sum + item.quantity, 0)} item`} onClose={() => { setCartOpen(false); setError('') }} wide>
      <div className="cart-customer-field"><FormField label="Nama pelanggan / catatan"><input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Opsional" /></FormField></div>
      <div className="cart-items cart-modal-items">{cart.map((item) => <div className="cart-item" key={item.menuId}><div className="cart-item-info"><strong>{item.name}</strong><span>{money(item.price)} / item</span></div><div className="quantity-control"><button type="button" aria-label="Kurangi jumlah" onClick={() => changeQuantity(item.menuId, -1)}><Minus size={13} /></button><span>{item.quantity}</span><button type="button" aria-label="Tambah jumlah" onClick={() => changeQuantity(item.menuId, 1)}><Plus size={13} /></button></div><strong>{money(item.price * item.quantity)}</strong><button type="button" className="remove-item" aria-label="Hapus item" onClick={() => { setCart((items) => items.filter((row) => row.menuId !== item.menuId)); if (cart.length === 1) { setCartOpen(false); setCustomerName('') } }}><X size={15} /></button></div>)}</div>
      <form className="checkout cart-modal-checkout" onSubmit={checkout}><div className="checkout-total"><span>Total pembayaran</span><strong>{money(total)}</strong></div>
        <fieldset className="payment-method-field"><legend>Metode bayar</legend><div className="payment-method-options">{['Tunai', 'QRIS', 'Transfer'].map((method) => <button type="button" key={method} className={paymentMethod === method ? 'selected' : ''} aria-pressed={paymentMethod === method} onClick={() => setPaymentMethod(method)}>{method}</button>)}</div></fieldset>
        {paymentMethod === 'Tunai' && <><FormField label="Uang diterima (Rp)"><input type="number" min={total} value={cash} onChange={(e) => setCash(e.target.value)} placeholder="Masukkan nominal" /></FormField><div className="change-row"><span>Kembalian</span><strong>{money(change)}</strong></div></>}
        {error && <div className="form-error">{error}</div>}
        <div className="modal-actions"><button type="button" className="button button-outline" onClick={() => { setCartOpen(false); setError('') }}>Tambah menu lagi</button><button className="button button-primary" disabled={saving || !cart.length}><ShoppingBag size={17} /> {saving ? 'Menyimpan...' : 'Bayar & Cetak Nota'}</button></div>
      </form>
    </Modal>}
    {saved && <Modal title="Transaksi berhasil disimpan" onClose={() => setSaved(null)}><div className="receipt" id="receipt-print"><div className="receipt-brand"><CoffeeMark /><strong>Koffie Kawan</strong><span>Nota pembayaran</span></div><div className="receipt-meta"><span>No. transaksi</span><strong>{saved.id}</strong><span>Tanggal</span><strong>{saved.date}</strong>{saved.customerName && <><span>Nama pelanggan</span><strong>{saved.customerName}</strong></>}<span>Kasir</span><strong>{saved.servedBy}</strong></div><div className="receipt-lines">{saved.items.map((item, index) => <div key={index}><span>{item.menuName} × {item.quantity}</span><strong>{money(item.total)}</strong></div>)}</div><div className="receipt-total"><span>Total</span><strong>{money(saved.total)}</strong></div><div className="receipt-meta"><span>Metode pembayaran</span><strong>{saved.paymentMethod}</strong>{saved.paymentMethod === 'Tunai' && <><span>Uang diterima</span><strong>{money(saved.cashReceived)}</strong><span>Kembalian</span><strong>{money(saved.change)}</strong></>}</div><p className="receipt-thanks">Terima kasih, sampai jumpa kembali!</p></div><div className="modal-actions"><button className="button button-outline" onClick={() => setSaved(null)}>Tutup</button><button className="button button-primary" onClick={printReceipt}><Printer size={16} /> Cetak nota</button></div></Modal>}
  </>
}

function CoffeeMark() { return <span className="receipt-mark"><ShoppingBag size={17} /></span> }
