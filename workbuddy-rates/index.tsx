import { Button, List, Navigation, NavigationStack, Script, Section, Text, VStack, Widget, useState } from 'scripting'

function App() {
  const [msg, setMsg] = useState('')
  return (
    <NavigationStack>
      <List navigationTitle="WorkBuddy 模型倍率">
        <Section header={<Text>使用方法</Text>}>
          <VStack alignment="leading" spacing={6} padding={{ top: 6, bottom: 6 }}>
            <Text font={15}>1. 回桌面长按空白处，点左上角 +</Text>
            <Text font={15}>2. 搜 Scripting，选大号小组件添加（中号只显示倍率最高的 8 个）</Text>
            <Text font={15}>3. 长按小组件 → 编辑小组件 → Script 选「WorkBuddy 模型倍率」</Text>
            <Text font={13}>倍率数据由飞牛每小时导出，手机需连着 Tailscale 才能取到；连不上时显示上次缓存。倍率越高，调用时耗的积分越快；标「免费」的不耗积分。</Text>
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
