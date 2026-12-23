// Surge 策略组+机场 大号合并 widget.tsx v1.0.0
import { RefreshIntent } from './app_intents'
import { getApiBase, getApiKey } from './config'
import { AIRPORTS, getSubUrl } from './airport_config'
import { VStack, HStack, ZStack, Text, Image, Spacer, Capsule, Divider, Button, Widget, fetch as sFetch } from 'scripting'

const RED = '#FF3B30', ORANGE = '#FF9500', BLUE = '#0A84FF', GREEN = '#34C759'
const T1 = { light: '#1C1C1E', dark: '#FFFFFF' }
const T2 = { light: '#6E6E73', dark: '#98989F' }
const CARD = { light: '#F2F2F7', dark: '#2C2C2E' }
const GB = 1024 * 1024 * 1024
const BASE = getApiBase(), KEY = getApiKey()

async function api(path: string): Promise<any> {
  try {
    const res = await sFetch(`${BASE}${path}`, { method: 'GET', allowInsecureRequest: true, timeout: 6, headers: { 'X-Key': KEY } } as any)
    if (res.ok) return await res.json()
  } catch {}
  return null
}
function headerValue(res: any, name: string): string {
  try {
    const h = res?.headers
    if (!h) return ''
    if (typeof h.get === 'function') return h.get(name) || ''
    return h[name] || h[name.toLowerCase()] || ''
  } catch { return '' }
}
async function fetchAirport(url: string): Promise<any> {
  const urls = [url]
  if (!/[?&]flag=/.test(url)) urls.push(url + (url.includes('?') ? '&' : '?') + 'flag=clash.meta')
  for (const u of urls) for (const ua of ['clash.meta/v1.19.0', 'Surge/6.1.0']) {
    try {
      const res: any = await sFetch(u, { method: 'GET', timeout: 10, allowInsecureRequest: true, headers: { 'User-Agent': ua } } as any)
      const s = headerValue(res, 'subscription-userinfo')
      if (s) {
        const get = (k: string) => { const m = s.match(new RegExp(k + '\\s*=\\s*(\\d+)')); return m ? Number(m[1]) : 0 }
        const info = { used: get('upload') + get('download'), total: get('total'), expire: get('expire') }
        if (info.total || info.used || info.expire) return info
      }
    } catch {}
  }
  return null
}
function gb(b: number): string { const g = b / GB; return (g >= 100 ? g.toFixed(0) : g.toFixed(1)) + ' GB' }
function expireText(expire: number): { text: string; color: string } {
  if (!expire) return { text: '到期未知', color: ORANGE }
  const sec = expire > 1e12 ? Math.floor(expire / 1000) : expire
  const days = Math.ceil((sec * 1000 - Date.now()) / 86400000)
  if (days < 0) return { text: '已到期', color: RED }
  return { text: `剩 ${days} 天`, color: days < 7 ? RED : days < 30 ? ORANGE : GREEN }
}

async function main() {
  const [groupsJ, airportRows] = await Promise.all([
    api('/v1/policy_groups'),
    Promise.all(AIRPORTS.map(async a => {
      const url = getSubUrl(a.id)
      return { name: a.name, configured: !!url, info: url ? await fetchAirport(url) : null }
    })),
  ])
  const groups: any[] = Array.isArray(groupsJ?.groups) ? groupsJ.groups : []
  const shown = groups.filter(g => g.selected).slice(0, 8)
  const view = (
    <VStack alignment="leading" spacing={7} padding={{ top: 12, bottom: 8, leading: 14, trailing: 14 }}
      frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
      <HStack spacing={6} alignment="center">
        <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>Surge 策略组 · 机场</Text>
        <Spacer />
        <Button intent={RefreshIntent} buttonStyle="plain">
          <Image systemName="arrow.clockwise" font={11} fontWeight="semibold" foregroundStyle={BLUE}
            frame={{ width: 22, height: 22 }} background={<Capsule fill={CARD} />} />
        </Button>
      </HStack>
      {shown.length ? shown.map(g => (
        <HStack key={g.name} spacing={6} alignment="center">
          <Text font={12} foregroundStyle={T2} lineLimit={1}>{g.name}</Text>
          <Spacer />
          <Text font={12.5} fontWeight="semibold" foregroundStyle={T1} lineLimit={1} minScaleFactor={0.7}>{g.selected}</Text>
        </HStack>
      )) : <Text font={12.5} foregroundStyle={ORANGE}>策略组读不到（检查 Surge API 密钥）</Text>}
      <Divider />
      {airportRows.map(r => {
        if (!r.configured) return (
          <HStack key={r.name} spacing={6}><Text font={13} fontWeight="semibold" foregroundStyle={T1}>{r.name}</Text><Spacer /><Text font={11} foregroundStyle={T2}>未配置订阅链接</Text></HStack>
        )
        if (!r.info) return (
          <HStack key={r.name} spacing={6}><Text font={13} fontWeight="semibold" foregroundStyle={T1}>{r.name}</Text><Spacer /><Text font={11} foregroundStyle={ORANGE}>无用量信息</Text></HStack>
        )
        const ratio = r.info.total > 0 ? r.info.used / r.info.total : 0
        const exp = expireText(r.info.expire)
        return (
          <VStack key={r.name} alignment="leading" spacing={2}>
            <HStack spacing={6} alignment="center">
              <Text font={13} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>{r.name}</Text>
              <Text font={11} monospacedDigit foregroundStyle={T2} lineLimit={1}>{gb(r.info.used)}{r.info.total > 0 ? ' / ' + gb(r.info.total) : ''}</Text>
              <Spacer />
              <Text font={11} fontWeight="semibold" foregroundStyle={exp.color} lineLimit={1}>{exp.text}</Text>
            </HStack>
            <ZStack alignment="leading">
              <Capsule fill={CARD} frame={{ width: 310, height: 5 }} />
              <Capsule fill={ratio > 0.8 ? RED : ratio > 0.5 ? ORANGE : GREEN} frame={{ width: Math.max(5, 310 * Math.min(1, ratio)), height: 5 }} />
            </ZStack>
          </VStack>
        )
      })}
      <Spacer />
    </VStack>
  )
  Widget.present(view, { policy: 'after', date: new Date(Date.now() + 3600 * 1000) })
}
main().catch(e => console.log('Widget error:', e))
