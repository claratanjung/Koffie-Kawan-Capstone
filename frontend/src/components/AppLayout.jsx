import { lazy, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3, Bean, Bot, ChevronLeft, Coffee, LayoutDashboard, LogOut,
  Menu as MenuIcon, MessageCircle, ReceiptText, ShoppingCart, UserRound, X,
} from 'lucide-react'
import { useData } from '../hooks/DataContext'

const Assistant = lazy(() => import('../pages/Assistant'))

const ownerLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/orders', label: 'Buat pesanan', icon: ShoppingCart },
  { to: '/menus', label: 'Menu', icon: Coffee },
  { to: '/stock', label: 'Bahan baku & stok', icon: Bean },
  { to: '/reports', label: 'Laporan keuangan', icon: BarChart3 },
  { to: '/users', label: 'Manajemen pengguna', icon: UserRound },
]
const cashierLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/orders', label: 'Buat pesanan', icon: ShoppingCart },
  { to: '/menus', label: 'Menu', icon: Coffee },
  { to: '/history', label: 'Riwayat transaksi', icon: ReceiptText },
]

export default function AppLayout() {
  const { user, logout, apiEnabled, sync } = useData()
  const [open, setOpen] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const links = user.role === 'owner' ? ownerLinks : cashierLinks
  const title = links.find((item) => item.to === location.pathname)?.label || 'Koffie Kawan'

  useEffect(() => {
    if (!assistantOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setAssistantOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [assistantOpen])

  const signOut = () => { logout(); navigate('/login') }
  return <div className="app-shell">
    {open && <button className="mobile-overlay" onClick={() => setOpen(false)} aria-label="Tutup menu" />}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Coffee size={21} /></div><div><strong>Koffie Kawan</strong><span>Management System</span></div><button className="sidebar-close icon-button" onClick={() => setOpen(false)} aria-label="Tutup"><X size={20} /></button></div>
      <div className="nav-caption">MENU UTAMA</div>
      <nav className="side-nav">{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18} /><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><button className="nav-link logout-link" onClick={signOut}><LogOut size={18} /><span>Keluar</span></button></div>
      <button className="collapse-toggle" onClick={() => setOpen(false)}><ChevronLeft size={17} /> Koffie Kawan</button>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu icon-button" onClick={() => setOpen(true)} aria-label="Buka menu"><MenuIcon size={21} /></button><div className="topbar-title">{title}</div><div className="topbar-user"><div className="avatar">{user.name[0]}</div><div><strong>{user.name}</strong><span>{user.role === 'owner' ? 'Pemilik' : 'Kasir'}</span></div></div></header>
      <div className="content">{sync?.loading && <div className="notice" role="status">Menyinkronkan data dari backend...</div>}{sync?.error && <div className="form-error" role="alert">Sinkronisasi backend gagal: {sync.error}</div>}<Outlet /></div>
    </main>
    {user.role === 'owner' && !assistantOpen && <button className="assistant-launcher" onClick={() => setAssistantOpen(true)} aria-label="Buka Business Assistant">
      <MessageCircle size={23} />
    </button>}
    {assistantOpen && <div className="assistant-overlay">
      <button className="assistant-backdrop" onClick={() => setAssistantOpen(false)} aria-label="Tutup AI Assistant" />
      <section className="assistant-dialog" role="dialog" aria-modal="true" aria-labelledby="assistant-dialog-title">
        <header className="assistant-dialog-header">
          <div className="assistant-dialog-brand"><span><Bot size={19} /></span><div><strong id="assistant-dialog-title">Business Assistant</strong><small>{apiEnabled ? 'Analisis melalui backend' : 'Demo atas dataset lokal'}</small></div></div>
          <button className="icon-button" onClick={() => setAssistantOpen(false)} aria-label="Tutup AI Assistant"><X size={20} /></button>
        </header>
        <Assistant />
      </section>
    </div>}
  </div>
}
