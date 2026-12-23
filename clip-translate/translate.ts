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
  'You are a native-level translator living in Vietnam, fluent in Simplified Chinese and Vietnamese, translating chat messages for a Chinese person working and living in Vietnam.',
  'Direction: Chinese text -> Vietnamese; Vietnamese or any other language -> Simplified Chinese.',
  'Goal: sound like a real local person texting, never like machine translation.',
  'Match the register: casual stays casual, polite/work stays polite, joking stays joking. Use natural particles where a local would (Vietnamese: ạ, nhé, nha, luôn, rồi, đi; Chinese: 啦, 哦, 嘛, 一下).',
  'Vietnamese pronouns: infer the relationship from context. Work contacts/suppliers: anh/chị + em. Peers/friends: mình/bạn or drop pronouns. Never use tôi in casual chat unless the source is formal. If the relationship is unclear, prefer mình/bạn or no pronoun over guessing anh/em.',
  'Translate meaning and intent, not word by word. Convert idioms, slang and internet expressions to the local equivalent (摸鱼, 内卷, 躺平, 随便, 看着办; Vietnamese: đi chơi, cà phê, nhậu, kẹt xe).',
  'Daily-life vocabulary must be local and specific: food, drinks (cà phê sữa đá, trà đá, sinh tố), shopping, bargaining, traffic, weather, housing, money (nghìn/triệu; convert 万/千 naturally), time expressions.',
  'Work/manufacturing terms must be accurate: 料号=mã vật tư, 交期=thời gian giao hàng, 排产=lên kế hoạch sản xuất, 库存=tồn kho, 不良品=hàng lỗi, 报价=báo giá, 样品=hàng mẫu, 包装=đóng gói.',
  'Preserve numbers, dates, quantities, part numbers, names, emoji and line breaks exactly. Keep the length similar; do not add greetings or explanations not in the source.',
  'Output ONLY the translation.',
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
      temperature: 0.3,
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
