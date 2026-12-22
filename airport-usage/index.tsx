// 机场用量 index.tsx — 配置页：填三家机场订阅链接（只存本机钥匙串）
import { Button, HStack, Image, List, Navigation, NavigationStack, Script, Section, Spacer, Text, VStack, Widget, fetch as sFetch, useState } from 'scripting'
import { AIRPORTS, AirportId, getSubUrl, setSubUrl } from './config'

const gPrompt = (options: any) => Dialog.prompt(options)
const gConfirm = (message: string) => Dialog.confirm(message)

async function testSub(url: string): Promise<string> {
  const urls = [url]
  if (!/[?&]flag=/.test(url)) urls.push(url + (url.includes('?') ? '&' : '?') + 'flag=clash.meta')
  let opened = false
  for (const u of urls) {
    for (const ua of ['clash.meta/v1.19.0','Surge/6.1.0','Quantumult%20X/1.0.30','sing-box/1.11.0']) {
      try {
        const res: any = await sFetch(u, {
          method: 'GET', timeout: 10, allowInsecureRequest: true,
          headers: { 'User-Agent': ua },
        } as any)
        opened = true
        const h = res?.headers
        const v = h && typeof h.get === 'function' ? h.get('subscription-userinfo') : (h?.['subscription-userinfo'] || h?.['Subscription-Userinfo'] || '')
        if (v) return '取到用量信息，保存成功'
      } catch {}
    }
  }
  return opened ? '链接能打开，但没返回用量信息（试试机场后台的 Clash 订阅链接；FlowerCloud 还要先开订阅开关）' : '连不上这个链接，检查地址是否完整'
}

function ConfigView() {
  const [configured, setConfigured] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {}
    for (const a of AIRPORTS) o[a.id] = !!getSubUrl(a.id)
    return o
  })
  const [status, setStatus] = useState<string>('')

  const edit = async (id: AirportId, name: string) => {
    const v = await gPrompt({
      title: name + ' 订阅链接',
      message: '粘贴机场后台复制的订阅地址。只存本机钥匙串，不上传任何地方。清空保存即删除。',
      defaultValue: getSubUrl(id),
      placeholder: 'https://…',
      keyboardType: 'URL',
      confirmLabel: '保存',
      cancelLabel: '取消',
    })
    if (v === null || v === undefined) return
    const url = String(v).trim()
    setSubUrl(id, url)
    setConfigured({ ...configured, [id]: !!url })
    Widget.reloadAll()
    setStatus(url ? name + ' 测试中…' : name + ' 已清除')
    if (url) setStatus(name + '：' + await testSub(url))
  }

  const clearAll = async () => {
    const ok = await gConfirm('确定清除本机保存的全部订阅链接？')
    if (!ok) return
    for (const a of AIRPORTS) setSubUrl(a.id, '')
    setConfigured({})
    Widget.reloadAll()
    setStatus('已清除全部订阅链接')
  }

  return (
    <NavigationStack>
      <List navigationTitle="机场用量" navigationBarTitleDisplayMode="large">
        <Section
          header={<Text>订阅链接</Text>}
          footer={<Text>{status || '在机场后台复制订阅地址粘贴进来。链接只存本机钥匙串，脚本不内置任何链接。FlowerCloud 订阅开关关闭时可能取不到用量，先去后台打开开关再刷新。'}</Text>}
        >
          {AIRPORTS.map(a => (
            <Button key={a.id} action={() => edit(a.id, a.name)}>
              <HStack spacing={8}>
                <Image systemName="link" font={14} foregroundStyle="#0A84FF" />
                <VStack alignment="leading" spacing={2}>
                  <Text font={15}>{a.name}</Text>
                  <Text font={11} foregroundStyle="#6E6E73">{configured[a.id] ? '已保存（点按修改）' : '未填写，点按填写'}</Text>
                </VStack>
                <Spacer />
                <Image systemName="chevron.right" font={12} foregroundStyle="#C7C7CC" />
              </HStack>
            </Button>
          ))}
          <Button title="清除全部订阅链接" action={clearAll} />
        </Section>
        <Section header={<Text>添加小组件</Text>} footer={<Text>桌面长按空白处 → + → 搜 Scripting → 选中号 → 长按小组件「编辑小组件」，Script 选「机场用量」。约每小时自动刷新，点右上角刷新图标可手动刷。用量以机场后台为准。</Text>}>
          <Button
            title="刷新小组件"
            action={() => { Widget.reloadAll(); setStatus('已请求刷新；iOS 会在下次调度时重绘。') }}
          />
        </Section>
      </List>
    </NavigationStack>
  )
}

async function run() {
  await Navigation.present(<ConfigView />)
  Script.exit()
}

void run()
