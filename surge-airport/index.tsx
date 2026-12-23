import { Button, List, NavigationStack, Script, Section, Text, VStack, Widget, useState } from 'scripting'
import { AIRPORTS, AirportId, getSubUrl, setSubUrl } from './airport_config'
import { getApiKey, setApiKey } from './config'
const gPrompt = (options: any) => Dialog.prompt(options)
function App() {
  const [msg, setMsg] = useState('')
  const editKey = async () => {
    const v = await gPrompt({ title: 'Surge API 密钥', message: '与 Surge 面板同一个密钥，只存本机钥匙串。', defaultValue: getApiKey(), placeholder: 'X-Key', confirmLabel: '保存', cancelLabel: '取消' })
    if (v === null || v === undefined) return
    setApiKey(String(v).trim()); Widget.reloadAll(); setMsg('密钥已保存')
  }
  const editSub = async (id: AirportId, name: string) => {
    const v = await gPrompt({ title: name + ' 订阅链接', message: '只存本机钥匙串，清空保存即删除。', defaultValue: getSubUrl(id), placeholder: 'https://…', keyboardType: 'URL', confirmLabel: '保存', cancelLabel: '取消' })
    if (v === null || v === undefined) return
    setSubUrl(id, String(v).trim()); Widget.reloadAll(); setMsg(name + ' 已保存')
  }
  return (
    <NavigationStack>
      <List navigationTitle="Surge 策略组机场">
        <Section header={<Text>使用方法</Text>}>
          <VStack alignment="leading" spacing={6} padding={{ top: 6, bottom: 6 }}>
            <Text font={15}>大号小组件：上半各策略组当前选中节点，下半三家机场用量与到期。</Text>
            <Text font={13}>密钥与订阅链接与已有面板/机场脚本共用同一钥匙串，填过的不用重填。</Text>
          </VStack>
        </Section>
        <Section header={<Text>配置</Text>}>
          <Button title="Surge API 密钥" action={editKey} />
          {AIRPORTS.map(a => <Button key={a.id} title={a.name + ' 订阅链接'} action={() => editSub(a.id, a.name)} />)}
          {msg ? <Text font={13}>{msg}</Text> : null}
        </Section>
      </List>
    </NavigationStack>
  )
}
Script.run(<App />)
