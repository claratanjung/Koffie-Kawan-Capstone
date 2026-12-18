import { useMemo, useState } from 'react'
import { Edit2, Plus, Trash2 } from 'lucide-react'
import { useData } from '../hooks/DataContext'
import { FormField, Modal, SearchBox } from '../components/UI'

const empty = { menuId: '', ingredientId: '', quantity: '' }
const amount = (value) => Number(value).toLocaleString('id-ID', { maximumFractionDigits: 2 })

export default function Recipes() {
  const { recipes, menus, ingredients, addRecipe, updateRecipe, deleteRecipe, apiEnabled } = useData()
  const [query, setQuery] = useState('')
  const [menuFilter, setMenuFilter] = useState('Semua menu')
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const groups = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('id-ID')
    return menus.filter((menu) => menuFilter === 'Semua menu' || menu.id === menuFilter).flatMap((menu) => {
      const menuRecipes = recipes.filter((recipe) => recipe.menuId === menu.id)
      const menuMatches = menu.name.toLocaleLowerCase('id-ID').includes(term)
      const visibleRecipes = !term || menuMatches
        ? menuRecipes
        : menuRecipes.filter((recipe) => recipe.ingredientName.toLocaleLowerCase('id-ID').includes(term))
      if (term && !menuMatches && !visibleRecipes.length) return []
      return [{ menu, recipes: visibleRecipes }]
    })
  }, [recipes, menus, menuFilter, query])
  const openNew = (menuId = '') => { setEditId(null); setForm({ ...empty, menuId }); setError(''); setModal(true) }
  const openEdit = (row) => { setEditId(row.id); setForm({ menuId: row.menuId, ingredientId: row.ingredientId, quantity: row.quantity }); setError(''); setModal(true) }
  const submit = (event) => {
    event.preventDefault()
    const menu = menus.find((item) => item.id === form.menuId)
    const ingredient = ingredients.find((item) => item.id === form.ingredientId)
    if (!menu || !ingredient || !Number.isFinite(Number(form.quantity)) || Number(form.quantity) <= 0) {
      return setError('Pilih menu dan bahan baku, lalu masukkan takaran lebih dari 0.')
    }
    if (recipes.some((recipe) => recipe.menuId === menu.id && recipe.ingredientId === ingredient.id && recipe.id !== editId)) {
      return setError('Bahan ini sudah tercatat pada resep menu tersebut.')
    }
    const value = { menuId: menu.id, menuName: menu.name, ingredientId: ingredient.id, ingredientName: ingredient.name, quantity: Number(form.quantity), unit: ingredient.recipeUnit }
    if (editId) {
      updateRecipe(editId, value)
      setNotice('Takaran resep berhasil diperbarui.')
    } else {
      addRecipe(value)
      setNotice('Bahan resep berhasil ditambahkan.')
    }
    setModal(false)
  }
  const remove = (row) => {
    if (!window.confirm(`Hapus ${row.ingredientName} dari resep ${row.menuName}?`)) return
    deleteRecipe(row.id)
    setNotice(`${row.ingredientName} berhasil dihapus dari resep ${row.menuName}.`)
  }

  return <>
    {notice && <div className="success-notice" role="status">{notice}<button onClick={() => setNotice('')}>Tutup</button></div>}
    {apiEnabled && <div className="subtle-note" role="status">Resep berasal dari backend dan saat ini hanya dapat dilihat. Endpoint perubahan resep belum tersedia.</div>}
    <section className="panel data-panel recipe-panel">
      <div className="table-toolbar table-toolbar-action"><SearchBox value={query} onChange={setQuery} placeholder="Cari nama menu atau bahan..." /><select className="select-control" aria-label="Filter menu resep" value={menuFilter} onChange={(event) => setMenuFilter(event.target.value)}><option>Semua menu</option>{menus.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select><span className="result-count">{groups.length} menu</span>{!apiEnabled && <div className="toolbar-action"><button className="button button-primary" onClick={() => openNew()}><Plus size={17} /> Tambah resep</button></div>}</div>
      {groups.length ? <div className="recipe-menu-grid">{groups.map(({ menu, recipes: menuRecipes }) => <article className="recipe-menu-card" key={menu.id}>
        <div className="recipe-menu-heading"><span className="recipe-menu-title"><h3>{menu.name}</h3><small>Kode menu: {menu.id}</small></span><span>{menuRecipes.length} bahan</span></div>
        {menuRecipes.length ? <ul className="recipe-ingredient-list">{menuRecipes.map((row) => <li key={row.id}>
          <span className="recipe-ingredient-name">{row.ingredientName}<small>Kode bahan: {row.ingredientId}</small><strong>{amount(row.quantity)} {row.unit}</strong></span>
          {!apiEnabled && <div className="recipe-row-actions"><button type="button" className="button button-outline" title="Edit takaran" aria-label={`Edit takaran ${row.ingredientName} untuk ${menu.name}`} onClick={() => openEdit(row)}><Edit2 size={16} /></button><button type="button" className="button button-outline danger-outline" title="Hapus takaran" aria-label={`Hapus takaran ${row.ingredientName} dari ${menu.name}`} onClick={() => remove(row)}><Trash2 size={16} /></button></div>}
        </li>)}</ul> : <p className="recipe-empty">Belum ada bahan pada resep ini.</p>}
        {!apiEnabled && <button className="button button-outline recipe-add-button" onClick={() => openNew(menu.id)}><Plus size={15} /> Tambah bahan resep</button>}
      </article>)}</div> : <div className="empty-state">Menu atau bahan resep tidak ditemukan.</div>}
    </section>
    {modal && <Modal title={editId ? 'Edit bahan resep' : 'Tambah bahan resep'} onClose={() => setModal(false)}><form className="modal-form" onSubmit={submit}>
      <FormField label="Menu" required><select value={form.menuId} onChange={(event) => setForm({ ...form, menuId: event.target.value })}><option value="">Pilih menu</option>{menus.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.id})</option>)}</select></FormField>
      <FormField label="Bahan baku" required><select value={form.ingredientId} onChange={(event) => setForm({ ...form, ingredientId: event.target.value })}><option value="">Pilih bahan baku</option>{ingredients.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.id}) · {item.recipeUnit}</option>)}</select></FormField>
      <FormField label={`Takaran per porsi${form.ingredientId ? ` (${ingredients.find((item) => item.id === form.ingredientId)?.recipeUnit})` : ''}`} required><input type="number" step="any" min="0.01" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /></FormField>
      {error && <div className="form-error" role="alert">{error}</div>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setModal(false)}>Batal</button><button className="button button-primary">Simpan takaran</button></div>
    </form></Modal>}
  </>
}
