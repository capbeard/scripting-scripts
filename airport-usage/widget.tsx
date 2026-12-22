// 机场用量 widget.tsx v1.0.0
// 订阅链接只存本机 Keychain；fetch 订阅地址读响应头 subscription-userinfo，失败用缓存。
import { RefreshIntent } from './app_intents'
import { AIRPORTS, AirportId, getSubUrl } from './config'
import { VStack, HStack, ZStack, Text, Image, Spacer, Capsule, Button, Widget, fetch as sFetch } from 'scripting'

const RED = '#FF3B30', ORANGE = '#FF9500', BLUE = '#0A84FF', GREEN = '#34C759'
const T1 = { light: '#1C1C1E', dark: '#FFFFFF' }
const T2 = { light: '#6E6E73', dark: '#98989F' }
const CARD = { light: '#F2F2F7', dark: '#2C2C2E' }
const CACHE_KEY = 'airport_usage_cache_v1'
const GB = 1024 * 1024 * 1024

type Info = { upload: number; download: number; total: number; expire: number; ts: number }
type Row = { id: AirportId; name: string; configured: boolean; info: Info | null; stale: boolean }

function loadCache(): Record<string, Info> {
  try {
    const raw = Storage.get<any>(CACHE_KEY, { shared: true }) || Storage.get<any>(CACHE_KEY)
    if (raw && typeof raw === 'object') return raw
  } catch {}
  return {}
}
function saveCache(c: Record<string, Info>) {
  try { Storage.set(CACHE_KEY, c, { shared: true }) } catch {}
  try { Storage.set(CACHE_KEY, c) } catch {}
}

function headerValue(res: any, name: string): string {
  try {
    const h = res?.headers
    if (!h) return ''
    if (typeof h.get === 'function') return h.get(name) || h.get(name.toLowerCase()) || ''
    return h[name] || h[name.toLowerCase()] || ''
  } catch { return '' }
}

function parseUserinfo(s: string): Info | null {
  if (!s) return null
  const get = (k: string) => {
    const m = s.match(new RegExp(k + '\\s*=\\s*(\\d+)'))
    return m ? Number(m[1]) : 0
  }
  const info: Info = { upload: get('upload'), download: get('download'), total: get('total'), expire: get('expire'), ts: Date.now() }
  if (!info.total && !info.upload && !info.download && !info.expire) return null
  return info
}

async function fetchInfo(url: string): Promise<Info | null> {
  const urls = [url]
  if (!/[?&]flag=/.test(url)) urls.push(url + (url.includes('?') ? '&' : '?') + 'flag=clash.meta')
  for (const u of urls) {
    for (const ua of ['clash.meta/v1.19.0','Surge/6.1.0','Quantumult%20X/1.0.30','sing-box/1.11.0']) {
      try {
        const res: any = await sFetch(u, {
          method: 'GET', timeout: 10, allowInsecureRequest: true,
          headers: { 'User-Agent': ua },
        } as any)
        const info = parseUserinfo(headerValue(res, 'subscription-userinfo'))
        if (info) return info
      } catch {}
    }
  }
  return null
}

function gbText(bytes: number): string {
  const g = bytes / GB
  return (g >= 100 ? g.toFixed(0) : g.toFixed(1)) + ' GB'
}
function timeStr(ts: number): string {
  const d = new Date(ts)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`
}
function expireText(expire: number): { text: string; color: string } {
  if (!expire) return { text: '到期未知', color: ORANGE }
  const expSec = expire > 1e12 ? Math.floor(expire / 1000) : expire
  if (expSec < 946684800) return { text: '到期未知', color: ORANGE }
  const days = Math.ceil((expSec * 1000 - Date.now()) / 86400000)
  if (days < 0) return { text: '已到期', color: RED }
  if (days === 0) return { text: '今天到期', color: RED }
  return { text: `剩 ${days} 天`, color: days < 7 ? RED : days < 30 ? ORANGE : GREEN }
}
function barColor(ratio: number): string {
  return ratio > 0.8 ? RED : ratio > 0.5 ? ORANGE : GREEN
}

function Bar(p: { ratio: number; width: number }) {
  const r = Math.max(0, Math.min(1, p.ratio))
  return (
    <ZStack alignment="leading">
      <Capsule fill={CARD} frame={{ width: p.width, height: 5 }} />
      <Capsule fill={barColor(r)} frame={{ width: Math.max(5, p.width * r), height: 5 }} />
    </ZStack>
  )
}

function AirportRow(p: { row: Row; barWidth: number }) {
  const { row } = p
  if (!row.configured) {
    return (
      <VStack alignment="leading" spacing={2}>
        <Text font={13} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>{row.name}</Text>
        <Text font={11} foregroundStyle={T2} lineLimit={1}>未配置，点开脚本填订阅链接</Text>
      </VStack>
    )
  }
  if (!row.info) {
    return (
      <VStack alignment="leading" spacing={2}>
        <Text font={13} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>{row.name}</Text>
        <Text font={11} foregroundStyle={ORANGE} lineLimit={1}>无用量信息（订阅开关关着或链接不对）</Text>
      </VStack>
    )
  }
  const info = row.info
  const used = info.upload + info.download
  const ratio = info.total > 0 ? used / info.total : 0
  const exp = expireText(info.expire)
  return (
    <VStack alignment="leading" spacing={2}>
      <HStack spacing={6} alignment="center">
        <Text font={13} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>{row.name}</Text>
        <Text font={11} monospacedDigit foregroundStyle={T2} lineLimit={1}>
          {gbText(used)}{info.total > 0 ? ' / ' + gbText(info.total) : ''}
        </Text>
        <Spacer />
        <Text font={11} fontWeight="semibold" foregroundStyle={exp.color} lineLimit={1}>{exp.text}</Text>
      </HStack>
      <Bar ratio={ratio} width={p.barWidth} />
      <HStack spacing={6}>
        <Text font={11} monospacedDigit foregroundStyle={T2} lineLimit={1}>
          {info.total > 0 ? '剩 ' + gbText(Math.max(0, info.total - used)) + ' · 已用 ' + Math.round(ratio * 100) + '%' : '总量未知'}
        </Text>
        <Spacer />
        {row.stale ? <Text font={11} foregroundStyle={ORANGE} lineLimit={1}>缓存 {timeStr(info.ts)}</Text> : null}
      </HStack>
    </VStack>
  )
}

async function main() {
  const cache = loadCache()
  const rows: Row[] = await Promise.all(AIRPORTS.map(async (a): Promise<Row> => {
    const url = getSubUrl(a.id)
    if (!url) return { id: a.id, name: a.name, configured: false, info: null, stale: false }
    const fresh = await fetchInfo(url)
    if (fresh) {
      cache[a.id] = fresh
      return { id: a.id, name: a.name, configured: true, info: fresh, stale: false }
    }
    const old = cache[a.id]
    return { id: a.id, name: a.name, configured: true, info: old || null, stale: !!old }
  }))
  saveCache(cache)

  const family = Widget.family
  const isSmall = family === 'systemSmall'
  const barWidth = isSmall ? 128 : 300
  const shown = isSmall ? rows.slice(0, 2) : rows

  const header = (
    <HStack spacing={6} alignment="center">
      <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>机场用量</Text>
      <Spacer />
      <Text font={11} foregroundStyle={T2} lineLimit={1}>{timeStr(Date.now())} 更新</Text>
      <Button intent={RefreshIntent} buttonStyle="plain">
        <Image systemName="arrow.clockwise" font={11} fontWeight="semibold" foregroundStyle={BLUE}
          frame={{ width: 22, height: 22 }} background={<Capsule fill={CARD} />} />
      </Button>
    </HStack>
  )

  const view = (
    <VStack alignment="leading" spacing={isSmall ? 7 : 7}
      padding={{ top: 12, bottom: 12, leading: 14, trailing: 14 }}
      frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
      {header}
      {shown.map(r => <AirportRow key={r.id} row={r} barWidth={barWidth} />)}
    </VStack>
  )

  Widget.present(view, { policy: 'after', date: new Date(Date.now() + 3600 * 1000) })
}

main().catch(e => console.log('Widget error:', e))
