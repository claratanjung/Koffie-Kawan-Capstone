import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { createXlsxBytes } from './exportExcel.js'

test('Excel export produces a valid workbook with escaped cells and numeric values', () => {
  const archive = unzipSync(createXlsxBytes([
    ['Koffie Kawan — Laporan'],
    ['Nama', 'Nilai'],
    ['Susu & Kopi <uji>', 42000],
  ]))
  assert.ok(archive['[Content_Types].xml'])
  assert.ok(archive['xl/workbook.xml'])
  const worksheet = strFromU8(archive['xl/worksheets/sheet1.xml'])
  assert.match(worksheet, /Susu &amp; Kopi &lt;uji&gt;/)
  assert.match(worksheet, /<c r="B3" t="n"><v>42000<\/v><\/c>/)
})
