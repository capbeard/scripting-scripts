// Surge 面板 widget.tsx v1.0.0
// 基于群内 Loon Panel（Scripting 小组件）移植：布局配色保留，数据源换 Surge HTTP API。
import { RefreshIntent } from './app_intents'
import { getApiBase, getApiKey } from './config'
import { VStack, HStack, ZStack, Text, Image, Spacer, Capsule, RoundedRectangle, Link, Button, Path, Script, Widget, fetch as sFetch } from 'scripting'

const GREEN = '#34A853', ORANGE = '#FF9500', BLUE = '#0A84FF', RED = '#FF3B30'
const T1 = { light: '#1C1C1E', dark: '#FFFFFF' }
const T2 = { light: '#6E6E73', dark: '#98989F' }
const CARD = { light: '#F2F2F7', dark: '#2C2C2E' }
// iOS Network Extension 内存上限常见约 50MB，Surge 不提供上限值，百分比按此估算。
const MEM_LIMIT = 50 * 1024 * 1024
const REGION: Record<string, string> = { SG: '🇸🇬 新加坡', HK: '🇭🇰 香港', TW: '🇹🇼 台湾', JP: '🇯🇵 日本', KR: '🇰🇷 韩国', US: '🇺🇸 美国', CN: '🇨🇳 中国', VN: '🇻🇳 越南', GB: '🇬🇧 英国', DE: '🇩🇪 德国', AU: '🇦🇺 澳大利亚', NL: '🇳🇱 荷兰', FR: '🇫🇷 法国', CA: '🇨🇦 加拿大', IN: '🇮🇳 印度', TH: '🇹🇭 泰国', MY: '🇲🇾 马来西亚', PH: '🇵🇭 菲律宾', ID: '🇮🇩 印度尼西亚' }

function flagOf(cc?: string): string {
  if (!cc || cc.length !== 2) return ''
  return String.fromCodePoint(...[...cc.toUpperCase()].map(c => 0x1f1a5 + c.charCodeAt(0)))
}
function shortNode(sel?: string): string {
  if (!sel) return '—'
  const clean = sel.replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '').split('|')[0].trim()
  return clean.length > 9 ? clean.slice(0, 9) + '…' : clean
}
function fmtBytes(n?: number): string {
  if (n === undefined || !Number.isFinite(n) || n < 0) return '—'
  if (n === 0) return '0 B'
  const u = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.max(0, Math.min(u.length - 1, Math.floor(Math.log(n) / Math.log(1024))))
  return `${i === 0 ? Math.round(n) : (n / 1024 ** i).toFixed(1)} ${u[i]}`
}
function num(v: any): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}

const BASE = getApiBase()
const KEY = getApiKey()

async function api(path: string): Promise<any> {
  const res = await sFetch(`${BASE}${path}`, {
    method: 'GET', allowInsecureRequest: true, timeout: 6,
    headers: { 'X-Key': KEY, 'Accept': 'application/json' },
  } as any)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
async function apiText(path: string): Promise<string> {
  const res = await sFetch(`${BASE}${path}`, {
    method: 'GET', allowInsecureRequest: true, timeout: 6,
    headers: { 'X-Key': KEY },
  } as any)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}
function metric(text: string, name: string): number | undefined {
  const m = new RegExp(`^${name}(?:\\{[^}]*\\})?\\s+([0-9.eE+-]+)`, 'm').exec(text)
  if (!m) return undefined
  const v = Number(m[1])
  return Number.isFinite(v) ? v : undefined
}
/** 从活跃连接里宽松找出现最多的非直连 policy 名（结构未实测，防御性解析）。 */
function exitNodeOf(data: any): string | undefined {
  const list: any[] = Array.isArray(data) ? data
    : Array.isArray(data?.requests) ? data.requests
    : Array.isArray(data?.active) ? data.active
    : Array.isArray(data?.connections) ? data.connections : []
  const count = new Map<string, number>()
  const visit = (o: any, depth: number) => {
    if (!o || typeof o !== 'object' || depth > 3) return
    for (const [k, v] of Object.entries(o)) {
      if (/^(policy|policyName|connector|outbound|proxy)$/i.test(k) && typeof v === 'string') {
        const name = v.trim()
        if (name && !/^(DIRECT|REJECT|REJECT-DROP|REJECT-TINYGIF|QUIC-BLOCK|PASS|COMPATIBLE)$/i.test(name)) count.set(name, (count.get(name) || 0) + 1)
      } else if (v && typeof v === 'object') visit(v, depth + 1)
    }
  }
  for (const item of list) visit(item, 0)
  let best: string | undefined, bestN = 0
  for (const [name, n] of count) if (n > bestN) { best = name; bestN = n }
  return best
}
/** policy_groups 兜底：宽松找第一个有 selected/now 的组。 */
function groupNodeOf(data: any): string | undefined {
  const list: any[] = Array.isArray(data) ? data
    : Array.isArray(data?.groups) ? data.groups
    : Array.isArray(data?.policy_groups) ? data.policy_groups
    : data && typeof data === 'object' ? Object.values(data) : []
  for (const g of list) {
    if (!g || typeof g !== 'object') continue
    const sel = g.selected ?? g.now ?? g.current ?? g.selection
    if (typeof sel === 'string' && sel.trim() && !/^(DIRECT|REJECT|REJECT-DROP|REJECT-TINYGIF|QUIC-BLOCK|PASS|COMPATIBLE)$/i.test(sel.trim())) return sel.trim()
  }
  return undefined
}
async function probe(url: string): Promise<boolean> {
  try {
    const res = await sFetch(url, { method: 'GET', timeout: 6 } as any)
    return res.status < 500
  } catch { return false }
}
async function exitRegion(): Promise<string> {
  try {
    const r1 = await sFetch('https://api.ipify.org?format=json', { timeout: 6 } as any)
    const ip = (await r1.json())?.ip
    if (!ip) return '—'
    const r2 = await sFetch(`https://ipwho.is/${ip}?lang=zh-CN&fields=country_code,country`, { timeout: 6 } as any)
    const j = await r2.json()
    const cc = String(j?.country_code || '').toUpperCase()
    if (REGION[cc]) return REGION[cc]
    const name = String(j?.country || '').trim()
    return name ? `${flagOf(cc)} ${name}`.trim() : '—'
  } catch { return '—' }
}
async function delayMs(): Promise<string> {
  try {
    const t0 = Date.now()
    const res = await sFetch('https://cp.cloudflare.com/generate_204', { timeout: 6 } as any)
    if (res.status >= 500) return '—'
    return `${Date.now() - t0} ms`
  } catch { return '—' }
}

function Cell(p: { icon: string; label: string; value: string; sub?: string; color?: string; fontSize?: number }) {
  return (
    <VStack alignment="leading" spacing={3} padding={{ horizontal: 8, vertical: 5 }}
      frame={{ maxWidth: 'infinity', alignment: 'leading' }}
      background={<RoundedRectangle cornerRadius={12} style="continuous" fill={CARD} />}>
      <HStack spacing={3}>
        <Image systemName={p.icon} font={11} foregroundStyle={p.color ?? BLUE} frame={{ width: 14, alignment: 'center' }} />
        <Text font={11.5} foregroundStyle={T2} lineLimit={1} minScaleFactor={0.65}>{p.label}</Text>
      </HStack>
      <Text font={p.fontSize ?? 15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1} minScaleFactor={0.55}>{p.value}</Text>
      {p.sub ? <Text font={9} foregroundStyle={T2} lineLimit={1}>{p.sub}</Text> : null}
    </VStack>
  )
}
function Traffic(p: { icon: string; label: string; value: string; color: string }) {
  return (
    <VStack alignment="leading" spacing={2} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
      <HStack spacing={5}>
        <Image systemName={p.icon} font={12} foregroundStyle={p.color} />
        <Text font={11.5} foregroundStyle={T2} lineLimit={1}>{p.label}</Text>
      </HStack>
      <Text font={20} fontWeight="bold" monospacedDigit foregroundStyle={T1} lineLimit={1} minScaleFactor={0.6}>{p.value}</Text>
    </VStack>
  )
}
function Memory(p: { used?: number; ratio?: number }) {
  const pct = p.ratio === undefined ? undefined : Math.max(0, Math.min(1, p.ratio))
  const color = pct === undefined ? BLUE : pct > 0.85 ? RED : pct > 0.65 ? ORANGE : BLUE
  return (
    <VStack alignment="leading" spacing={2} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
      <HStack spacing={5}>
        <Image systemName="memorychip" font={12} foregroundStyle={color} />
        <Text font={11.5} foregroundStyle={T2} lineLimit={1}>内存{pct === undefined ? '' : ` ${Math.round(pct * 100)}%`}</Text>
      </HStack>
      <Text font={20} fontWeight="bold" monospacedDigit foregroundStyle={T1} lineLimit={1} minScaleFactor={0.6}>{fmtBytes(p.used)}</Text>
      <ZStack alignment="leading">
        <Capsule fill={CARD} frame={{ width: 72, height: 4 }} />
        {pct === undefined ? null : <Capsule fill={color} frame={{ width: Math.max(4, 72 * pct), height: 4 }} />}
      </ZStack>
    </VStack>
  )
}

async function main() {
  const time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })

  if (!KEY) {
    const view = (
      <VStack alignment="leading" spacing={6} padding={{ top: 10, horizontal: 14, bottom: 10 }}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
        <HStack spacing={6}>
          <Image systemName="waveform.path.ecg" font={15} foregroundStyle={BLUE} />
          <Text font={17} fontWeight="semibold" foregroundStyle={T1}>Surge</Text>
        </HStack>
        <Text font={12} foregroundStyle={T2}>点开脚本填密钥</Text>
        <Text font={10} foregroundStyle={T2}>在 Scripting 里运行「Surge 面板」，填 Surge HTTP API 密钥后刷新小组件。</Text>
      </VStack>
    )
    Widget.present(view, { policy: 'after', date: new Date(Date.now() + 15 * 60_000) })
    return
  }

  let mode = '未知', ok = false
  let down: number | undefined, up: number | undefined
  let active: number | undefined, dnsCache: number | undefined
  let memUsed: number | undefined, memRatio: number | undefined
  let exitNode: string | undefined

  const [outbound, traffic, metrics, activeReqs, delay, region, aiOk, ytOk, disneyOk, spotifyOk] = await Promise.all([
    api('/v1/outbound').catch(() => null),
    api('/v1/traffic').catch(() => null),
    apiText('/v1/metrics').catch(() => ''),
    api('/v1/requests/active').catch(() => null),
    delayMs(),
    exitRegion(),
    probe('https://chatgpt.com'),
    probe('https://www.youtube.com'),
    probe('https://www.disneyplus.com'),
    probe('https://open.spotify.com'),
  ])

  if (outbound && typeof outbound.mode === 'string') {
    ok = true
    mode = outbound.mode === 'rule' ? '规则分流' : outbound.mode === 'global' ? '全局代理' : outbound.mode === 'direct' ? '全部直连' : outbound.mode
  } else {
    mode = '连不上 Surge'
  }

  const ifaces = traffic?.interface
  if (ifaces && typeof ifaces === 'object') {
    let d = 0, u = 0, seen = false
    for (const [name, v] of Object.entries<any>(ifaces)) {
      if (name === 'lo0') continue
      const i = num(v?.in), o = num(v?.out)
      if (i !== undefined) { d += i; seen = true }
      if (o !== undefined) { u += o; seen = true }
    }
    if (seen) { down = d; up = u }
  }

  if (metrics) {
    memUsed = metric(metrics, 'surge_memory_bytes')
    if (memUsed !== undefined) memRatio = memUsed / MEM_LIMIT
    active = metric(metrics, 'surge_active_requests')
    dnsCache = metric(metrics, 'surge_dns_cache_entries')
  }

  // 累计流量直连占主导（默认直连配置）时出口显示 DIRECT，不拿次要代理/拒绝策略误报
  let directBytes = 0, proxyBytes = 0
  const connector = traffic?.connector
  if (connector && typeof connector === 'object') {
    for (const [name, v] of Object.entries<any>(connector)) {
      const bytes = (num(v?.in) ?? 0) + (num(v?.out) ?? 0)
      if (/^DIRECT$/i.test(name)) directBytes += bytes
      else if (!/^(REJECT|REJECT-DROP|REJECT-TINYGIF|QUIC-BLOCK|PASS|COMPATIBLE)$/i.test(name)) proxyBytes += bytes
    }
  }
  if (directBytes > 0 && directBytes >= proxyBytes) {
    exitNode = 'DIRECT 直连'
  } else {
    exitNode = exitNodeOf(activeReqs)
    if (!exitNode && ok) {
      exitNode = groupNodeOf(await api('/v1/policy_groups').catch(() => null))
    }
    if (!exitNode && ok) exitNode = 'DIRECT 直连'
  }

  const header = (
    <HStack spacing={6}>
      <ZStack frame={{ width: 20, height: 20 }} alignment="center">
        <RoundedRectangle cornerRadius={6} style="continuous" fill={BLUE} frame={{ width: 20, height: 20 }} />
        <Image systemName="waveform.path.ecg" font={11} fontWeight="semibold" foregroundStyle="#FFFFFF" />
      </ZStack>
      <Text font={17} fontWeight="semibold" foregroundStyle={T1}>Surge</Text>
      <Image systemName="circle.fill" font={6} foregroundStyle={ok ? GREEN : ORANGE} />
      <Spacer minLength={0} />
      <HStack spacing={5}>
        <Text font={11} foregroundStyle={T2} lineLimit={1}>{time} 更新</Text>
        <Button intent={RefreshIntent(undefined)} buttonStyle="plain">
          <Image systemName="arrow.clockwise" font={9} fontWeight="semibold" foregroundStyle={BLUE} frame={{ width: 18, height: 18 }} background={<Capsule fill={CARD} />} />
        </Button>
      </HStack>
      <Spacer minLength={0} />
      <Link url="surge://">
        <HStack spacing={4} padding={{ horizontal: 8, vertical: 3 }} background={<Capsule fill={BLUE} />}>
          <Image systemName="arrow.triangle.branch" font={9} foregroundStyle="#FFFFFF" />
          <Text font={11} fontWeight="semibold" foregroundStyle="#FFFFFF" lineLimit={1}>{mode}</Text>
          <Image systemName="chevron.right" font={8} foregroundStyle="#FFFFFF" />
        </HStack>
      </Link>
    </HStack>
  )
  const trafficRow = (
    <HStack spacing={14} padding={{ horizontal: 4 }}>
      <Traffic icon="arrow.down.circle.fill" label="累计下载" value={fmtBytes(down)} color={GREEN} />
      <Traffic icon="arrow.up.circle.fill" label="累计上传" value={fmtBytes(up)} color={ORANGE} />
      <Memory used={memUsed} ratio={memRatio} />
    </HStack>
  )
  const cards = (
    <HStack spacing={10}>
      <Cell icon="globe" label="出口" value={shortNode(exitNode)} fontSize={12} color={GREEN} />
      <Cell icon="network" label="DNS 缓存" value={dnsCache === undefined ? '—' : String(Math.round(dnsCache))} />
      <Cell icon="link" label="活跃连接" value={active === undefined ? '—' : String(Math.round(active))} />
      <Cell icon="bolt.fill" label="节点延迟" value={delay} color={GREEN} />
    </HStack>
  )
  // 地区为主出口地区（非逐服务实测）；服务不可达时显示「未达」。
  const iconCard = (file: string, reachable: boolean) => (
    <VStack alignment="leading" spacing={3} padding={{ horizontal: 8, vertical: 5 }}
      frame={{ maxWidth: 'infinity', alignment: 'leading' }}
      background={<RoundedRectangle cornerRadius={14} style="continuous" fill={CARD} />}>
      <Image filePath={Path.join(Script.directory, 'assets', file)} resizable frame={{ width: 15, height: 15 }} clipShape={{ type: 'rect', cornerRadius: 5 }} />
      <Text font={12.5} fontWeight="semibold" foregroundStyle={reachable ? T1 : T2} lineLimit={1} minScaleFactor={0.7}>{reachable ? region : '未达'}</Text>
    </VStack>
  )
  const iconRow = (
    <HStack spacing={10}>{iconCard('AI.png', aiOk)}{iconCard('YouTube.png', ytOk)}{iconCard('Disney.png', disneyOk)}{iconCard('Spotify.png', spotifyOk)}</HStack>
  )
  const fam = Widget.family
  let view
  if (fam === 'systemSmall') {
    view = <VStack alignment="leading" spacing={6} padding={{ top: 10, horizontal: 14, bottom: 10 }} frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>{header}{trafficRow}</VStack>
  } else {
    view = <VStack alignment="leading" spacing={6} padding={{ top: 10, horizontal: 14, bottom: 10 }} frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>{header}{trafficRow}{cards}{iconRow}</VStack>
  }
  Widget.present(view, { policy: 'after', date: new Date(Date.now() + 15 * 60_000) })
}
void main()
