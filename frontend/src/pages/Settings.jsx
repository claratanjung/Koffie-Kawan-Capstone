import { useState } from 'react'
import { LogOut, RotateCcw, Store, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../hooks/DataContext'
import { StatusBadge } from '../components/UI'

export default function Settings() {
  const { user, reset, logout, apiEnabled } = useData()
  const navigate = useNavigate()
  const [notice, setNotice] = useState('')
  const [compact, setCompact] = useState(() => localStorage.getItem('kk_compact') === 'true')
  const setDensity = (checked) => {
    setCompact(checked)
    localStorage.setItem('kk_compact', String(checked))
    document.documentElement.classList.toggle('compact-mode', checked)
  }
  const resetData = async () => {
    if (!window.confirm('Reset seluruh data demo ke kondisi awal? Menu, bahan, resep, transaksi, stok, dan riwayat AI akan dikembalikan. Sesi login tetap aktif.')) return
    try {
      await reset()
      setNotice('Data berhasil dikembalikan ke kondisi awal. Saldo stok perlu diverifikasi kembali.')
    } catch (error) { setNotice(error.message || 'Data gagal direset.') }
  }
  const signOut = () => {
    if (!window.confirm('Keluar dari akun Koffie Kawan?')) return
    logout()
    navigate('/login')
  }
  return <>
    {notice && <div className="success-notice">{notice}<button onClick={() => setNotice('')}>Tutup</button></div>}
    <div className="settings-grid"><section className="panel settings-card"><div className="settings-title"><span className="stat-icon brown"><Store size={19} /></span><div><h2>Informasi usaha</h2><p>Detail usaha Koffie Kawan</p></div></div><div className="settings-details"><div><span>Nama usaha</span><strong>Koffie Kawan</strong></div><div><span>Bidang usaha</span><strong>Kuliner · Kedai kopi dan minuman</strong></div><div><span>Lokasi</span><strong>Kantin Sehat KKP, Jakarta Pusat</strong></div><div><span>Sistem</span><strong>Coffee Shop Management System</strong></div></div></section>
      <section className="panel settings-card"><div className="settings-title"><span className="stat-icon beige"><UserRound size={19} /></span><div><h2>Akun aktif</h2><p>Detail sesi login saat ini</p></div></div><div className="account-profile"><div className="profile-avatar">{user.name[0]}</div><div><strong>{user.name}</strong><span>{user.email}</span></div><StatusBadge tone="success">{user.role === 'owner' ? 'Pemilik' : 'Kasir'}</StatusBadge></div><div className="settings-details"><div><span>Hak akses</span><strong>{user.role === 'owner' ? 'Pengelolaan penuh' : 'Kasir · POS, riwayat, dan bantuan pemesanan'}</strong></div></div><button className="button button-outline" onClick={signOut}><LogOut size={16} /> Keluar dari akun</button></section>
      <section className="panel settings-card settings-wide"><div className="settings-title"><span className="stat-icon pale"><RotateCcw size={19} /></span><div><h2>Preferensi aplikasi</h2><p>{apiEnabled ? 'Data operasional tersimpan di backend.' : 'Data demo tersimpan lokal di browser.'}</p></div></div><label className="preference-row"><span><strong>Tampilan ringkas</strong><small>Kurangi jarak antarelemen pada tabel dan panel.</small></span><input type="checkbox" checked={compact} onChange={(e) => setDensity(e.target.checked)} /></label>{user.role === 'owner' && <div className="reset-row"><div><strong>{apiEnabled ? 'Reset data demo backend' : 'Reset data demo lokal'}</strong><small>Memulihkan menu, resep, transaksi, stok, dan data awal pada mode yang sedang digunakan.</small></div><button className="button button-danger" onClick={resetData}><RotateCcw size={16} /> Reset data</button></div>}</section></div>
  </>
}
