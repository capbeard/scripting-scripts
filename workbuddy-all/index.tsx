import { Button, List, NavigationStack, Script, Section, Text, VStack, Widget, useState } from 'scripting'
function App() {
  const [msg, setMsg] = useState('')
  return (
    <NavigationStack>
      <List navigationTitle="WorkBuddy 积分倍率">
        <Section header={<Text>使用方法</Text>}>
          <VStack alignment="leading" spacing={6} padding={{ top: 6, bottom: 6 }}>
            <Text font={15}>大号小组件：上半积分剩余/到期/每日需消耗，下半全部模型倍率两列。</Text>
            <Text font={13}>数据由飞牛每小时导出，手机需连 Tailscale。</Text>
          </VStack>
        </Section>
        <Section>
          <Button title="立即刷新小组件" action={() => { Widget.reloadAll(); setMsg('已请求刷新，稍等片刻看桌面。') }} />
          {msg ? <Text font={13}>{msg}</Text> : null}
        </Section>
      </List>
    </NavigationStack>
  )
}
Script.run(<App />)
