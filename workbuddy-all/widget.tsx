// WorkBuddy 积分+倍率 大号合并 widget.tsx v1.0.0
import { RefreshIntent } from './app_intents'
import { VStack, HStack, ZStack, Text, Image, Spacer, Capsule, Divider, Button, Widget, fetch as sFetch } from 'scripting'

const RED = '#FF3B30', ORANGE = '#FF9500', BLUE = '#0A84FF', GREEN = '#34C759'
const T1 = { light: '#1C1C1E', dark: '#FFFFFF' }
const T2 = { light: '#6E6E73', dark: '#98989F' }
const CARD = { light: '#F2F2F7', dark: '#2C2C2E' }
const RATES_URL = 'http://100.91.246.79:8082/workbuddy-rates.json'
const CREDITS_URL = 'http://100.91.246.79:8082/credits.json'
const MAX_RATE = 1.62

type Model = { id: string; name: string; rate: number; free?: boolean }

async function getJSON(url: string): Promise<any> {
  try {
    const res = await sFetch(url, { timeout: 8, allowInsecureRequest: true } as any)
    if (res.ok) return await res.json()
  } catch {}
  return null
}
function colorOf(m: Model): string {
  if (m.free || m.rate < 0.1) return GREEN
  if (m.rate >= 1) return RED
  if (m.rate >= 0.5) return ORANGE
  return BLUE
}
function Bar(p: { m: Model; width: number }) {
  const w = p.m.free ? p.width : Math.max(4, Math.min(p.width, (p.width * p.m.rate) / MAX_RATE))
  return (
    <ZStack alignment="leading">
      <Capsule fill={CARD} frame={{ width: p.width, height: 3 }} />
      <Capsule fill={colorOf(p.m)} frame={{ width: w, height: 3 }} />
    </ZStack>
  )
}
function RateRow(p: { m: Model }) {
  return (
    <VStack alignment="leading" spacing={1} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
      <HStack spacing={4} alignment="center">
        <Text font={11} foregroundStyle={T1} lineLimit={1} minScaleFactor={0.6}>{p.m.name}</Text>
        <Spacer />
        <Text font={12} fontWeight="semibold" monospacedDigit foregroundStyle={colorOf(p.m)} lineLimit={1}>{p.m.free ? '免费' : p.m.rate.toFixed(2)}</Text>
      </HStack>
      <Bar m={p.m} width={128} />
    </VStack>
  )
}

async function main() {
  const [ratesJ, creditsJ] = await Promise.all([getJSON(RATES_URL), getJSON(CREDITS_URL)])
  const models: Model[] = Array.isArray(ratesJ?.models)
    ? ratesJ.models.filter((m: any) => m && typeof m.rate === 'number')
        .map((m: any) => ({ id: String(m.id ?? m.name ?? ''), name: String(m.name ?? m.id ?? ''), rate: m.rate, free: !!m.free }))
        .sort((a: Model, b: Model) => b.rate - a.rate)
    : []
  const wins: any[] = Array.isArray(creditsJ?.windows) ? creditsJ.windows : []
  const total = wins.find(w => /total/i.test(w.name)) || wins[0]
  let creditsView: any = <Text font={13} foregroundStyle={T2}>积分连不上飞牛（需 Tailscale）</Text>
  if (total) {
    const limit = Number(total.limit) || 0
    const used = Number(total.amount) || 0
    const remain = Math.max(0, limit - used)
    const reset = total.resetsAt ? new Date(total.resetsAt) : null
    const days = reset ? Math.max(0, (reset.getTime() - Date.now()) / 86400000) : 0
    const perDay = days > 0 ? Math.ceil(remain / days) : remain
    const pct = limit > 0 ? remain / limit : 0
    const warn = pct > 0.8 ? RED : pct > 0.5 ? ORANGE : GREEN
    creditsView = (
      <VStack alignment="leading" spacing={3}>
        <HStack spacing={6} alignment="bottom">
          <Text font={30} fontWeight="bold" monospacedDigit foregroundStyle={T1} lineLimit={1}>{Math.round(remain).toLocaleString()}</Text>
          <Text font={12} foregroundStyle={T2} lineLimit={1}>{`/ ${Math.round(limit).toLocaleString()} 分`}</Text>
          <Spacer />
          <Text font={12} foregroundStyle={warn} lineLimit={1}>{reset ? `${reset.getMonth() + 1}月${reset.getDate()}日到期 · 还剩 ${days < 1 ? '不到1' : Math.ceil(days)} 天` : ''}</Text>
        </HStack>
        <ZStack alignment="leading">
          <Capsule fill={CARD} frame={{ width: 310, height: 6 }} />
          <Capsule fill={warn} frame={{ width: Math.max(6, 310 * pct), height: 6 }} />
        </ZStack>
        <Text font={11.5} foregroundStyle={T2} lineLimit={1}>{`已用 ${Math.round(used)} · 每天需消耗 ${perDay} 分才能用完`}</Text>
      </VStack>
    )
  }
  const half = Math.ceil(models.length / 2)
  const view = (
    <VStack alignment="leading" spacing={9} padding={{ top: 12, bottom: 8, leading: 14, trailing: 14 }}
      frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
      <HStack spacing={6} alignment="center">
        <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>WorkBuddy 积分 · 倍率</Text>
        <Spacer />
        <Button intent={RefreshIntent} buttonStyle="plain">
          <Image systemName="arrow.clockwise" font={11} fontWeight="semibold" foregroundStyle={BLUE}
            frame={{ width: 22, height: 22 }} background={<Capsule fill={CARD} />} />
        </Button>
      </HStack>
      {creditsView}
      <Divider />
      {models.length ? (
        <HStack spacing={12} alignment="top">
          <VStack alignment="leading" spacing={3} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
            {models.slice(0, half).map(m => <RateRow key={m.id} m={m} />)}
          </VStack>
          <VStack alignment="leading" spacing={3} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
            {models.slice(half).map(m => <RateRow key={m.id} m={m} />)}
          </VStack>
        </HStack>
      ) : <Text font={13} foregroundStyle={T2}>倍率连不上飞牛（需 Tailscale）</Text>}
      <Spacer />
    </VStack>
  )
  Widget.present(view, { policy: 'after', date: new Date(Date.now() + 3600 * 1000) })
}
main().catch(e => console.log('Widget error:', e))
