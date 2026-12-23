// 复制即译 intent.tsx — 快捷指令/分享菜单入口：读传入文本或剪贴板，翻译后写回剪贴板
import { Intent, Script } from 'scripting'
import { translateText } from './translate'

async function run() {
  let src = ''
  try {
    const p: any = (Intent as any).shortcutParameter
    if (p && p.type === 'text' && p.value) src = String(p.value)
  } catch {}
  if (!src) {
    try {
      const texts: any = (Intent as any).textsParameter
      if (Array.isArray(texts) && texts[0]) src = String(texts[0])
    } catch {}
  }
  if (!src) {
    try { src = (await Pasteboard.getString()) || '' } catch {}
  }
  try {
    const out = await translateText(src)
    try { await Pasteboard.setString(out) } catch {}
    Script.exit(Intent.text(out))
  } catch (e: any) {
    Script.exit(Intent.text('翻译失败：' + (e?.message || String(e))))
  }
}

void run()
