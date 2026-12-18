import test from 'node:test'
import assert from 'node:assert/strict'
import { buildApiUrl, getApiErrorMessage, resolveApiBase } from './api.js'

test('resolveApiBase accepts an origin or an API-prefixed base without duplicating the version path', () => {
  const origin = 'https://koffie-kawan-api.netlify.app'
  for (const configured of [origin, `${origin}/`, `${origin}/api`, `${origin}/api/v1/`, `${origin}/api/v1/api/v1`]) {
    assert.equal(resolveApiBase(configured), `${origin}/api/v1`)
  }
})

test('resolveApiBase does not silently fall back to the frontend origin', () => {
	assert.equal(resolveApiBase(''), '')
  assert.equal(resolveApiBase('https://backend.example.test'), 'https://backend.example.test/api/v1')
})

test('login URL joins the API base and route once', () => {
  const base = resolveApiBase('https://koffie-kawan-api.netlify.app/api/v1')
  assert.equal(buildApiUrl(base, '/auth/login'), 'https://koffie-kawan-api.netlify.app/api/v1/auth/login')
})

test('API error formatter extracts readable messages from strings and objects', () => {
  assert.equal(getApiErrorMessage({ message: 'Username atau password salah.' }), 'Username atau password salah.')
  assert.equal(getApiErrorMessage({ message: { detail: 'Akun tidak ditemukan.' } }), 'Akun tidak ditemukan.')
  assert.equal(getApiErrorMessage({ errors: { details: 'Payload tidak valid.' } }), 'Payload tidak valid.')
  assert.equal(getApiErrorMessage({ message: { unexpected: true } }), '')
})
