import test from 'node:test'
import assert from 'node:assert/strict'
import { initialIngredients, initialMenus, initialRecipes } from './initialData.js'
import {
  dailyUsage, initialTransactions, materialForecast, menuPerformance, modelEvaluation, usageSummary,
} from './sourceData.js'
import { aggregateSales, getRecipeNeeds, getStockIssues, projectRecipeNeeds } from '../utils/format.js'

test('master data has complete menu, ingredient, and recipe references', () => {
  assert.equal(initialMenus.length, 26)
  assert.equal(initialIngredients.length, 21)
  assert.equal(initialRecipes.length, 112)
  assert.ok(initialMenus.every((menu) => menu.id && menu.name && menu.price > 0))
  assert.ok(initialRecipes.every((recipe) => initialMenus.some((menu) => menu.id === recipe.menuId)
    && initialIngredients.some((ingredient) => ingredient.id === recipe.ingredientId)))
  assert.ok(initialIngredients.every((ingredient) => ingredient.stock === null && ingredient.minimum === null))
})

test('the latest transaction dataset includes HPP and matches source totals', () => {
  assert.equal(initialTransactions.length, 1000)
  assert.equal(initialTransactions.reduce((sum, tx) => sum + tx.total, 0), 34999000)
  assert.equal(initialTransactions[0].id, 'TRX-260101-001')
  assert.equal(initialTransactions.at(-1).id, 'TRX-261030-004')
  assert.equal(initialTransactions[0].paymentMethod, 'QRIS')
  assert.ok(initialTransactions.every((tx) => tx.hpp > 0 && tx.grossProfit > 0 && tx.items.length === 1))
  assert.equal(aggregateSales(initialTransactions)[0].name, 'Chococinno')
  assert.equal(aggregateSales(initialTransactions)[0].quantity, 128)
  const transactionHpp = initialTransactions.reduce((sum, tx) => sum + tx.hpp, 0)
  const menuHpp = menuPerformance.reduce((sum, row) => sum + row.hpp, 0)
  assert.ok(Math.abs(transactionHpp - menuHpp) < 0.0001)
})

test('daily usage reproduces source summary and includes latest forecast and model evaluations', () => {
  assert.equal(dailyUsage.length, 303)
  assert.equal(usageSummary.length, 21)
  assert.equal(usageSummary.find((row) => row.ingredientId === 'BHN-001').usage, 16029)
  assert.equal(usageSummary.find((row) => row.ingredientId === 'BHN-001').estimatedCost, 2404350)
  assert.equal(menuPerformance.length, 26)
  assert.equal(menuPerformance[0].menuName, 'Chococinno')
  assert.equal(materialForecast.length, 21)
  assert.equal(materialForecast.find((row) => row.ingredientId === 'BHN-020').purchaseUnitsNeeded, 19)
  assert.equal(modelEvaluation.length, 84)
})

test('recipe needs add per-serving quantities across ordered portions', () => {
  const needs = getRecipeNeeds([{ menuId: 'MNU-002', quantity: 2 }], initialRecipes)
  assert.deepEqual(Object.fromEntries(needs), {
    'BHN-001': 36, 'BHN-002': 200, 'BHN-004': 50, 'BHN-020': 240, 'BHN-021': 2,
  })
})

test('checkout stock validation blocks unset, missing, and insufficient ingredient balances', () => {
  assert.deepEqual(getStockIssues(new Map([['BHN-001', 10], ['BHN-002', 5], ['BHN-003', 1]]), [
    { id: 'BHN-001', name: 'Biji Kopi', stock: null },
    { id: 'BHN-002', name: 'Susu UHT', stock: 2 },
  ]), [
    { ingredientId: 'BHN-001', name: 'Biji Kopi', reason: 'unset' },
    { ingredientId: 'BHN-002', name: 'Susu UHT', reason: 'insufficient' },
    { ingredientId: 'BHN-003', name: 'BHN-003', reason: 'missing' },
  ])
  assert.deepEqual(getStockIssues(new Map([['BHN-001', 10]]), [
    { id: 'BHN-001', name: 'Biji Kopi', stock: 5 },
  ]), [
    { ingredientId: 'BHN-001', name: 'Biji Kopi', reason: 'insufficient' },
  ])
  assert.deepEqual(getStockIssues(new Map([['BHN-001', 10]]), [
    { id: 'BHN-001', name: 'Biji Kopi', stock: 10 },
  ]), [])
})

test('30-active-day projection scales recipe usage from distinct sales days', () => {
  const projection = projectRecipeNeeds(initialTransactions, initialRecipes)
  const coffee = projection.get('BHN-001')
  const activeDays = new Set(initialTransactions.map((transaction) => transaction.date)).size
  assert.equal(coffee, Number((16029 / activeDays * 30).toFixed(1)))
})
