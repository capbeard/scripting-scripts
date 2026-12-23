// 复制即译 translate.ts — 配置存取（Key 只存本机钥匙串）+ 调 Magpie/WorkBuddy 翻译
import { fetch as sFetch } from 'scripting'

export const DEFAULT_BASE_URL = 'http://100.91.246.79:3425/v1'
export const MODELS = [
  { id: 'workbuddy/deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash（快，约 2 秒，默认）' },
  { id: 'workbuddy/balanced-model', name: 'Balanced（均衡）' },
  { id: 'workbuddy/deep-model', name: 'Deep（最强，慢，约 30 秒+）' },
]

const K_KEY = 'clip_translate_gateway_key'
const K_BASE = 'clip_translate_base_url'
const K_MODEL = 'clip_translate_model'

function kget(k: string): string {
  try {
    if (Keychain.contains(k)) return (Keychain.get(k) || '').trim()
  } catch {}
  return ''
}
function kset(k: string, v: string) {
  try {
    if (v.trim()) Keychain.set(k, v.trim(), { accessibility: 'first_unlock_this_device' })
    else Keychain.remove(k)
  } catch {}
}

export const getKey = () => kget(K_KEY)
export const setKey = (v: string) => kset(K_KEY, v)
export const getBaseUrl = () => kget(K_BASE) || DEFAULT_BASE_URL
export const setBaseUrl = (v: string) => kset(K_BASE, v)
export const getModel = () => kget(K_MODEL) || MODELS[0].id
export const setModel = (v: string) => kset(K_MODEL, v)

const SYSTEM_PROMPT = [
  'You are a professional translator for workplace chat (manufacturing / PMC context).',
  'Detect the source language: if the text is Chinese, translate it into Vietnamese;',
  'if it is Vietnamese or any other language, translate it into Simplified Chinese.',
  'Preserve numbers, dates, quantities, part numbers, model names and units exactly.',
  'Keep the tone polite, concise and natural, like a real colleague message.',
  'Output ONLY the translation. No explanations, no quotes, no original text.',
].join(' ')

export async function translateText(text: string): Promise<string> {
  const src = (text || '').trim()
  if (!src) throw new Error('剪贴板是空的，先复制要翻译的文字')
  const key = getKey()
  if (!key) throw new Error('还没填 Gateway Key，先打开「复制即译」脚本填写')
  const url = getBaseUrl().replace(/\/+$/, '') + '/chat/completions'
  const res: any = await sFetch(url, {
    method: 'POST',
    timeout: 90,
    allowInsecureRequest: true,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + key,
    },
    body: JSON.stringify({
      model: getModel(),
      temperature: 0.2,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: src },
      ],
    }),
  } as any)
  const status = res?.status ?? res?.statusCode ?? 0
  let data: any = null
  try { data = await res.json() } catch {}
  if (status && (status < 200 || status >= 300)) {
    if (status === 401) throw new Error('Key 不对（401），检查 Gateway Key')
    throw new Error('请求失败 HTTP ' + status + (data?.error?.message ? '：' + data.error.message : ''))
  }
  const out = data?.choices?.[0]?.message?.content
  if (!out || !String(out).trim()) throw new Error('模型没返回译文，稍后再试')
  return String(out).trim()
}
