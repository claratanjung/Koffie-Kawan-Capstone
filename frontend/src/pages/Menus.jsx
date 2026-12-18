import { useMemo, useState } from 'react'
import { Edit2, Image, Plus, Trash2, X } from 'lucide-react'
import { useData } from '../hooks/DataContext'
import { money } from '../utils/format'
import { DataTable, FormField, Modal, SearchBox, StatusBadge } from '../components/UI'

const blank = { name: '', category: 'Minuman', price: '', active: true, image: '' }
export default function Menus() {
  const { menus, createMenu, updateMenu, deleteMenu, update, user, apiEnabled } = useData()
  const owner = user.role === 'owner'
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Semua kategori')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const categories = [...new Set(menus.map((item) => item.category))]
  const rows = useMemo(() => menus.filter((item) => (category === 'Semua kategori' || item.category === category)
    && `${item.id} ${item.name} ${item.category}`.toLowerCase().includes(query.toLowerCase())), [menus, category, query])
  const openNew = () => { setEditing('new'); setForm(blank); setError('') }
  const openEdit = (item) => { setEditing(item.id); setForm({ name: item.name, category: item.category, price: item.price, active: item.active, image: item.image || '' }); setError('') }
  const setMenuImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('Pilih file gambar.')
    if (file.size > 5 * 1024 * 1024) return setError('Ukuran gambar maksimal 5 MB.')
    const objectUrl = URL.createObjectURL(file)
    const image = document.createElement('img')
    image.onload = () => {
      try {
        const scale = Math.min(1, 640 / image.width, 640 / image.height)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(image.width * scale)
        canvas.height = Math.round(image.height * scale)
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
        setForm((current) => ({ ...current, image: canvas.toDataURL('image/jpeg', 0.75) }))
        setError('')
      } catch (imageError) {
        setError(`Gambar gagal diproses: ${imageError.message}`)
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      setError('Gambar tidak dapat dibuka.')
    }
    image.src = objectUrl
    event.target.value = ''
  }
  const submit = async (event) => {
    event.preventDefault()
    if (!form.name.trim() || !form.category.trim() || !Number.isFinite(Number(form.price)) || Number(form.price) <= 0) return setError('Lengkapi nama, kategori, dan harga lebih dari 0.')
    const value = { ...form, name: form.name.trim(), price: Number(form.price) }
    try {
      if (editing === 'new') await createMenu(value)
      else {
        await updateMenu(editing, value)
        update('recipes', (recipes) => recipes.map((recipe) => recipe.menuId === editing ? { ...recipe, menuName: value.name } : recipe))
      }
      setEditing(null)
    } catch (saveError) { setError(saveError.message || 'Menu gagal disimpan.') }
  }
  const remove = (item) => {
    if (!window.confirm(`Nonaktifkan menu ${item.name}? Histori transaksi dan resep tetap disimpan.`)) return
    Promise.resolve(deleteMenu(item.id)).then(() => {
      if (!apiEnabled) update('recipes', (recipes) => recipes.filter((recipe) => recipe.menuId !== item.id))
    }).catch((removeError) => window.alert(removeError.message || 'Menu gagal dinonaktifkan.'))
  }
  const columns = [
    { key: 'id', label: 'ID Menu', render: (row) => <span className="id-text">{row.id}</span> },
    { key: 'name', label: 'Nama menu', render: (row) => <strong>{row.name}</strong> },
    { key: 'category', label: 'Kategori', render: (row) => <StatusBadge>{row.category}</StatusBadge> },
    { key: 'price', label: 'Harga', render: (row) => money(row.price) },
    { key: 'active', label: 'Status', render: (row) => <StatusBadge tone={row.active ? 'success' : 'neutral'}>{row.active ? 'Aktif' : 'Nonaktif'}</StatusBadge> },
    ...(owner ? [{ key: 'actions', label: '', render: (row) => <div className="row-actions"><button title="Edit" className="icon-button" onClick={() => openEdit(row)}><Edit2 size={16} /></button><button title="Hapus" className="icon-button danger-icon" onClick={() => remove(row)}><Trash2 size={16} /></button></div> }] : []),
  ]
  return <>
    <section className="panel data-panel"><div className="table-toolbar table-toolbar-action"><SearchBox value={query} onChange={setQuery} placeholder="Cari menu atau ID..." /><select className="select-control" value={category} onChange={(event) => setCategory(event.target.value)}><option>Semua kategori</option>{categories.map((item) => <option key={item}>{item}</option>)}</select><span className="result-count">{rows.length} menu</span>{owner && <div className="toolbar-action"><button className="button button-primary" onClick={openNew}><Plus size={17} /> Tambah menu</button></div>}</div><DataTable columns={columns} rows={rows} /></section>
    {editing && <Modal title={editing === 'new' ? 'Tambah menu' : 'Edit menu'} onClose={() => setEditing(null)}><form className="modal-form" onSubmit={submit}>
      <FormField label="Nama menu" required><input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Kopi Susu Kawan" /></FormField>
      <FormField label="Foto menu"><input type="file" accept="image/*" onChange={setMenuImage} /></FormField>
      {form.image && <div className="menu-image-preview"><img src={form.image} alt={`Pratinjau ${form.name || 'menu'}`} /><button type="button" className="icon-button" onClick={() => setForm({ ...form, image: '' })} aria-label="Hapus foto"><X size={16} /></button></div>}
      <FormField label="Kategori" required><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Minuman atau Add-on" /></FormField>
      <FormField label="Harga (Rp)" required><input type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></FormField>
      <label className="checkbox-field"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Menu aktif dan tersedia untuk pesanan</label>
      {error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setEditing(null)}>Batal</button><button className="button button-primary">Simpan menu</button></div>
    </form></Modal>}
  </>
}
