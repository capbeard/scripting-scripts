// 日历行程 index.tsx — 说明页：触发日历权限、列可用日历、刷新小组件
import * as S from 'scripting'
import { Button, Calendar, CalendarEvent, List, Navigation, NavigationStack, Script, Section, Text, VStack, Widget, useState } from 'scripting'

function App(p: { calendars: string[]; denied: boolean; diag: string }) {
  const [msg, setMsg] = useState('')
  return (
    <NavigationStack>
      <List navigationTitle="日历行程">
        <Section header={<Text>使用方法</Text>}>
          <VStack alignment="leading" spacing={6} padding={{ top: 6, bottom: 6 }}>
            <Text font={15}>1. 回桌面长按空白处，点左上角 +</Text>
            <Text font={15}>2. 搜 Scripting，选中号或大号小组件添加</Text>
            <Text font={15}>3. 长按小组件 → 编辑小组件 → Script 选「日历行程」</Text>
            <Text font={13}>中号看今天剩余行程，大号看未来 7 天，小号看下一条。约 30 分钟自动刷新，行程开始/结束时也会刷。</Text>
          </VStack>
        </Section>
        <Section header={<Text>日历权限</Text>}>
          {p.denied ? (
            <VStack alignment="leading" spacing={6} padding={{ top: 6, bottom: 6 }}>
              <Text font={15}>还没拿到日历权限</Text>
              <Text font={13}>去 iPhone 设置 → 隐私与安全性 → 日历，允许 Scripting 访问完整日历，再回来点刷新。</Text>
            </VStack>
          ) : (
            <VStack alignment="leading" spacing={4} padding={{ top: 6, bottom: 6 }}>
              <Text font={15}>已授权，下面这些日历的行程会显示：</Text>
              {p.calendars.length
                ? p.calendars.map((name, i) => <Text key={i} font={13}>{'· ' + name}</Text>)
                : <Text font={13}>（没读到日历列表，但不影响小组件读取行程）</Text>}
            </VStack>
          )}
        </Section>
        <Section header={<Text>诊断</Text>}>
          <Text font={13}>{p.diag}</Text>
          <Button title="点这里授权日历" action={async () => {
            try {
              const picked: any = await (Calendar as any).presentChooser(true)
              setMsg('已选择 ' + (Array.isArray(picked) ? picked.length : 0) + ' 个日历，权限应已开启，点下面刷新小组件。')
            } catch (e: any) { setMsg('授权失败：' + String(e?.message ?? e)) }
          }} />
        </Section>
        <Section>
          <Button title="立即刷新小组件" action={() => { Widget.reloadAll(); setMsg('已请求刷新，稍等片刻看桌面。') }} />
          {msg ? <Text font={13}>{msg}</Text> : null}
        </Section>
      </List>
    </NavigationStack>
  )
}

async function run() {
  // 先读一次日历触发系统授权弹窗，再进说明页
  let denied = false
  let diag = ''
  const calendars: string[] = []
  try { const g: any = await (Script as any).requestAccess?.(['calendar']); diag = 'requestAccess=' + JSON.stringify(g) + '；' } catch (e: any) { diag = 'requestAccess出错:' + String(e?.message ?? e) + '；' }
  diag += 'Calendar=' + typeof (S as any).Calendar + ' CalendarEvent=' + typeof (S as any).CalendarEvent + ' 相关导出=' + Object.keys(S).filter(k => /calend|event|remind/i.test(k)).join(',') + '；'
  try { await (Calendar as any).requestAccess?.() } catch {}
  try {
    const now = new Date()
    const end = new Date(now)
    end.setDate(end.getDate() + 7)
    const evs: any = await CalendarEvent.getAll(now, end)
    diag += '读到未来7天行程 ' + (Array.isArray(evs) ? evs.length : '?') + ' 条'
  } catch (e: any) {
    denied = true
    diag += '读取行程出错：' + String(e?.message ?? e)
  }
  try {
    const list: any = await Calendar.forEvents()
    if (Array.isArray(list)) {
      for (const c of list) {
        const name = typeof c === 'string' ? c : c?.title ?? c?.name
        if (typeof name === 'string' && name) calendars.push(name)
      }
    }
  } catch {}
  diag += '；日历 ' + calendars.length + ' 个'
  await Navigation.present(<App calendars={calendars} denied={denied} diag={diag} />)
  Script.exit()
}

void run()
