// 越南盾人民币汇率 widget.tsx v1.0.0
// 数据源 open.er-api.com（免费免 key，每日更新），失败用缓存。
import { RefreshIntent } from './app_intents'
import { VStack, HStack, Text, Image, Spacer, Capsule, Button, Widget, fetch as sFetch } from 'scripting'

const RED = '#DA251D', GREEN = '#34A853', BLUE = '#0A84FF', ORANGE = '#FF9500'
const T1 = { light: '#1C1C1E', dark: '#FFFFFF' }
const T2 = { light: '#6E6E73', dark: '#98989F' }
const CARD = { light: '#F2F2F7', dark: '#2C2C2E' }
const CACHE_KEY = 'vnd_cny_rate_cache_v1'

type Rate = { vndPerCny: number; usdPerCny: number; ts: number }

function loadCache(): Rate | null {
  try {
    const raw = Storage.get<any>(CACHE_KEY, { shared: true }) || Storage.get<any>(CACHE_KEY)
    if (raw && raw.vndPerCny > 0) return raw as Rate
  } catch {}
  return null
}
function saveCache(r: Rate) {
  try { Storage.set(CACHE_KEY, r, { shared: true }) } catch {}
  try { Storage.set(CACHE_KEY, r) } catch {}
}

async function fetchRate(): Promise<Rate | null> {
  try {
    const res = await sFetch('https://open.er-api.com/v6/latest/CNY', { timeout: 8 } as any)
    if (res.ok) {
      const j: any = await res.json()
      const vnd = j?.rates?.VND, usd = j?.rates?.USD
      if (vnd > 0 && usd > 0) {
        const r = { vndPerCny: vnd, usdPerCny: usd, ts: (j.time_last_update_unix || Math.floor(Date.now() / 1000)) * 1000 }
        saveCache(r)
        return r
      }
    }
  } catch {}
  try {
    const res = await sFetch('https://open.er-api.com/v6/latest/VND', { timeout: 8 } as any)
    if (res.ok) {
      const j: any = await res.json()
      const cny = j?.rates?.CNY, usd = j?.rates?.USD
      if (cny > 0 && usd > 0) {
        const r = { vndPerCny: 1 / cny, usdPerCny: usd / cny, ts: (j.time_last_update_unix || Math.floor(Date.now() / 1000)) * 1000 }
        saveCache(r)
        return r
      }
    }
  } catch {}
  return loadCache()
}

function fmt(n: number, digits = 0): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}
function timeStr(ts: number): string {
  const d = new Date(ts)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function Cell(p: { label: string; value: string; color?: string }) {
  return (
    <VStack alignment="leading" spacing={2} padding={{ top: 5, bottom: 5, leading: 10, trailing: 10 }}
      frame={{ maxWidth: 'infinity' }} background={<Capsule fill={CARD} />}>
      <Text font={11} foregroundStyle={T2} lineLimit={1} minScaleFactor={0.7}>{p.label}</Text>
      <Text font={13.5} fontWeight="semibold" monospacedDigit foregroundStyle={p.color ?? T1} lineLimit={1} minScaleFactor={0.6}>{p.value}</Text>
    </VStack>
  )
}

async function main() {
  const rate = await fetchRate()
  const family = Widget.family
  let view: any

  if (!rate) {
    view = (
      <VStack alignment="leading" spacing={6} padding={16}>
        <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>越南盾汇率</Text>
        <Text font={15} foregroundStyle={T2}>汇率获取失败</Text>
        <Text font={11.5} foregroundStyle={T2}>检查网络后点刷新重试</Text>
      </VStack>
    )
  } else {
    const vnd = rate.vndPerCny
    const cnyPer10k = 10000 / vnd
    const usdCny = 1 / rate.usdPerCny
    const usdVndWan = (vnd / rate.usdPerCny) / 10000
    const amounts = [100000, 200000, 500000, 1000000]
    const amounts2 = [2000000, 5000000, 10000000, 20000000]

    const header = (
      <HStack spacing={6} alignment="center">
        <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>越南盾汇率</Text>
        <Spacer />
        <Text font={11} foregroundStyle={T2} lineLimit={1}>{timeStr(rate.ts)} 更新</Text>
        <Button intent={RefreshIntent} buttonStyle="plain">
          <Image systemName="arrow.clockwise" font={11} fontWeight="semibold" foregroundStyle={BLUE}
            frame={{ width: 22, height: 22 }} background={<Capsule fill={CARD} />} />
        </Button>
      </HStack>
    )
    const mainLine = (
      <HStack spacing={8} alignment="bottom">
        <Text font={13} foregroundStyle={T2}>1 元 =</Text>
        <Text font={22} fontWeight="bold" monospacedDigit foregroundStyle={RED} lineLimit={1} minScaleFactor={0.6}>{fmt(Math.round(vnd))}</Text>
        <Text font={13} foregroundStyle={T2}>盾</Text>
        <Spacer />
        <Text font={13} foregroundStyle={T2}>1 万盾 =</Text>
        <Text font={18} fontWeight="bold" monospacedDigit foregroundStyle={GREEN} minScaleFactor={0.6} lineLimit={1}>{cnyPer10k.toFixed(2)}</Text>
        <Text font={13} foregroundStyle={T2}>元</Text>
      </HStack>
    )

    if (family === 'systemSmall') {
      view = (
        <VStack alignment="leading" spacing={8} padding={14}>
          {header}
          <Spacer />
          <Text font={12} foregroundStyle={T2}>1 元人民币 =</Text>
          <Text font={20} fontWeight="bold" monospacedDigit foregroundStyle={RED} lineLimit={1} minScaleFactor={0.6}>{fmt(Math.round(vnd))} 盾</Text>
          <Text font={15} monospacedDigit foregroundStyle={T1}>1 万盾 = {cnyPer10k.toFixed(2)} 元</Text>
          <Text font={11.5} foregroundStyle={T2}>100 万盾 ≈ {fmt(Math.round(1000000 / vnd))} 元</Text>
        </VStack>
      )
    } else {
      view = (
        <VStack alignment="leading" spacing={6} padding={{ top: 14, bottom: 10, leading: 14, trailing: 14 }} frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "topLeading" }}>
          {header}
          {mainLine}
          <HStack spacing={8}>
            {amounts.map(a => <Cell key={a} label={`${a / 10000}万盾`} value={`¥${fmt(Math.round(a / vnd))}`} />)}
          </HStack>
          <HStack spacing={8}>
            {amounts2.map(a => <Cell key={a} label={`${a / 10000}万盾`} value={`¥${fmt(Math.round(a / vnd))}`} />)}
          </HStack>
          <Text font={11.5} foregroundStyle={T2} lineLimit={1}>
            {`1 美元 = ${usdCny.toFixed(2)} 元 · ${usdVndWan.toFixed(1)} 万盾`}
          </Text>
        </VStack>
      )
    }
  }

  Widget.present(view, { policy: 'after', date: new Date(Date.now() + 6 * 3600 * 1000) })
}

main().catch(e => console.log('Widget error:', e))
