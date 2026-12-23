import { Button, List, Navigation, NavigationStack, Script, Section, Text, VStack, Widget, useState } from 'scripting'

function App() {
  const [msg, setMsg] = useState('')
  return (
    <NavigationStack>
      <List navigationTitle="WorkBuddy 积分">
        <Section header={<Text>使用方法</Text>}>
          <VStack alignment="leading" spacing={6} padding={{ top: 6, bottom: 6 }}>
            <Text font={15}>1. 回桌面长按空白处，点左上角 +</Text>
            <Text font={15}>2. 搜 Scripting，选中号小组件添加（大号带分项和建议模型，小号只看剩余和倒计时）</Text>
            <Text font={15}>3. 长按小组件 → 编辑小组件 → Script 选「WorkBuddy 积分」</Text>
            <Text font={13}>积分数据由飞牛每小时导出，手机需连着 Tailscale 才能取到；连不上时显示上次缓存并标明缓存时间。剩余越多颜色越警示：剩余过半橙色、过八成红色，提醒别浪费到期积分。「每天需消耗」是剩余积分除以剩余天数，照这个速度用才能在到期前用完。</Text>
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
