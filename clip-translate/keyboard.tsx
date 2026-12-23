// 复制即译 keyboard.tsx — 自定义键盘：在输入框里选中或整段一键翻译，原地替换
import { Button, HStack, Text, VStack, useState } from 'scripting'
import { translateText } from './translate'

function TranslateKeyboard() {
  const [status, setStatus] = useState<string>('选中输入框里的文字，或不选直接译整段')
  const [busy, setBusy] = useState<boolean>(false)
  const [lastOriginal, setLastOriginal] = useState<string>('')

  const replaceAll = (out: string) => {
    const after = CustomKeyboard.textAfterCursor || ''
    if (after.length) CustomKeyboard.moveCursor(after.length)
    let guard = 0
    while (CustomKeyboard.hasText && guard < 5000) {
      CustomKeyboard.deleteBackward()
      guard++
    }
    CustomKeyboard.insertText(out)
  }

  const translateInput = async () => {
    if (busy) return
    const selected = (CustomKeyboard.selectedText || '').trim()
    const all = (CustomKeyboard.allText || '').trim()
    const src = selected || all
    if (!src) { setStatus('输入框是空的，先打字或粘贴'); return }
    setBusy(true)
    setStatus('翻译中…')
    try {
      const out = await translateText(src)
      setLastOriginal(src)
      if (selected) CustomKeyboard.insertText(out)
      else replaceAll(out)
      setStatus('已译：' + out)
    } catch (e: any) {
      setStatus('失败：' + (e?.message || String(e)))
    } finally {
      setBusy(false)
    }
  }

  const translateClipboard = async () => {
    if (busy) return
    setBusy(true)
    setStatus('翻译剪贴板中…')
    try {
      const src = (await Pasteboard.getString()) || ''
      const out = await translateText(src)
      setLastOriginal('')
      CustomKeyboard.insertText(out)
      setStatus('已插入译文：' + out)
    } catch (e: any) {
      setStatus('失败：' + (e?.message || String(e)))
    } finally {
      setBusy(false)
    }
  }

  const undo = () => {
    if (!lastOriginal) { setStatus('没有可还原的原文'); return }
    replaceAll(lastOriginal)
    setLastOriginal('')
    setStatus('已还原原文')
  }

  return (
    <VStack spacing={10}>
      <Text font={13} foregroundStyle="#6E6E73">{status}</Text>
      <Button title={busy ? '翻译中…' : '翻译（选中或整段）'} action={translateInput} />
      <HStack spacing={10}>
        <Button title="译剪贴板并插入" action={translateClipboard} />
        <Button title="还原原文" action={undo} />
      </HStack>
      <HStack spacing={10}>
        <Button title="切换键盘" action={() => CustomKeyboard.nextKeyboard()} />
        <Button title="脚本列表" action={() => CustomKeyboard.dismissToHome()} />
        <Button title="收起" action={() => CustomKeyboard.dismiss()} />
      </HStack>
    </VStack>
  )
}

try { CustomKeyboard.requestHeight(260) } catch {}
CustomKeyboard.present(<TranslateKeyboard />)
