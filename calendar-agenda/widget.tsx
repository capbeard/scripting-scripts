// 日历行程 widget.tsx v1.0.0
// 数据来自 iOS 日历（CalendarEvent.getAll），字段全部防御性读取。
import { RefreshIntent } from './app_intents'
import { Button, CalendarEvent, Circle, HStack, Image, Spacer, Capsule, Text, VStack, Widget } from 'scripting'

const BLUE = '#0A84FF', GREEN = '#34C759', ORANGE = '#FF9500'
const T1 = { light: '#1C1C1E', dark: '#FFFFFF' }
const T2 = { light: '#6E6E73', dark: '#98989F' }
const CARD = { light: '#F2F2F7', dark: '#2C2C2E' }
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

type Ev = { title: string; start: Date; end: Date; allDay: boolean; location: string }

function toDate(v: any): Date | null {
  if (!v && v !== 0) return null
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v
  if (typeof v === 'number' && v > 0) {
    const d = new Date(v > 1e12 ? v : v * 1000)
    return isNaN(d.getTime()) ? null : d
  }
  if (typeof v === 'string' && v) {
    const d = new Date(v)
    return isNaN(d.getTime()) ? null : d
  }
  // 某些桥接对象带 timeIntervalSince1970 之类的数值字段
  const n = v?.timeIntervalSince1970 ?? v?.timestamp ?? v?.time
  if (typeof n === 'number' && n > 0) return toDate(n)
  return null
}

function normalize(raw: any): Ev | null {
  if (!raw || typeof raw !== 'object') return null
  const start = toDate(raw.startDate ?? raw.start ?? raw.beginDate)
  if (!start) return null
  let end = toDate(raw.endDate ?? raw.end ?? raw.finishDate)
  if (!end || end.getTime() < start.getTime()) end = new Date(start.getTime() + 3600 * 1000)
  const midnight = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0
  const allDay = raw.isAllDay === true || raw.allDay === true ||
    (midnight(start) && midnight(end) && end.getTime() - start.getTime() >= 23 * 3600 * 1000)
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : '（无标题）'
  const location = typeof raw.location === 'string' ? raw.location.trim() : ''
  return { title, start, end, allDay, location }
}

function dayStart(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}
function hm(d: Date): string {
  const p = (x: number) => String(x).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}
function isOngoing(e: Ev, now: Date): boolean {
  return !e.allDay && e.start.getTime() <= now.getTime() && now.getTime() < e.end.getTime()
}
// 事件是否落在某一天（全天/跨天事件按覆盖区间算）
function onDay(e: Ev, day: Date): boolean {
  const ds = dayStart(day).getTime()
  const de = addDays(dayStart(day), 1).getTime()
  return e.start.getTime() < de && e.end.getTime() > ds
}
function sortEv(a: Ev, b: Ev): number {
  if (a.allDay !== b.allDay) return a.allDay ? -1 : 1
  return a.start.getTime() - b.start.getTime()
}

async function fetchEvents(now: Date): Promise<Ev[] | null> {
  // 返回 null = 没拿到权限/接口报错
  try {
    const raw: any = await CalendarEvent.getAll(dayStart(now), addDays(dayStart(now), 8))
    if (!Array.isArray(raw)) return null
    const today = dayStart(now).getTime()
    return raw
      .map(normalize)
      .filter((e): e is Ev => !!e)
      .filter(e => e.allDay ? e.end.getTime() > today : e.end.getTime() > now.getTime())
      .sort(sortEv)
  } catch {
    return null
  }
}

function Header(p: { title: string; sub: string }) {
  return (
    <HStack spacing={6} alignment="center">
      <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>{p.title}</Text>
      <Text font={11.5} foregroundStyle={T2} lineLimit={1}>{p.sub}</Text>
      <Spacer />
      <Button intent={RefreshIntent} buttonStyle="plain">
        <Image systemName="arrow.clockwise" font={11} fontWeight="semibold" foregroundStyle={BLUE}
          frame={{ width: 22, height: 22 }} background={<Capsule fill={CARD} />} />
      </Button>
    </HStack>
  )
}

function Row(p: { e: Ev; now: Date; showDate?: boolean }) {
  const e = p.e
  const ongoing = isOngoing(e, p.now)
  const time = e.allDay ? '全天' : `${hm(e.start)}–${hm(e.end)}`
  const prefix = p.showDate && !sameDay(e.start, p.now)
    ? `${WEEK[e.start.getDay()]} ${e.start.getMonth() + 1}/${e.start.getDate()} `
    : ''
  return (
    <HStack spacing={6} alignment="center">
      {ongoing
        ? <Circle fill={GREEN} frame={{ width: 7, height: 7 }} />
        : <Circle fill={CARD} frame={{ width: 7, height: 7 }} />}
      <Text font={12} fontWeight="semibold" monospacedDigit
        foregroundStyle={ongoing ? GREEN : e.allDay ? ORANGE : BLUE} lineLimit={1}>
        {prefix + time}
      </Text>
      <Text font={13} foregroundStyle={T1} lineLimit={1} minScaleFactor={0.75}>
        {e.title + (e.location ? ` · ${e.location}` : '')}
      </Text>
      <Spacer />
      {ongoing ? <Text font={11} fontWeight="semibold" foregroundStyle={GREEN} lineLimit={1}>进行中</Text> : null}
    </HStack>
  )
}

function countdown(e: Ev, now: Date): string {
  if (isOngoing(e, now)) return '进行中'
  if (e.allDay) {
    if (sameDay(e.start, now) || e.start.getTime() < now.getTime()) return '今天全天'
    if (sameDay(e.start, addDays(now, 1))) return '明天全天'
    return `${WEEK[e.start.getDay()]}全天`
  }
  const mins = Math.round((e.start.getTime() - now.getTime()) / 60000)
  if (mins < 60) return `${Math.max(mins, 1)} 分钟后`
  if (sameDay(e.start, now)) {
    const h = Math.floor(mins / 60), m = mins % 60
    return m ? `${h} 小时 ${m} 分后` : `${h} 小时后`
  }
  if (sameDay(e.start, addDays(now, 1))) return `明天 ${hm(e.start)}`
  return `${WEEK[e.start.getDay()]} ${e.start.getMonth() + 1}/${e.start.getDate()} ${hm(e.start)}`
}

async function main() {
  const now = new Date()
  const family = Widget.family
  const events = await fetchEvents(now)
  const dateSub = `${now.getMonth() + 1}月${now.getDate()}日 ${WEEK[now.getDay()]}`
  let view: any

  if (!events) {
    view = (
      <VStack alignment="leading" spacing={6} padding={{ top: 14, bottom: 12, leading: 14, trailing: 14 }}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
        <Header title="日历行程" sub={dateSub} />
        <Spacer />
        <Text font={14} fontWeight="semibold" foregroundStyle={T1}>点开脚本授权日历</Text>
        <Text font={11.5} foregroundStyle={T2}>在 Scripting 里运行一次「日历行程」，允许访问日历后即可显示。</Text>
        <Spacer />
      </VStack>
    )
  } else if (family === 'systemSmall') {
    const next = events[0]
    view = (
      <VStack alignment="leading" spacing={5} padding={{ top: 14, bottom: 12, leading: 14, trailing: 14 }}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
        <Header title="下一条行程" sub="" />
        <Spacer />
        {next ? (
          <VStack alignment="leading" spacing={4}>
            <Text font={24} fontWeight="bold" monospacedDigit foregroundStyle={BLUE} lineLimit={1} minScaleFactor={0.7}>
              {next.allDay ? '全天' : hm(next.start)}
            </Text>
            <Text font={14} fontWeight="semibold" foregroundStyle={T1} lineLimit={2}>{next.title}</Text>
            <Text font={12} foregroundStyle={isOngoing(next, now) ? GREEN : T2} lineLimit={1}>
              {countdown(next, now) + (next.location ? ` · ${next.location}` : '')}
            </Text>
          </VStack>
        ) : (
          <Text font={14} foregroundStyle={T2}>近 7 天无行程</Text>
        )}
        <Spacer />
      </VStack>
    )
  } else if (family === 'systemLarge') {
    // 未来 7 天按天分组，行数预算防溢出
    const blocks: any[] = []
    let budget = 19
    for (let i = 0; i < 7 && budget > 0; i++) {
      const day = addDays(now, i)
      const dayEvents = events.filter(e => onDay(e, day)).sort(sortEv)
      if (!dayEvents.length) continue
      const label = i === 0 ? '今天' : i === 1 ? '明天' : `${WEEK[day.getDay()]} ${day.getMonth() + 1}/${day.getDate()}`
      const shown = dayEvents.slice(0, Math.min(3, Math.max(budget - 1, 0)))
      if (!shown.length) break
      budget -= 1 + shown.length + (dayEvents.length > shown.length ? 1 : 0)
      blocks.push(
        <VStack key={i} alignment="leading" spacing={3}>
          <Text font={12} fontWeight="semibold" foregroundStyle={i === 0 ? BLUE : T2} lineLimit={1}>
            {`${label} ${day.getMonth() + 1}月${day.getDate()}日`}
          </Text>
          {shown.map((e, j) => <Row key={j} e={e} now={now} />)}
          {dayEvents.length > shown.length
            ? <Text font={11} foregroundStyle={T2} lineLimit={1}>{`+${dayEvents.length - shown.length} 条`}</Text>
            : null}
        </VStack>
      )
    }
    view = (
      <VStack alignment="leading" spacing={8} padding={{ top: 14, bottom: 12, leading: 14, trailing: 14 }}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
        <Header title="日历行程" sub={dateSub} />
        {blocks.length ? blocks : <Text font={14} foregroundStyle={T2}>近 7 天无行程</Text>}
        <Spacer />
      </VStack>
    )
  } else {
    // 中号：今天剩余行程
    const today = events.filter(e => onDay(e, now)).sort(sortEv)
    const shown = today.slice(0, 4)
    const next = events.find(e => !onDay(e, now))
    view = (
      <VStack alignment="leading" spacing={6} padding={{ top: 14, bottom: 12, leading: 14, trailing: 14 }}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
        <Header title="今日行程" sub={dateSub} />
        {shown.length ? (
          <VStack alignment="leading" spacing={6}>
            {shown.map((e, j) => <Row key={j} e={e} now={now} />)}
            {today.length > shown.length
              ? <Text font={11} foregroundStyle={T2} lineLimit={1}>{`还有 ${today.length - shown.length} 条`}</Text>
              : null}
          </VStack>
        ) : next ? (
          <VStack alignment="leading" spacing={4}>
            <Text font={13} foregroundStyle={T2}>今天没有行程了</Text>
            <Row e={next} now={now} showDate />
          </VStack>
        ) : (
          <Text font={14} foregroundStyle={T2}>近 7 天无行程</Text>
        )}
        <Spacer />
      </VStack>
    )
  }

  // 约 30 分钟刷新；下个事件开始/结束更早则提前刷
  let refresh = now.getTime() + 30 * 60 * 1000
  if (events) {
    for (const e of events) {
      for (const t of [e.start.getTime(), e.end.getTime()]) {
        if (t > now.getTime() + 60 * 1000 && t < refresh) refresh = t
      }
    }
  }
  Widget.present(view, { policy: 'after', date: new Date(refresh) })
}

main().catch(e => console.log('Widget error:', e))
