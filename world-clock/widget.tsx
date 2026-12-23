// 世界时钟 widget.tsx v1.0.0 多时区
import { RefreshIntent } from './app_intents'
import { VStack, HStack, Text, Image, Spacer, Capsule, Button, Widget } from 'scripting'

const BLUE = '#0A84FF', ORANGE = '#FF9500'
const T1 = { light: '#1C1C1E', dark: '#FFFFFF' }
const T2 = { light: '#6E6E73', dark: '#98989F' }
const CARD = { light: '#F2F2F7', dark: '#2C2C2E' }

type Zone = { city: string; tz: string }
const ZONES: Zone[] = [
  { city: '北京', tz: 'Asia/Shanghai' },
  { city: '胡志明', tz: 'Asia/Ho_Chi_Minh' },
  { city: '纽约', tz: 'America/New_York' },
  { city: '葡萄牙', tz: 'Europe/Lisbon' },
]

function parts(tz: string, now: Date) {
  const f = new Intl.DateTimeFormat('zh-CN', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false, month: 'numeric', day: 'numeric', weekday: 'short' })
  const p: any = {}
  for (const x of f.formatToParts(now)) p[x.type] = x.value
  return p
}
function dayLabel(tz: string, now: Date): string {
  const key = (t: string) => new Intl.DateTimeFormat('en-CA', { timeZone: t, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  const local = key(Intl.DateTimeFormat().resolvedOptions().timeZone)
  const there = key(tz)
  if (there === local) return '今天'
  return there > local ? '明天' : '昨天'
}
function offsetLabel(tz: string, now: Date): string {
  const f = new Intl.DateTimeFormat('en', { timeZone: tz, timeZoneName: 'shortOffset' })
  const v = f.formatToParts(now).find(x => x.type === 'timeZoneName')?.value || ''
  return v.replace('GMT', 'UTC')
}

function Row(p: { z: Zone; now: Date; big?: boolean; compact?: boolean }) {
  const t = parts(p.z.tz, p.now)
  const day = dayLabel(p.z.tz, p.now)
  return (
    <HStack spacing={6} alignment="center">
      {p.compact
        ? <Text font={13} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>{p.z.city}</Text>
        : <VStack alignment="leading" spacing={0}>
            <Text font={13} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>{p.z.city}</Text>
            <Text font={10.5} foregroundStyle={T2} lineLimit={1}>{offsetLabel(p.z.tz, p.now)}</Text>
          </VStack>}
      <Spacer />
      <Text font={11} foregroundStyle={day === '今天' ? T2 : ORANGE} lineLimit={1}>{`${day} ${t.month}/${t.day} ${t.weekday}`}</Text>
      <Text font={p.big ? 22 : p.compact ? 17 : 19} fontWeight="semibold" monospacedDigit foregroundStyle={T1} lineLimit={1}>{`${t.hour}:${t.minute}`}</Text>
    </HStack>
  )
}

async function main() {
  const now = new Date()
  const family = Widget.family
  const header = (
    <HStack spacing={6} alignment="center">
      <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>世界时钟</Text>
      <Spacer />
      <Button intent={RefreshIntent} buttonStyle="plain">
        <Image systemName="arrow.clockwise" font={11} fontWeight="semibold" foregroundStyle={BLUE}
          frame={{ width: 22, height: 22 }} background={<Capsule fill={CARD} />} />
      </Button>
    </HStack>
  )
  let view: any
  if (family === 'systemSmall') {
    view = (
      <VStack alignment="leading" spacing={8} padding={{ top: 14, bottom: 10, leading: 14, trailing: 14 }}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
        <Text font={15} fontWeight="semibold" foregroundStyle={T1} lineLimit={1}>世界时钟</Text>
        {ZONES.slice(0, 3).map(z => <Row key={z.tz} z={z} now={now} />)}
        <Spacer />
      </VStack>
    )
  } else if (family === 'systemLarge') {
    view = (
      <VStack alignment="leading" spacing={16} padding={{ top: 14, bottom: 10, leading: 16, trailing: 16 }}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
        {header}
        {ZONES.map(z => <Row key={z.tz} z={z} now={now} big />)}
        <Spacer />
      </VStack>
    )
  } else {
    view = (
      <VStack alignment="leading" spacing={5} padding={{ top: 12, bottom: 8, leading: 16, trailing: 16 }}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
        {header}
        {ZONES.slice(0, 4).map(z => <Row key={z.tz} z={z} now={now} compact />)}
        <Spacer />
      </VStack>
    )
  }
  const next = new Date(now.getTime() + 60000)
  next.setSeconds(0, 0)
  Widget.present(view, { policy: 'after', date: next })
}
main().catch(e => console.log('Widget error:', e))
