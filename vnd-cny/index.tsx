import { Button, List, Navigation, NavigationStack, Script, Section, Text, VStack, Widget, useState } from 'scripting'

function App() {
  const [msg, setMsg] = useState('')
  return (
    <NavigationStack>
      <List navigationTitle="越南盾人民币汇率">
        <Section header={<Text>使用方法</Text>}>
          <VStack alignment="leading" spacing={6} padding={{ top: 6, bottom: 6 }}>
            <Text font={15}>1. 回桌面长按空白处，点左上角 +</Text>
            <Text font={15}>2. 搜 Scripting，选中号小组件添加</Text>
            <Text font={15}>3. 长按小组件 → 编辑小组件 → Script 选「越南盾人民币汇率」</Text>
            <Text font={13}>汇率来自 open.er-api.com，每日更新一次；断网时显示上次缓存。无需填任何密钥。</Text>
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

async function run() {
  await Navigation.present(<App />)
  Script.exit()
}

void run()
