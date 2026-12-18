export const fromApiRole = (role) => (role === 'pemilik' || role === 'owner' ? 'owner' : 'cashier')

export const toUser = (user) => ({
  name: user.name || user.username || user.email,
  email: user.email,
  role: fromApiRole(user.role),
})

export const toMenu = (menu) => ({
  id: menu.id, name: menu.nama, category: menu.grup || menu.kategori || 'Minuman',
  subcategory: menu.kategori || '', price: Number(menu.harga) || 0,
  active: Boolean(menu.aktif), image: menu.foto || '',
})

export const fromMenu = (item) => ({
  nama: String(item.name).trim(), harga: Number(item.price),
  grup: item.category, kategori: item.subcategory || item.category, foto: item.image || null,
})

export const toIngredient = (item, verified = item.stokTerverifikasi ?? item.stockVerified ?? Number(item.stok) > 0) => ({
  id: item.id, code: item.kode, name: item.nama, category: item.kategori,
  unit: item.satuan, recipeUnit: item.satuanResep || item.satuan,
  contents: Number(item.isiPerSatuan) || 1, buyPrice: Number(item.hargaBeli) || 0,
  stock: verified ? Number(item.stok) * (Number(item.isiPerSatuan) || 1) : null,
  minimum: Number(item.min) > 0 ? Number(item.min) * (Number(item.isiPerSatuan) || 1) : null,
  expired: item.expired || '', prediction: Number(item.prediksi) || 0,
})

export const jakartaDate = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })

const hppByMenu = (recipes, ingredients) => {
  const ingredientById = new Map(ingredients.map((item) => [item.id, item]))
  const result = new Map()
  for (const recipe of recipes) {
    const ingredient = ingredientById.get(recipe.ingredientId)
    if (!ingredient || !ingredient.contents) continue
    result.set(recipe.menuId, (result.get(recipe.menuId) || 0)
      + Number(recipe.quantity) * ingredient.buyPrice / ingredient.contents)
  }
  return result
}

export const toTransactions = (orders, menus, ingredients = [], recipes = []) => {
  const menuById = new Map(menus.map((menu) => [menu.id, menu]))
  const hpp = hppByMenu(recipes, ingredients)
  return (orders || []).filter((order) => order.paid).map((order) => {
    const items = (order.items || []).map((item) => {
      const menu = menuById.get(item.menuId)
      const quantity = Number(item.qty) || 0
      const total = Number(item.price) * quantity
      const itemHpp = (hpp.get(item.menuId) || 0) * quantity
      return {
        menuId: item.menuId, menuName: item.name, category: menu?.category || '',
        quantity, unitPrice: Number(item.price) || 0, total,
        hpp: itemHpp, grossProfit: total - itemHpp,
        margin: total ? (total - itemHpp) / total * 100 : 0,
      }
    })
    const totalHpp = items.reduce((sum, item) => sum + item.hpp, 0)
    const total = Number(order.total) || 0
    const at = order.paidAt || order.createdAt
    return {
      id: order.code, orderId: order.id, at, date: jakartaDate(at), items,
      total, hpp: totalHpp, grossProfit: total - totalHpp,
      margin: total ? (total - totalHpp) / total * 100 : 0,
      paymentMethod: order.paymentMethod || '-', servedBy: order.cashier || 'Kasir', source: order.source,
      customerName: order.customer || '', cashReceived: order.cashReceived ?? total,
      change: Number(order.change) || 0, stockDeducted: Boolean(order.stockApplied),
    }
  })
}

const movementLabels = { masuk: 'Stok masuk', keluar: 'Stok keluar', koreksi: 'Penyesuaian stok' }
export const toMovements = (logs, bahan) => {
  const byId = new Map(bahan.map((item) => [item.id, item]))
  return (logs || []).map((log) => ({
    id: log.id, ingredientId: log.bahanId,
    ingredientName: byId.get(log.bahanId)?.nama || log.bahanId,
    type: movementLabels[log.type] || log.type,
    quantity: (Number(log.qty) || 0) * (Number(byId.get(log.bahanId)?.isiPerSatuan) || 1),
    before: null, after: null, date: jakartaDate(log.at), reason: log.note || '',
  })).sort((a, b) => b.date.localeCompare(a.date))
}

export const fromBootstrap = (data) => {
  const menus = (data.menu || []).map(toMenu)
  const logs = data.stockLogs || []
  const verifiedIds = new Set(logs.map((row) => row.bahanId))
  const ingredients = (data.bahan || []).map((item) => toIngredient(item,
    item.stokTerverifikasi ?? item.stockVerified ?? (Number(item.stok) > 0 || verifiedIds.has(item.id))))
  const recipes = (data.recipes || []).map((row) => ({
    id: row.id, menuId: row.menuId, menuName: row.menuName,
    ingredientId: row.ingredientId, ingredientName: row.ingredientName,
    quantity: Number(row.quantity), unit: row.unit,
  }))
  return {
    menus, ingredients, recipes,
    transactions: toTransactions(data.orders || [], menus, ingredients, recipes),
    movements: toMovements(logs, data.bahan || []),
  }
}
