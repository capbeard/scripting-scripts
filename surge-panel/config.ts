// Surge 面板 config.ts — API 地址与密钥存取（密钥只存本机 Keychain）
export const KEYCHAIN_KEY = 'surge_panel_api_key'
export const BASE_STORAGE_KEY = 'surge_panel_api_base'
export const DEFAULT_BASE = 'http://127.0.0.1:6171'

export function getApiKey(): string {
  try {
    if (Keychain.contains(KEYCHAIN_KEY)) return (Keychain.get(KEYCHAIN_KEY) || '').trim()
  } catch {}
  return ''
}

export function setApiKey(key: string) {
  try {
    if (key.trim()) {
      Keychain.set(KEYCHAIN_KEY, key.trim(), { accessibility: 'first_unlock_this_device' })
    } else {
      Keychain.remove(KEYCHAIN_KEY)
    }
  } catch {}
}

export function getApiBase(): string {
  try {
    const v = Storage.get<string>(BASE_STORAGE_KEY, { shared: true }) || Storage.get<string>(BASE_STORAGE_KEY)
    if (v && String(v).trim()) return String(v).trim().replace(/\/+$/, '')
  } catch {}
  return DEFAULT_BASE
}

export function setApiBase(base: string) {
  const v = (base || '').trim().replace(/\/+$/, '') || DEFAULT_BASE
  try {
    Storage.set(BASE_STORAGE_KEY, v, { shared: true })
    Storage.set(BASE_STORAGE_KEY, v)
  } catch {}
}
