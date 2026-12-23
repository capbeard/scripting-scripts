// WorkBuddy 积分 widget.tsx v1.0.0
// 数据源：飞牛每小时导出的 credits.json（需 Tailscale），失败用缓存。
// amount = 已用（可能缺失，按 0），limit = 总量，resetsAt = 过期时间（UTC）。
import { RefreshIntent } from './app_intents'
import { VStack, HStack, ZStack, Text, Image, Spacer, Capsule, Button, Widget, fetch as sFetch } from 'scripting'

const RED = '#FF3B30', ORANGE = '#FF9500', BLUE = '#0A84FF', GREEN = '#34C759'
const T1 = { light: '#1C1C1E', dark: '#FFFFFF' }
const T2 = { light: '#6E6E73', dark: '#98989F' }
const CARD = { light: '#F2F2F7', dark: '#2C2C2E' }
const CACHE_KEY = 'workbuddy_credits_cache_v1'
const DATA_URL = 'http://100.91.246.79:8082/credits.json'

type Win = { name: string; used: number; limit: number; resetsAt: string | null }
type Data = { updated: number; windows: Win[] }

function loadCache(): Data | null {
  try {
    const raw = Storage.get<any>(CACHE_KEY, { shared: true }) || Storage.get<any>(CACHE_KEY)
    if (raw && Array.isArray(raw.windows) && raw.windows.length) return raw as Data
  } catch {}
  return null
}
function saveCache(d: Data) {
  try { Storage.set(CACHE_KEY, d, { shared: true }) } catch {}
  try { Storage.set(CACHE_KEY, d) } catch {}
}

async function fetchData(): Promise<{ data: Data | null; fromCache: boolean }> {
  try {
    const res = await sFetch(DATA_URL, { timeout: 8, allowInsecureRequest: true } as any)
    if (res.ok) {
      const j: any = await res.json()
      if (Array.isArray(j?.windows) && j.windows.length) {
        const windows: Win[] = j.windows
          .filter((w: any) => w && typeof w.limit === 'number')
          .map((w: any) => ({
            name: String(w.name ?? ''),
            used: typeof w.amount === 'number' ? w.amount : 0,
            limit: w.limit,
            resetsAt: typeof w.resetsAt === 'string' ? w.resetsAt : null,
          }))
        if (windows.length) {
          const d: Data = { updated: Math.floor(Date.now() / 1000), windows }
          saveCache(d)
          return { data: d, fromCache: false }
        }
      }
    }
  } catch {}
  return { data: loadCache(), fromCache: true }
}

function timeStr(epochSec: number): string {
  const d = new Date(epochSec * 1000)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`
}
const remain = (w: Win) => Math.max(0, w.limit - w.used)
const usedPct = (w: Win) => (w.limit > 0 ? Math.min(1, Math.max(0, w.used / w.limit)) : 0)
// 怕浪费：剩余占比越高越警示
function remainColor(w: Win): string {
  const r = w.limit > 0 ? remain(w) / w.limit : 0
  if (r > 0.8) return RED
  if (r > 0.5) return ORANGE
  return GREEN
}

function Bar(p: { w: Win; width: number }) {
  const fillW = Math.max(4, Math.min(p.width, p.width * usedPct(p.w)))
  return (
    <ZStack alignment="leading">
      <Capsule fill={CARD} frame={{ width: p.width, height: 6 }} />
      <Capsule fill={remainColor(p.w)} frame={{ width: fillW, height: 6 }} />
    </ZStack>
  )
}

async function main() {
  const { data, fromCache } = await fetchData()
  const family = Widget.family
  let view: any

  const pad = { top: 14, bottom: 10, leading: 14, trailing: 14 }
  const frame = { maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' } as any

  if (!data) {
    view = (
      <VStack alignment="leading" spacing={6} padding={pad} frame={frame}>
        <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>WorkBuddy 积分</Text>
        <Text font={15} foregroundStyle={T2}>连不上飞牛（需 Tailscale）</Text>
        <Text font={11.5} foregroundStyle={T2}>确认 Tailscale 已连接后点刷新重试</Text>
      </VStack>
    )
  } else {
    const total = data.windows.find(w => /total/i.test(w.name)) || data.windows[0]
    const parts = data.windows.filter(w => w !== total)
    const rem = remain(total)
    const resetMs = total.resetsAt ? Date.parse(total.resetsAt) : NaN
    const now = Date.now()
    const expired = !isNaN(resetMs) && resetMs <= now
    const daysLeft = isNaN(resetMs) ? null : Math.max(0, (resetMs - now) / 86400000)
    const perDay = daysLeft && daysLeft > 0 ? rem / daysLeft : rem
    const resetDate = isNaN(resetMs) ? null : new Date(resetMs)
    const color = remainColor(total)

    const header = (
      <HStack spacing={6} alignment="center">
        <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>WorkBuddy 积分</Text>
        <Spacer />
        {fromCache ? <Text font={11} foregroundStyle={ORANGE} lineLimit={1}>缓存 {timeStr(data.updated)}</Text> : null}
        <Button intent={RefreshIntent} buttonStyle="plain">
          <Image systemName="arrow.clockwise" font={11} fontWeight="semibold" foregroundStyle={BLUE}
            frame={{ width: 22, height: 22 }} background={<Capsule fill={CARD} />} />
        </Button>
      </HStack>
    )

    const bigRemain = (
      <HStack spacing={6} alignment="lastTextBaseline">
        <Text font={11.5} foregroundStyle={T2} lineLimit={1}>剩余</Text>
        <Text font={30} fontWeight="bold" monospacedDigit foregroundStyle={color} lineLimit={1} minScaleFactor={0.6}>
          {String(Math.round(rem))}
        </Text>
        <Text font={13} foregroundStyle={T2} lineLimit={1}>/ {Math.round(total.limit)}</Text>
      </HStack>
    )

    const expireLine = expired ? (
      <Text font={13} fontWeight="semibold" foregroundStyle={RED} lineLimit={1}>已过期/已重置</Text>
    ) : resetDate && daysLeft !== null ? (
      <Text font={13} foregroundStyle={T1} lineLimit={1} minScaleFactor={0.8}>
        {`${resetDate.getMonth() + 1}月${resetDate.getDate()}日到期 · 还剩 ${daysLeft < 1 ? '不到 1' : Math.ceil(daysLeft)} 天`}
      </Text>
    ) : (
      <Text font={13} foregroundStyle={T2} lineLimit={1}>到期时间未知</Text>
    )

    const perDayLine = expired ? null : (
      <HStack spacing={6} alignment="center">
        <Text font={11.5} foregroundStyle={T2} lineLimit={1}>每天需消耗</Text>
        <Text font={17} fontWeight="bold" monospacedDigit foregroundStyle={color} lineLimit={1}>
          {String(Math.round(perDay))}
        </Text>
        <Text font={11.5} foregroundStyle={T2} lineLimit={1}>分才能用完</Text>
      </HStack>
    )

    const partsLine = parts.length ? (
      <Text font={11.5} foregroundStyle={T2} lineLimit={1} minScaleFactor={0.7}>
        {parts.map(w => `${w.name} 剩 ${Math.round(remain(w))}`).join(' · ')}
      </Text>
    ) : null

    if (family === 'systemSmall') {
      view = (
        <VStack alignment="leading" spacing={5} padding={pad} frame={frame}>
          <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>WorkBuddy 积分</Text>
          <HStack spacing={4} alignment="lastTextBaseline">
            <Text font={11.5} foregroundStyle={T2} lineLimit={1}>剩余</Text>
            <Text font={26} fontWeight="bold" monospacedDigit foregroundStyle={color} lineLimit={1} minScaleFactor={0.6}>
              {String(Math.round(rem))}
            </Text>
          </HStack>
          {expired ? (
            <Text font={13} fontWeight="semibold" foregroundStyle={RED} lineLimit={1}>已过期/已重置</Text>
          ) : daysLeft !== null ? (
            <Text font={13} foregroundStyle={T1} lineLimit={1}>还剩 {daysLeft < 1 ? '不到 1' : Math.ceil(daysLeft)} 天到期</Text>
          ) : null}
          {!expired ? (
            <Text font={11.5} foregroundStyle={T2} lineLimit={1} minScaleFactor={0.8}>
              {`每天需消耗 ${Math.round(perDay)} 分`}
            </Text>
          ) : null}
          <Spacer />
          {fromCache ? <Text font={11} foregroundStyle={ORANGE} lineLimit={1}>缓存 {timeStr(data.updated)}</Text> : null}
        </VStack>
      )
    } else if (family === 'systemLarge') {
      const advice = expired
        ? '已重置，按新周期正常用'
        : daysLeft !== null && daysLeft < 3
          ? '建议 kimi-k3-1（倍率 1.62）加速消耗'
          : daysLeft !== null && daysLeft <= 7
            ? '建议 deep-model（倍率 1.0）主力消耗'
            : '建议 deepseek-v4.1-flash（倍率 0.11）日常用'
      view = (
        <VStack alignment="leading" spacing={7} padding={pad} frame={frame}>
          {header}
          {bigRemain}
          <Bar w={total} width={300} />
          <Text font={11.5} foregroundStyle={T2} lineLimit={1}>
            {`已用 ${Math.round(total.used)} · 已用 ${Math.round(usedPct(total) * 100)}%`}
          </Text>
          {expireLine}
          {perDayLine}
          <Spacer />
          {parts.map(w => (
            <VStack key={w.name} alignment="leading" spacing={3}>
              <HStack spacing={6} alignment="center">
                <Text font={11.5} foregroundStyle={T1} lineLimit={1}>{w.name}</Text>
                <Spacer />
                <Text font={13} monospacedDigit foregroundStyle={T2} lineLimit={1}>
                  {`剩 ${Math.round(remain(w))} / ${Math.round(w.limit)}`}
                </Text>
              </HStack>
              <Bar w={w} width={300} />
            </VStack>
          ))}
          <Text font={12.5} foregroundStyle={BLUE} lineLimit={1} minScaleFactor={0.7}>{advice}</Text>
          <Text font={11} foregroundStyle={T2} lineLimit={1} minScaleFactor={0.7}>
            {`倍率以倍率小组件为准 · ${timeStr(data.updated)} 更新${fromCache ? '（缓存）' : ''}`}
          </Text>
        </VStack>
      )
    } else {
      // 中号
      view = (
        <VStack alignment="leading" spacing={5} padding={pad} frame={frame}>
          {header}
          {bigRemain}
          <Bar w={total} width={300} />
          {expireLine}
          {perDayLine}
          <Spacer />
          {partsLine}
        </VStack>
      )
    }
  }

  Widget.present(view, { policy: 'after', date: new Date(Date.now() + 3600 * 1000) })
}

main().catch(e => console.log('Widget error:', e))
