import { api, ApiError } from './api.js'

function sessionId() {
  let id = localStorage.getItem('kk_ai_session')
  if (!id) {
    id = globalThis.crypto?.randomUUID?.() || `session-${Date.now()}`
    localStorage.setItem('kk_ai_session', id)
  }
  return id
}

export async function askAssistant(message) {
  let data
  try {
    data = await api.aiInference({ task: 'chat', payload: { message, session_id: sessionId() } })
  } catch (error) {
    if (error instanceof ApiError && error.status === 502) {
      throw new ApiError('Asisten AI sedang tidak tersedia. Coba lagi beberapa saat.', 502)
    }
    if (error instanceof ApiError && error.status === 403) {
      throw new ApiError('Asisten AI hanya dapat diakses oleh Pemilik.', 403)
    }
    throw error
  }
  const result = data?.result
  if (!data?.success || !result?.reply) throw new ApiError(data?.error || 'Asisten AI tidak memberi jawaban.', 500)
  if (result.intent === 'pesan_menu' || result.order_draft) {
    throw new ApiError('Asisten hanya untuk analisis. Gunakan halaman Buat pesanan untuk mencatat transaksi.', 422)
  }
  return { text: result.reply, intent: result.intent, fallback: Boolean(result.fallback_used), sources: result.sources || [] }
}
