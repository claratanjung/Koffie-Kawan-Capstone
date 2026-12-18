import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { initialIngredients, initialMenus, initialRecipes } from '../data/initialData'
import { initialTransactions } from '../data/sourceData'
import { getRecipeNeeds, nextId, readStorage, today } from '../utils/format'
import { api, apiEnabled, setToken, setUnauthorizedHandler } from '../services/api'
import { fromBootstrap, fromMenu, toTransactions, toUser } from '../services/adapters'

const DataContext = createContext(null)
const KEYS = {
  menus: 'kk_menus', ingredients: 'kk_ingredients', recipes: 'kk_recipes',
  transactions: 'kk_transactions_v2', movements: 'kk_movements', aiHistory: 'kk_ai_history',
}
const demos = { menus: initialMenus, ingredients: initialIngredients, recipes: initialRecipes,
  transactions: initialTransactions, movements: [], aiHistory: [] }
const loadInitialData = () => {
  if (apiEnabled) return { ...demos, menus: [], ingredients: [], recipes: [], transactions: [], movements: [], aiHistory: readStorage(KEYS.aiHistory, []) }
  return Object.fromEntries(Object.entries(KEYS).map(([name, key]) => {
    const saved = localStorage.getItem(key)
    if (saved !== null) return [name, JSON.parse(saved)]
    const oldPos = name === 'transactions'
      ? JSON.parse(localStorage.getItem('kk_transactions') || '[]').filter((tx) => tx.source === 'POS') : []
    const initial = name === 'transactions' ? [...demos[name], ...oldPos] : demos[name]
    localStorage.setItem(key, JSON.stringify(initial))
    return [name, initial]
  }))
}
const demoUsers = import.meta.env.DEV ? [
  { username: 'owner', email: 'owner@koffiekawan.com', password: 'owner123', name: 'Pemilik', role: 'owner' },
  { username: 'kasir', email: 'kasir@koffiekawan.com', password: 'kasir123', name: 'Kasir', role: 'cashier' },
] : []
const round4 = (value) => Number(value.toFixed(4))

export function DataProvider({ children }) {
  const [data, setData] = useState(loadInitialData)
  const dataRef = useRef(data)
  const [user, setUser] = useState(() => {
    if (import.meta.env.PROD && !apiEnabled) return null
    if (apiEnabled && !localStorage.getItem('kk_token')) return null
    return readStorage('kk_session', null)
  })
  const [sync, setSync] = useState({ ready: !apiEnabled, loading: false, error: '' })

  const update = (name, valueOrUpdater) => {
    const source = dataRef.current[name]
    const value = typeof valueOrUpdater === 'function' ? valueOrUpdater(source) : valueOrUpdater
    if (!apiEnabled || name === 'aiHistory') localStorage.setItem(KEYS[name], JSON.stringify(value))
    dataRef.current = { ...dataRef.current, [name]: value }
    setData(dataRef.current)
  }

  const refresh = useCallback(async () => {
    if (!apiEnabled) return
    setSync((state) => ({ ...state, loading: true, error: '' }))
    try {
      const next = fromBootstrap(await api.bootstrap())
      dataRef.current = { ...dataRef.current, ...next }
      setData(dataRef.current)
      setSync({ ready: true, loading: false, error: '' })
    } catch (error) {
      setSync((state) => ({ ...state, loading: false, error: error.message }))
    }
  }, [])
  const mutate = async (action) => { const result = await action(); await refresh(); return result }

  const logout = useCallback(() => {
    setToken(null)
    localStorage.removeItem('kk_session')
    if (apiEnabled) {
      dataRef.current = { ...dataRef.current, menus: [], ingredients: [], recipes: [], transactions: [], movements: [] }
      setData(dataRef.current)
      setSync({ ready: false, loading: false, error: '' })
    }
    setUser(null)
  }, [])

  useEffect(() => { setUnauthorizedHandler(logout) }, [logout])
  useEffect(() => { if (apiEnabled && user) refresh() }, [user?.email, refresh]) // eslint-disable-line react-hooks/exhaustive-deps

  const login = async (username, password) => {
    const identifier = username.trim().toLowerCase()
    if (apiEnabled) {
      try {
        const result = await api.login(identifier, password)
        setToken(result.access_token || result.token)
        const session = toUser(result.user)
        localStorage.setItem('kk_session', JSON.stringify(session))
        setUser(session)
        return { ok: true }
      } catch (error) {
        return { ok: false, error: error.status === 401 || error.status === 400 ? 'Username atau kata sandi tidak sesuai.' : error.message }
      }
    }
    if (import.meta.env.PROD) return { ok: false, error: 'Backend belum dikonfigurasi untuk deployment.' }
    const matched = demoUsers.find((candidate) => (candidate.email === identifier || candidate.username === identifier) && candidate.password === password)
    if (!matched) return { ok: false, error: 'Username atau kata sandi tidak sesuai.' }
    const session = { name: matched.name, email: matched.email, role: matched.role }
    localStorage.setItem('kk_session', JSON.stringify(session))
    setUser(session)
    return { ok: true }
  }

  const reset = async () => {
    if (apiEnabled) return mutate(() => api.resetDemo())
    Object.entries(KEYS).forEach(([name, key]) => localStorage.setItem(key, JSON.stringify(demos[name])))
    Object.keys(localStorage).filter((key) => key.startsWith('kk_sequence_')).forEach((key) => localStorage.removeItem(key))
    dataRef.current = Object.fromEntries(Object.entries(demos))
    setData(dataRef.current)
  }

  const createMenu = async (item) => {
    if (apiEnabled) return mutate(() => api.saveMenu(null, fromMenu(item)))
    const id = nextId(dataRef.current.menus, 'MNU-')
    update('menus', (items) => [...items, { ...item, id, active: true }])
  }
  const updateMenu = async (id, item) => {
    if (apiEnabled) {
      const current = dataRef.current.menus.find((menu) => menu.id === id)
      return mutate(async () => {
        const result = await api.saveMenu(id, fromMenu({ ...current, ...item }))
        if (current && item.active !== current.active) await api.toggleMenu(id)
        return result
      })
    }
    update('menus', (items) => items.map((entry) => entry.id === id ? { ...entry, ...item } : entry))
  }
  const toggleMenu = async (id) => {
    if (apiEnabled) return mutate(() => api.toggleMenu(id))
    update('menus', (items) => items.map((entry) => entry.id === id ? { ...entry, active: !entry.active } : entry))
  }
  const deleteMenu = async (id) => {
    if (apiEnabled) {
      const menu = dataRef.current.menus.find((item) => item.id === id)
      if (menu?.active) return toggleMenu(id)
      throw new Error('Menu yang sudah nonaktif dipertahankan agar riwayat transaksi tetap utuh.')
    }
    update('menus', (items) => items.filter((item) => item.id !== id))
    update('recipes', (rows) => rows.filter((recipe) => recipe.menuId !== id))
  }

  const createIngredient = async (item) => {
    if (apiEnabled) throw new Error('Backend belum menyediakan penyimpanan satuan resep, isi kemasan, dan harga beli untuk bahan baru.')
    const id = nextId(dataRef.current.ingredients, 'BHN-')
    update('ingredients', (items) => [...items, { ...item, id, stock: null, minimum: null }])
  }
  const updateIngredient = async (id, item) => {
    if (apiEnabled) {
      const current = dataRef.current.ingredients.find((row) => row.id === id)
      if (item.name !== current?.name || item.unit !== current?.unit || item.recipeUnit !== current?.recipeUnit
        || item.contents !== current?.contents || item.buyPrice !== current?.buyPrice || item.category !== current?.category) {
        throw new Error('Backend belum menyediakan pengubahan data master bahan; stok dan batas minimum tetap dapat disesuaikan.')
      }
      const contents = Number(current?.contents) || 1
      return mutate(() => api.updateBahan(id, { stok: Number(item.stock) / contents, min: Number(item.minimum || 0) / contents, expired: item.expired || '' }))
    }
    update('ingredients', (items) => items.map((entry) => entry.id === id ? { ...entry, ...item } : entry))
    if (item.name || item.recipeUnit) update('recipes', (rows) => rows.map((recipe) => recipe.ingredientId === id
      ? { ...recipe, ingredientName: item.name ?? recipe.ingredientName, unit: item.recipeUnit ?? recipe.unit } : recipe))
  }
  const deleteIngredient = (id) => {
    if (apiEnabled) throw new Error('Backend belum menyediakan penghapusan bahan. Data dipertahankan agar resep dan riwayat tetap utuh.')
    update('ingredients', (items) => items.filter((item) => item.id !== id))
  }
  const setStockLevel = async (id, { stock, minimum, reason }) => {
    const item = dataRef.current.ingredients.find((row) => row.id === id)
    if (apiEnabled) {
      const contents = Number(item?.contents) || 1
      return mutate(() => api.updateBahan(id, { stok: Number(stock) / contents, min: Number(minimum || 0) / contents, expired: item?.expired || '' }))
    }
    update('ingredients', (rows) => rows.map((row) => row.id === id ? { ...row, stock, minimum } : row))
    update('movements', (rows) => [...rows, { id: nextId(rows, 'MOV-'), ingredientId: id, ingredientName: item?.name,
      type: 'Penyesuaian stok', quantity: stock, before: item?.stock, after: stock, date: today(), reason: reason || 'Stok opname' }])
  }
  const adjustStock = async (id, direction, amount, reason) => {
    const item = dataRef.current.ingredients.find((row) => row.id === id)
    if (apiEnabled) {
      const contents = Number(item?.contents) || 1
      return mutate(() => (direction === 'in' ? api.stockIn : api.stockOut)(id, { qty: Number(amount) / contents, note: reason || '' }))
    }
    const after = round4(item.stock + (direction === 'in' ? amount : -amount))
    update('ingredients', (rows) => rows.map((row) => row.id === id ? { ...row, stock: after } : row))
    update('movements', (rows) => [...rows, { id: nextId(rows, 'MOV-'), ingredientId: id, ingredientName: item.name,
      type: direction === 'in' ? 'Stok masuk' : 'Stok keluar', quantity: amount, before: item.stock, after, date: today(), reason }])
  }

  const addRecipe = (item) => {
    if (apiEnabled) throw new Error('Resep dari backend hanya dapat dibaca; endpoint perubahan resep belum tersedia.')
    update('recipes', (items) => [...items, { ...item, id: nextId(items, 'RSP-') }])
  }
  const updateRecipe = (id, item) => {
    if (apiEnabled) throw new Error('Resep dari backend hanya dapat dibaca; endpoint perubahan resep belum tersedia.')
    update('recipes', (items) => items.map((entry) => entry.id === id ? { ...entry, ...item } : entry))
  }
  const deleteRecipe = (id) => {
    if (apiEnabled) throw new Error('Resep dari backend hanya dapat dibaca; endpoint perubahan resep belum tersedia.')
    update('recipes', (items) => items.filter((item) => item.id !== id))
  }

  const checkout = async ({ cart, customerName, paymentMethod, cash }) => {
    if (apiEnabled) {
      const order = await api.createOrder({
        source: 'Kasir', customer: customerName || '', pay: true, paymentMethod,
        cashReceived: paymentMethod === 'Tunai' ? Number(cash) : null,
        items: cart.map((item) => ({ menuId: item.menuId, name: item.name, price: item.price, qty: item.quantity })),
      })
      await refresh()
      return toTransactions([order], dataRef.current.menus, dataRef.current.ingredients, dataRef.current.recipes)[0]
    }
    const { menus, ingredients, recipes, transactions } = dataRef.current
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const date = today()
    const id = `TRX-${date.slice(2).replaceAll('-', '')}-${String(transactions.filter((tx) => tx.date === date).length + 1).padStart(3, '0')}`
    const needs = getRecipeNeeds(cart.map((item) => ({ menuId: item.menuId, quantity: item.quantity })), recipes)
    const items = cart.map((item) => {
      const menu = menus.find((row) => row.id === item.menuId)
      const itemNeeds = getRecipeNeeds([item], recipes)
      const hpp = [...itemNeeds.entries()].reduce((sum, [ingredientId, amount]) => {
        const ingredient = ingredients.find((row) => row.id === ingredientId)
        return ingredient ? sum + amount * ingredient.buyPrice / ingredient.contents : sum
      }, 0)
      const itemTotal = item.price * item.quantity
      return { menuId: item.menuId, menuName: item.name, category: menu?.category || '', quantity: item.quantity,
        unitPrice: item.price, total: itemTotal, hpp, grossProfit: itemTotal - hpp,
        margin: itemTotal ? (itemTotal - hpp) / itemTotal * 100 : 0 }
    })
    const hpp = items.reduce((sum, item) => sum + item.hpp, 0)
    const tx = { id, date, at: new Date().toISOString(), items, total, hpp, grossProfit: total - hpp,
      margin: total ? (total - hpp) / total * 100 : 0, paymentMethod, customerName: customerName.trim(),
      servedBy: user.name, source: 'POS', cashReceived: paymentMethod === 'Tunai' ? Number(cash) : total,
      change: paymentMethod === 'Tunai' ? Math.max(0, Number(cash) - total) : 0, stockDeducted: true }
    update('transactions', (rows) => [...rows, tx])
    update('ingredients', (rows) => rows.map((item) => needs.has(item.id) && item.stock !== null
      ? { ...item, stock: round4(item.stock - needs.get(item.id)) } : item))
    const used = [...needs.entries()].flatMap(([ingredientId, quantity]) => {
      const item = ingredients.find((row) => row.id === ingredientId)
      if (!item || item.stock === null) return []
      return [{ id: nextId(dataRef.current.movements, 'MOV-'), transactionId: id, ingredientId,
        ingredientName: item.name, type: 'Pemakaian pesanan', quantity, before: item.stock,
        after: round4(item.stock - quantity), date, reason: id }]
    })
    update('movements', (rows) => [...rows, ...used])
    return tx
  }

  const value = useMemo(() => ({ ...data, user, sync, apiEnabled, login, logout, reset, refresh, update,
    createMenu, updateMenu, deleteMenu, toggleMenu, createIngredient, updateIngredient, deleteIngredient,
    setStockLevel, adjustStock, addRecipe, updateRecipe, deleteRecipe, checkout }), [data, user, sync, refresh])
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export const useData = () => {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData must be used within DataProvider')
  return context
}
