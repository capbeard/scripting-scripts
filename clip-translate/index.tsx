// 复制即译 index.tsx — 配置页：Gateway Key（只存钥匙串）、模型选择、手动测试
import { Button, HStack, Image, List, Navigation, NavigationStack, Script, Section, Spacer, Text, VStack, useState } from 'scripting'
import { DEFAULT_BASE_URL, MODELS, getBaseUrl, getKey, getModel, setBaseUrl, setKey, setModel, translateText } from './translate'

const gPrompt = (options: any) => Dialog.prompt(options)

function ConfigView() {
  const [hasKey, setHasKey] = useState<boolean>(!!getKey())
  const [baseUrl, setBaseUrlState] = useState<string>(getBaseUrl())
  const [model, setModelState] = useState<string>(getModel())
  const [status, setStatus] = useState<string>('')

  const editKey = async () => {
    const v = await gPrompt({
      title: 'Gateway Key',
      message: '粘贴 Magpie 的 Gateway Key。只存本机钥匙串，不上传。清空保存即删除。',
      defaultValue: '',
      placeholder: '粘贴 Key',
      confirmLabel: '保存',
      cancelLabel: '取消',
    })
    if (v === null || v === undefined) return
    setKey(String(v))
    setHasKey(!!String(v).trim())
    setStatus(String(v).trim() ? 'Key 已保存，点下面「测试翻译」验证' : 'Key 已清除')
  }

  const editBase = async () => {
    const v = await gPrompt({
      title: 'Base URL',
      message: 'Magpie 网关地址，一般不用改。',
      defaultValue: baseUrl,
      placeholder: DEFAULT_BASE_URL,
      keyboardType: 'URL',
      confirmLabel: '保存',
      cancelLabel: '取消',
    })
    if (v === null || v === undefined) return
    setBaseUrl(String(v))
    setBaseUrlState(getBaseUrl())
    setStatus('Base URL 已保存')
  }

  const test = async () => {
    setStatus('测试中…（需连着 Tailscale / Surge 回家通道）')
    try {
      const out = await translateText('料号 A-1024 这批 5000 件请在 12 月 28 日前交货，延误请提前通知。')
      setStatus('测试成功：' + out)
    } catch (e: any) {
      setStatus('测试失败：' + (e?.message || String(e)))
    }
  }

  const translateClipboard = async () => {
    setStatus('翻译剪贴板中…')
    try {
      const src = (await Pasteboard.getString()) || ''
      const out = await translateText(src)
      await Pasteboard.setString(out)
      setStatus('已译并复制：' + out)
    } catch (e: any) {
      setStatus('失败：' + (e?.message || String(e)))
    }
  }

  return (
    <NavigationStack>
      <List navigationTitle="复制即译" navigationBarTitleDisplayMode="large">
        <Section
          header={<Text>配置</Text>}
          footer={<Text>{status || '中文自动译越南语，越南语自动译中文；保留数字、日期、料号。Key 只存本机钥匙串。'}</Text>}
        >
          <Button action={editKey}>
            <HStack spacing={8}>
              <Image systemName="key" font={14} foregroundStyle="#0A84FF" />
              <VStack alignment="leading" spacing={2}>
                <Text font={15}>Gateway Key</Text>
                <Text font={11} foregroundStyle="#6E6E73">{hasKey ? '已保存（点按更换）' : '未填写，点按填写'}</Text>
              </VStack>
              <Spacer />
              <Image systemName="chevron.right" font={12} foregroundStyle="#C7C7CC" />
            </HStack>
          </Button>
          <Button action={editBase}>
            <HStack spacing={8}>
              <Image systemName="link" font={14} foregroundStyle="#0A84FF" />
              <VStack alignment="leading" spacing={2}>
                <Text font={15}>Base URL</Text>
                <Text font={11} foregroundStyle="#6E6E73">{baseUrl}</Text>
              </VStack>
              <Spacer />
              <Image systemName="chevron.right" font={12} foregroundStyle="#C7C7CC" />
            </HStack>
          </Button>
          {MODELS.map(m => (
            <Button
              key={m.id}
              action={() => { setModel(m.id); setModelState(m.id); setStatus('模型已切到 ' + m.name) }}
            >
              <HStack spacing={8}>
                <Image systemName={model === m.id ? 'checkmark.circle.fill' : 'circle'} font={14} foregroundStyle={model === m.id ? '#34C759' : '#C7C7CC'} />
                <Text font={15}>{m.name}</Text>
              </HStack>
            </Button>
          ))}
        </Section>
        <Section header={<Text>使用</Text>} footer={<Text>微信里复制文字 → 运行快捷指令「复制即译」→ 回微信粘贴发送。首次需在 iPhone 设置 → Scripting → 从其他 App 粘贴 → 允许。使用时手机要连着 Tailscale / Surge 回家通道。</Text>}>
          <Button title="测试翻译（中文→越南语）" action={test} />
          <Button title="翻译当前剪贴板并复制译文" action={translateClipboard} />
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
