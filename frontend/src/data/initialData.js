const menuNames = [
  ['Kopi Susu Kawan','Minuman',21000],['Kopi Susu Jawa','Minuman',21000],['Kopi Susu Pisang','Minuman',21000],
  ['Yakult','Minuman',23000],['Mango Yakult','Minuman',23000],['Lychee Yakult','Minuman',23000],['Kiwi Yakult','Minuman',23000],
  ['Choco Banana','Minuman',24000],['Choco Hazelnut','Minuman',24000],['Choco Origin','Minuman',24000],['Chococinno','Minuman',24000],
  ['Choco Pandan','Minuman',24000],['Redvelvet','Minuman',24000],['Matcha','Minuman',24000],['Strawberry','Minuman',24000],
  ['Americano','Minuman',21000],['Long Black','Minuman',21000],['Cappuccino','Minuman',21000],['Coffee Latte','Minuman',21000],
  ['Caramel','Minuman',24000],['Pandan','Minuman',24000],['Hazelnut','Minuman',24000],['Vanilla','Minuman',24000],
  ['Butterscotch','Minuman',24000],['Extra Espresso','Add-on',4000],['Extra Sirup','Add-on',6000],
]
export const initialMenus = menuNames.map(([name, category, price], i) => ({
  id: `MNU-${String(i + 1).padStart(3, '0')}`, name, category, price, active: true,
}))

const ingredientRows = [
  ['Biji Kopi','Kopi','Kg','gr',1000,150000],['Susu UHT','Produk Susu','Kotak','ml',1000,18000],
  ['Susu Kental Manis (SKM)','Produk Susu','Kaleng','gr',370,13000],['Gula Aren','Pemanis','Kg','gr',1000,35000],
  ['Gula Pasir','Pemanis','Kg','gr',1000,17000],['Yakult','Produk Susu','Pak','botol',5,11000],
  ['Sirup Pisang','Pemanis/Perasa','Botol','ml',750,65000],['Sirup Mangga','Pemanis/Perasa','Botol','ml',750,65000],
  ['Sirup Lychee','Pemanis/Perasa','Botol','ml',750,65000],['Sirup Kiwi','Pemanis/Perasa','Botol','ml',750,65000],
  ['Sirup Strawberry','Pemanis/Perasa','Botol','ml',750,65000],['Sirup Pandan','Pemanis/Perasa','Botol','ml',750,65000],
  ['Sirup Hazelnut','Pemanis/Perasa','Botol','ml',750,90000],['Sirup Vanilla','Pemanis/Perasa','Botol','ml',750,90000],
  ['Sirup Caramel','Pemanis/Perasa','Botol','ml',750,90000],['Sirup Butterscotch','Pemanis/Perasa','Botol','ml',750,90000],
  ['Bubuk Cokelat','Bubuk Rasa','Kg','gr',1000,85000],['Bubuk Matcha','Bubuk Rasa','Kg','gr',1000,180000],
  ['Bubuk Redvelvet','Bubuk Rasa','Kg','gr',1000,95000],['Es Batu','Pendukung','Kg','gr',1000,3000],
  ['Gelas Plastik','Kemasan','Pak','pcs',50,25000],
]
export const initialIngredients = ingredientRows.map(([name, category, unit, recipeUnit, contents, buyPrice], i) => ({
  id: `BHN-${String(i + 1).padStart(3, '0')}`, name, category, unit, recipeUnit, contents, buyPrice,
  stock: null, minimum: null,
}))

// Each tuple is [ingredient ID, quantity per serving], in the exact source-sheet order.
const recipeRows = [
  [['001',18],['002',100],['003',20],['004',15],['020',120],['021',1]],
  [['001',18],['002',100],['004',25],['020',120],['021',1]],
  [['001',18],['002',100],['007',20],['020',120],['021',1]],
  [['006',2],['005',10],['020',120],['021',1]],
  [['006',2],['008',20],['020',120],['021',1]],
  [['006',2],['009',20],['020',120],['021',1]],
  [['006',2],['010',20],['020',120],['021',1]],
  [['017',30],['007',15],['002',120],['020',120],['021',1]],
  [['017',30],['013',15],['002',120],['020',120],['021',1]],
  [['017',40],['002',120],['020',120],['021',1]],
  [['017',30],['001',18],['002',100],['020',120],['021',1]],
  [['017',30],['012',15],['002',120],['020',120],['021',1]],
  [['019',30],['002',120],['003',15],['020',120],['021',1]],
  [['018',15],['002',120],['005',15],['020',120],['021',1]],
  [['011',25],['002',120],['020',120],['021',1]],
  [['001',18],['020',150],['021',1]],
  [['001',18],['020',150],['021',1]],
  [['001',18],['002',120],['005',10],['020',120],['021',1]],
  [['001',18],['002',150],['020',120],['021',1]],
  [['001',18],['002',100],['015',20],['020',120],['021',1]],
  [['001',18],['002',100],['012',20],['020',120],['021',1]],
  [['001',18],['002',100],['013',20],['020',120],['021',1]],
  [['001',18],['002',100],['014',20],['020',120],['021',1]],
  [['001',18],['002',100],['016',20],['020',120],['021',1]],
  [['001',9]],
  [['014',10]],
]
let initialRecipesCount = 1
export const initialRecipes = recipeRows.flatMap((rows, menuIndex) => rows.map(([ingredient, quantity]) => {
  const menu = initialMenus[menuIndex]
  const item = initialIngredients.find((entry) => entry.id === `BHN-${ingredient}`)
  return { id: `RSP-${String(initialRecipesCount++).padStart(3, '0')}`, menuId: menu.id, menuName: menu.name,
    ingredientId: item.id, ingredientName: item.name, quantity, unit: item.recipeUnit }
}))

const transactionRows = [
  ['2026-09-04','008',1,'QRIS','Kasir'],['2026-09-05','023',1,'QRIS','Kasir'],['2026-09-06','019',1,'QRIS','Chatbot'],
  ['2026-09-08','017',1,'QRIS','Kasir'],['2026-09-09','011',1,'QRIS','Kasir'],['2026-09-09','008',1,'Tunai','Kasir'],
  ['2026-09-10','002',2,'QRIS','Chatbot'],['2026-09-12','022',2,'QRIS','Chatbot'],['2026-09-13','011',1,'Tunai','Chatbot'],
  ['2026-09-14','005',2,'QRIS','Chatbot'],['2026-09-14','009',1,'QRIS','Chatbot'],['2026-09-19','015',1,'Tunai','Kasir'],
  ['2026-09-20','005',1,'Tunai','Chatbot'],['2026-09-20','021',1,'Tunai','Kasir'],['2026-09-22','018',2,'QRIS','Kasir'],
  ['2026-09-23','017',2,'QRIS','Chatbot'],['2026-09-23','011',1,'Transfer','Kasir'],['2026-09-24','016',3,'QRIS','Kasir'],
  ['2026-09-27','015',1,'QRIS','Kasir'],['2026-09-27','016',1,'QRIS','Chatbot'],['2026-09-27','002',1,'Tunai','Kasir'],
  ['2026-09-28','011',3,'Transfer','Kasir'],['2026-09-29','001',1,'QRIS','Chatbot'],['2026-09-29','012',1,'Transfer','Kasir'],
  ['2026-09-30','009',1,'QRIS','Chatbot'],['2026-10-04','003',4,'QRIS','Chatbot'],['2026-10-09','002',2,'Tunai','Chatbot'],
  ['2026-10-10','015',2,'QRIS','Kasir'],['2026-10-11','004',2,'QRIS','Kasir'],['2026-10-12','022',2,'QRIS','Kasir'],
  ['2026-10-12','015',1,'Transfer','Chatbot'],['2026-10-13','009',1,'QRIS','Kasir'],['2026-10-13','015',2,'Transfer','Kasir'],
  ['2026-10-16','001',1,'Tunai','Kasir'],['2026-10-17','023',1,'QRIS','Chatbot'],['2026-10-17','011',1,'Tunai','Kasir'],
  ['2026-10-18','020',2,'QRIS','Chatbot'],['2026-10-18','002',1,'QRIS','Kasir'],['2026-10-18','011',3,'Tunai','Kasir'],
  ['2026-10-19','012',1,'Tunai','Kasir'],['2026-10-21','022',1,'QRIS','Chatbot'],['2026-10-21','015',2,'QRIS','Kasir'],
  ['2026-10-21','011',1,'Tunai','Kasir'],['2026-10-21','008',1,'Tunai','Chatbot'],['2026-10-23','009',1,'Tunai','Chatbot'],
  ['2026-10-25','014',2,'QRIS','Chatbot'],['2026-10-27','011',1,'QRIS','Chatbot'],['2026-10-30','001',1,'QRIS','Kasir'],
  ['2026-10-30','021',2,'Tunai','Chatbot'],['2026-10-30','022',3,'Tunai','Kasir'],
]
export const initialTransactions = transactionRows.map(([date, shortMenuId, quantity, paymentMethod, servedBy], index) => {
  const menu = initialMenus.find((item) => item.id === `MNU-${shortMenuId}`)
  const dateId = date.slice(2).replaceAll('-', '')
  return {
    id: `TRX-${dateId}-${String(index + 1).padStart(3, '0')}`,
    date, items: [{ menuId: menu.id, menuName: menu.name, category: menu.category, quantity, unitPrice: menu.price, total: quantity * menu.price }],
    total: quantity * menu.price, paymentMethod, servedBy, source: 'Excel',
  }
})

export const usageSummary = [
  ['BHN-001',900,'Kg',1000,150000,0.9,135000],['BHN-002',6790,'Kotak',1000,18000,6.79,122200],
  ['BHN-003',60,'Kaleng',370,13000,0.16,2100],['BHN-004',195,'Kg',1000,35000,0.2,7000],
  ['BHN-005',70,'Kg',1000,17000,0.07,1200],['BHN-006',10,'Pak',5,11000,2,22000],
  ['BHN-007',125,'Botol',750,65000,0.17,11000],['BHN-008',60,'Botol',750,65000,0.08,5200],
  ['BHN-011',225,'Botol',750,65000,0.3,19500],['BHN-012',90,'Botol',750,65000,0.12,7800],
  ['BHN-013',220,'Botol',750,90000,0.29,26100],['BHN-014',40,'Botol',750,90000,0.05,4500],
  ['BHN-015',40,'Botol',750,90000,0.05,4500],['BHN-017',630,'Kg',1000,85000,0.63,53600],
  ['BHN-018',30,'Kg',1000,180000,0.03,5400],['BHN-020',9210,'Kg',1000,3000,9.21,27600],
  ['BHN-021',75,'Pak',50,25000,1.5,37500],
].map(([ingredientId, usage, purchaseUnit, contentsPerUnit, buyPrice, purchaseQuantity, estimatedCost]) => ({
  ingredientId, ingredientName: initialIngredients.find((item) => item.id === ingredientId).name,
  recipeUnit: initialIngredients.find((item) => item.id === ingredientId).recipeUnit,
  usage, purchaseUnit, contentsPerUnit, buyPrice, purchaseQuantity, estimatedCost,
}))
