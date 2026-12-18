import { useCallback, useEffect, useState } from 'react'
import { UserRoundPlus, Users } from 'lucide-react'
import { DataTable, FormField } from '../components/UI'
import { api, apiEnabled } from '../services/api'

const emptyForm = { name: '', email: '', username: '', password: '', role: 'kasir' }

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadUsers = useCallback(async () => {
    if (!apiEnabled) {
      setError('Backend belum dikonfigurasi.')
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const result = await api.listUsers()
      setUsers(result?.items || [])
      setError('')
    } catch (err) {
      setError(err.message || 'Daftar pengguna gagal dimuat.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadUsers() }, [loadUsers])

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await api.createUser({ ...form, name: form.name.trim(), email: form.email.trim(), username: form.username.trim() })
      setForm(emptyForm)
      setNotice('Pengguna berhasil dibuat.')
      await loadUsers()
    } catch (err) {
      setError(err.message || 'Pengguna gagal dibuat.')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'name', label: 'Nama pengguna', render: (item) => <strong>{item.name}</strong> },
    { key: 'username', label: 'Username' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role', render: (item) => item.role === 'pemilik' ? 'Pemilik' : 'Kasir' },
  ]

  return <div className="users-page">
    {notice && <div className="success-notice" role="status">{notice}<button onClick={() => setNotice('')}>Tutup</button></div>}
    <section className="panel users-create-panel">
      <div className="panel-heading"><div><h2><UserRoundPlus size={17} /> Tambah pengguna</h2><p>Buat akun dengan hak akses sesuai role yang dipilih.</p></div></div>
      <form className="users-form" onSubmit={submit}>
        <FormField label="Nama pengguna" required><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength={2} maxLength={100} autoComplete="name" required /></FormField>
        <FormField label="Email" required><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} maxLength={255} autoComplete="email" required /></FormField>
        <FormField label="Username" required><input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} minLength={2} maxLength={64} autoComplete="username" required /></FormField>
        <FormField label="Password" required><input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength={8} maxLength={72} autoComplete="new-password" required /></FormField>
        <FormField label="Role" required><select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="kasir">Kasir</option><option value="pemilik">Pemilik</option></select></FormField>
        {error && <div className="form-error users-form-message" role="alert">{error}</div>}
        <div className="users-form-actions"><button className="button button-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Buat akun'}</button></div>
      </form>
    </section>

    <section className="panel users-list-panel">
      <div className="panel-heading"><div><h2><Users size={17} /> Daftar pengguna</h2><p>{users.length} akun terdaftar</p></div><button className="button button-outline" onClick={loadUsers} disabled={loading}>{loading ? 'Memuat...' : 'Muat ulang'}</button></div>
      {loading ? <div className="empty-state">Memuat daftar pengguna...</div> : <DataTable columns={columns} rows={users} emptyText="Belum ada pengguna." />}
    </section>
    <p className="users-status-note">Status aktif/nonaktif belum tersedia karena skema pengguna saat ini belum memiliki kolom status. Password tidak ditampilkan di daftar pengguna.</p>
  </div>
}
