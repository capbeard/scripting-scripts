// Surge 面板 index.tsx — 设置页：填 Surge HTTP API 密钥与地址
import { Button, HStack, Image, List, Navigation, NavigationStack, Section, Spacer, Text, VStack, Widget, fetch as sFetch, useState } from 'scripting'
import { DEFAULT_BASE, getApiBase, getApiKey, setApiBase, setApiKey } from './config'

const gPrompt = (options: any) => Dialog.prompt(options)
const gAlert = (message: string) => Dialog.alert(message)
const gConfirm = (message: string) => Dialog.confirm(message)

async function promptSafe(opts: any, required = true): Promise<string | null> {
  const v = await gPrompt(opts)
  if (v === null || v === undefined) return null
  if (required && String(v).trim() === '') return null
  return String(v)
}

async function testConnection(): Promise<string> {
  const key = getApiKey()
  if (!key) return '还没填密钥'
  try {
    const res = await sFetch(`${getApiBase()}/v1/outbound`, {
      method: 'GET', allowInsecureRequest: true, timeout: 6,
      headers: { 'X-Key': key, 'Accept': 'application/json' },
    } as any)
    if (res.status === 401 || res.status === 403) return '密钥不对（HTTP ' + res.status + '）'
    if (!res.ok) return 'Surge 返回 HTTP ' + res.status
    const j = await res.json()
    const mode = j?.mode === 'rule' ? '规则分流' : j?.mode === 'global' ? '全局代理' : j?.mode === 'direct' ? '全部直连' : String(j?.mode || '未知')
    return '连接成功，当前模式：' + mode
  } catch {
    return '连不上。检查 Surge 是否在运行、http-api 是否开启、地址是否正确。'
  }
}

function ConfigView() {
  const [hasKey, setHasKey] = useState<boolean>(() => !!getApiKey())
  const [base, setBase] = useState<string>(() => getApiBase())
  const [status, setStatus] = useState<string>('')

  const editKey = async () => {
    const v = await promptSafe({
      title: 'Surge API 密钥',
      message: '填 Surge 配置 [General] 里 http-api = 密钥@127.0.0.1:6171 的密钥部分。只存本机钥匙串。',
      defaultValue: getApiKey(),
      placeholder: '密钥',
      obscureText: true,
      confirmLabel: '保存',
      cancelLabel: '取消',
    }, false)
    if (v === null) return
    setApiKey(v)
    setHasKey(!!v.trim())
    Widget.reloadAll()
    setStatus(await testConnection())
  }

  const editBase = async () => {
    const v = await promptSafe({
      title: 'Surge API 地址',
      message: '一般不用改。默认 ' + DEFAULT_BASE + '（本机 Surge）。',
      defaultValue: getApiBase(),
      placeholder: DEFAULT_BASE,
      keyboardType: 'URL',
      confirmLabel: '保存',
      cancelLabel: '取消',
    }, true)
    if (v === null) return
    setApiBase(v)
    setBase(getApiBase())
    Widget.reloadAll()
    setStatus(await testConnection())
  }

  const clearKey = async () => {
    const ok = await gConfirm('确定清除本机保存的 Surge API 密钥？')
    if (!ok) return
    setApiKey('')
    setHasKey(false)
    Widget.reloadAll()
    setStatus('已清除密钥')
  }

  return (
    <NavigationStack>
      <List navigationTitle="Surge 面板" navigationBarTitleDisplayMode="large">
        <Section
          header={<Text>连接 Surge</Text>}
          footer={<Text>{status || '先在 Surge 配置 [General] 加一行 http-api = 密钥@127.0.0.1:6171，重载配置后再回来填密钥。'}</Text>}
        >
          <Button action={editKey}>
            <HStack spacing={8}>
              <Image systemName="key.fill" font={14} foregroundStyle="#0A84FF" />
              <VStack alignment="leading" spacing={2}>
                <Text font={15}>API 密钥</Text>
                <Text font={11} foregroundStyle="#6E6E73">{hasKey ? '已保存（点按修改）' : '未填写，点按填写'}</Text>
              </VStack>
              <Spacer />
              <Image systemName="chevron.right" font={12} foregroundStyle="#C7C7CC" />
            </HStack>
          </Button>
          <Button action={editBase}>
            <HStack spacing={8}>
              <Image systemName="network" font={14} foregroundStyle="#0A84FF" />
              <VStack alignment="leading" spacing={2}>
                <Text font={15}>API 地址</Text>
                <Text font={11} foregroundStyle="#6E6E73">{base}</Text>
              </VStack>
              <Spacer />
              <Image systemName="chevron.right" font={12} foregroundStyle="#C7C7CC" />
            </HStack>
          </Button>
          <Button
            title="测试连接"
            action={async () => { setStatus('测试中…'); setStatus(await testConnection()) }}
          />
          {hasKey ? <Button title="清除密钥" action={clearKey} /> : null}
        </Section>
        <Section header={<Text>添加小组件</Text>} footer={<Text>桌面长按空白处 → + → 搜 Scripting → 选中号 → 长按小组件「编辑小组件」，Script 选「Surge 面板」。刷新由 iOS 调度，约 15 分钟一次，点右上角刷新按钮可手动刷。</Text>}>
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
