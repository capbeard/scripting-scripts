// 机场用量 config.ts — 三家机场订阅链接存取（只存本机 Keychain，不内置任何链接）
export type AirportId = 'cloud69' | 'niceduck' | 'flowercloud'

export const AIRPORTS: { id: AirportId; name: string }[] = [
  { id: 'cloud69', name: '69云' },
  { id: 'niceduck', name: 'NiceDuck' },
  { id: 'flowercloud', name: 'FlowerCloud' },
]

const keyOf = (id: AirportId) => 'airport_usage_sub_' + id

export function getSubUrl(id: AirportId): string {
  try {
    if (Keychain.contains(keyOf(id))) return (Keychain.get(keyOf(id)) || '').trim()
  } catch {}
  return ''
}

export function setSubUrl(id: AirportId, url: string) {
  try {
    if (url.trim()) {
      Keychain.set(keyOf(id), url.trim(), { accessibility: 'first_unlock_this_device' })
    } else {
      Keychain.remove(keyOf(id))
    }
  } catch {}
}
