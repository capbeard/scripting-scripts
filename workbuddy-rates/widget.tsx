// WorkBuddy 模型倍率 widget.tsx v1.0.0
// 数据源：飞牛每小时导出的 workbuddy-rates.json（需 Tailscale），失败用缓存。
import { RefreshIntent } from './app_intents'
import { VStack, HStack, ZStack, Text, Image, Spacer, Capsule, Button, Widget, fetch as sFetch } from 'scripting'

const RED = '#FF3B30', ORANGE = '#FF9500', BLUE = '#0A84FF', GREEN = '#34C759'
const T1 = { light: '#1C1C1E', dark: '#FFFFFF' }
const T2 = { light: '#6E6E73', dark: '#98989F' }
const CARD = { light: '#F2F2F7', dark: '#2C2C2E' }
const CACHE_KEY = 'workbuddy_rates_cache_v1'
const DATA_URL = 'http://100.91.246.79:8082/workbuddy-rates.json'
const MAX_RATE = 1.62

type Model = { id: string; name: string; rate: number; free?: boolean }
type Data = { updated: number; models: Model[] }

function loadCache(): Data | null {
  try {
    const raw = Storage.get<any>(CACHE_KEY, { shared: true }) || Storage.get<any>(CACHE_KEY)
    if (raw && Array.isArray(raw.models) && raw.models.length) return raw as Data
  } catch {}
  return null
}
function saveCache(d: Data) {
  try { Storage.set(CACHE_KEY, d, { shared: true }) } catch {}
  try { Storage.set(CACHE_KEY, d) } catch {}
}

async function fetchData(): Promise<Data | null> {
  try {
    const res = await sFetch(DATA_URL, { timeout: 8, allowInsecureRequest: true } as any)
    if (res.ok) {
      const j: any = await res.json()
      if (Array.isArray(j?.models) && j.models.length) {
        const models = j.models
          .filter((m: any) => m && typeof m.rate === 'number')
          .map((m: any) => ({ id: String(m.id ?? m.name ?? ''), name: String(m.name ?? m.id ?? ''), rate: m.rate, free: !!m.free }))
          .sort((a: Model, b: Model) => b.rate - a.rate)
        const d: Data = { updated: Number(j.updated) || Math.floor(Date.now() / 1000), models }
        saveCache(d)
        return d
      }
    }
  } catch {}
  return loadCache()
}

function timeStr(epochSec: number): string {
  const d = new Date(epochSec * 1000)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`
}
function colorOf(m: Model): string {
  if (m.free || m.rate < 0.1) return GREEN
  if (m.rate >= 1) return RED
  if (m.rate >= 0.5) return ORANGE
  return BLUE
}
function rateText(m: Model): string {
  return m.free ? '免费' : m.rate.toFixed(2)
}

function Bar(p: { m: Model; width: number }) {
  const w = p.m.free ? p.width : Math.max(4, Math.min(p.width, (p.width * p.m.rate) / MAX_RATE))
  return (
    <ZStack alignment="leading">
      <Capsule fill={CARD} frame={{ width: p.width, height: 4 }} />
      <Capsule fill={colorOf(p.m)} frame={{ width: w, height: 4 }} />
    </ZStack>
  )
}

// 大号两列行：名称+倍率一行，条在下面
function Row(p: { m: Model }) {
  return (
    <VStack alignment="leading" spacing={2} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
      <HStack spacing={4} alignment="center">
        <Text font={11.5} foregroundStyle={T1} lineLimit={1} minScaleFactor={0.7}>{p.m.name}</Text>
        <Spacer />
        <Text font={13} fontWeight="semibold" monospacedDigit foregroundStyle={colorOf(p.m)} lineLimit={1}>{rateText(p.m)}</Text>
      </HStack>
      <Bar m={p.m} width={138} />
    </VStack>
  )
}

// 中号单行：名称 + 条 + 倍率
function CompactRow(p: { m: Model }) {
  return (
    <HStack spacing={6} alignment="center">
      <Text font={11.5} foregroundStyle={T1} lineLimit={1} minScaleFactor={0.7} frame={{ width: 118, alignment: 'leading' }}>{p.m.name}</Text>
      <Bar m={p.m} width={110} />
      <Spacer />
      <Text font={13} fontWeight="semibold" monospacedDigit foregroundStyle={colorOf(p.m)} lineLimit={1}>{rateText(p.m)}</Text>
    </HStack>
  )
}

async function main() {
  const data = await fetchData()
  const family = Widget.family
  let view: any

  if (!data) {
    view = (
      <VStack alignment="leading" spacing={6} padding={{ top: 14, bottom: 10, leading: 14, trailing: 14 }}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
        <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>WorkBuddy 模型倍率</Text>
        <Text font={15} foregroundStyle={T2}>连不上飞牛（需 Tailscale）</Text>
        <Text font={11.5} foregroundStyle={T2}>确认 Tailscale 已连接后点刷新重试</Text>
      </VStack>
    )
  } else {
    const models = data.models
    const header = (
      <HStack spacing={6} alignment="center">
        <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>WorkBuddy 模型倍率</Text>
        <Spacer />
        <Text font={11} foregroundStyle={T2} lineLimit={1}>{timeStr(data.updated)} 更新</Text>
        <Button intent={RefreshIntent} buttonStyle="plain">
          <Image systemName="arrow.clockwise" font={11} fontWeight="semibold" foregroundStyle={BLUE}
            frame={{ width: 22, height: 22 }} background={<Capsule fill={CARD} />} />
        </Button>
      </HStack>
    )
    const footer = (
      <Text font={11} foregroundStyle={T2} lineLimit={1}>倍率越高耗积分越快 · 共 {models.length} 个模型</Text>
    )

    if (family === 'systemLarge') {
      const half = Math.ceil(models.length / 2)
      const left = models.slice(0, half)
      const right = models.slice(half)
      view = (
        <VStack alignment="leading" spacing={6} padding={{ top: 14, bottom: 10, leading: 14, trailing: 14 }}
          frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
          {header}
          <HStack spacing={14} alignment="top">
            <VStack alignment="leading" spacing={5} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
              {left.map(m => <Row key={m.id} m={m} />)}
            </VStack>
            <VStack alignment="leading" spacing={5} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
              {right.map(m => <Row key={m.id} m={m} />)}
            </VStack>
          </HStack>
          <Spacer />
          {footer}
        </VStack>
      )
    } else if (family === 'systemSmall') {
      const top = models.slice(0, 4)
      view = (
        <VStack alignment="leading" spacing={6} padding={{ top: 14, bottom: 10, leading: 14, trailing: 14 }}
          frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
          <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>模型倍率</Text>
          {top.map(m => (
            <HStack key={m.id} spacing={4} alignment="center">
              <Text font={11.5} foregroundStyle={T1} lineLimit={1} minScaleFactor={0.7}>{m.name}</Text>
              <Spacer />
              <Text font={13} fontWeight="semibold" monospacedDigit foregroundStyle={colorOf(m)} lineLimit={1}>{rateText(m)}</Text>
            </HStack>
          ))}
          <Spacer />
          <Text font={11} foregroundStyle={T2} lineLimit={1}>倍率越高耗积分越快</Text>
        </VStack>
      )
    } else {
      // 中号：前 8 高倍率 + 最低三名一行
      const top = models.slice(0, 8)
      const lowest = models.slice(-3).reverse()
      view = (
        <VStack alignment="leading" spacing={5} padding={{ top: 14, bottom: 10, leading: 14, trailing: 14 }}
          frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
          {header}
          {top.map(m => <CompactRow key={m.id} m={m} />)}
          <Spacer />
          <Text font={11} foregroundStyle={GREEN} lineLimit={1} minScaleFactor={0.7}>
            {`最低：${lowest.map(m => `${m.name} ${rateText(m)}`).join(' · ')}`}
          </Text>
        </VStack>
      )
    }
  }

  Widget.present(view, { policy: 'after', date: new Date(Date.now() + 3600 * 1000) })
}

main().catch(e => console.log('Widget error:', e))
