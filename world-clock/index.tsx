import { Button, List, NavigationStack, Script, Section, Text, VStack, Widget, useState } from 'scripting'
function App() {
  const [msg, setMsg] = useState('')
  return (
    <NavigationStack>
      <List navigationTitle="世界时钟">
        <Section header={<Text>使用方法</Text>}>
          <VStack alignment="leading" spacing={6} padding={{ top: 6, bottom: 6 }}>
            <Text font={15}>中号：胡志明、北京、东京、伦敦</Text>
            <Text font={15}>大号：再加纽约、洛杉矶、悉尼、UTC</Text>
            <Text font={13}>自动处理夏令时，每分钟刷新；橙色日期表示与本地不同一天。</Text>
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
