// Surge HTTP API（只读）：/v1/outbound、/v1/traffic、/v1/metrics、
// /v1/requests/active、/v1/policy_groups。鉴权头 X-Key，仅做 GET，不修改配置。
//
// 说明：/v1/outbound、/v1/traffic、/v1/metrics 已在 Surge 6.1.0 实测；
// /v1/requests/active 与 /v1/policy_groups 结构未实测，全部防御性解析，
// 读不到就降级为空/未知，绝不抛错让小组件白屏。
import { httpJson, httpText } from "./net"
import type { SurgeInfo } from "./types"
import type { Settings } from "./store"

export type SurgeState = { info: SurgeInfo | null; error: string; detail: string }

type Proxy = { type?: string; now?: string; all?: string[] }
type Proxies = Record<string, Proxy>

/** 活跃连接条目：字段名不确定，全部宽松取。 */
type Conn = Record<string, any>

const MODES: Record<string, string> = { rule: "规则分流", global: "全局代理", direct: "全部直连" }
const GROUP_TYPES = /selector|urltest|url-test|fallback|loadbalance|load-balance|relay|smart|subnet|ssid/i
const LOCAL_POLICIES = /^(DIRECT|REJECT|REJECT-DROP|REJECT-TINYGIF|QUIC-BLOCK|PASS|COMPATIBLE)$/i
const REJECT_POLICIES = /^(REJECT|REJECT-DROP|REJECT-TINYGIF|QUIC-BLOCK|PASS|COMPATIBLE)$/i

function apiBase(settings: Settings): string {
  const host = settings.surgeHost.trim() || "127.0.0.1"
  // 地址仅接收主机名/IP，避免密钥被带到意外路径或 URL userinfo。
  if (!/^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])$/i.test(host)) throw new Error("地址应只填写主机名或 IP")
  return `http://${host}:${settings.surgePort || 6171}`
}

function headers(settings: Settings): Record<string, string> {
  return settings.surgeKey ? { "X-Key": settings.surgeKey } : {}
}

export function isGroupType(type: string): boolean {
  return GROUP_TYPES.test(String(type || ""))
}

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) && n > 0 ? n : 0
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim()
}

/** 顺着策略组的 now 往下钻到真正的节点。 */
export function resolveSelection(proxies: Proxies, start: string): { node: string; protocol: string } | null {
  let current = start
  const visited = new Set<string>()
  while (current && !visited.has(current) && visited.size < 32) {
    visited.add(current)
    const entry = proxies[current]
    if (!entry || typeof entry !== "object") {
      // 不在组表里：当作叶子节点名（Surge 节点不在 policy_groups 里出现）
      return visited.size > 1 || start !== current ? { node: current, protocol: "" } : null
    }
    if (Array.isArray(entry.all) || isGroupType(entry.type || "")) {
      if (!entry.now) return null
      current = entry.now
      continue
    }
    return { node: current, protocol: entry.type || "" }
  }
  return null
}

/** 从链找出真正的出口节点与最内层策略组。链顺序假定为 [节点, 上层组 …]。 */
export function parseChains(proxies: Proxies, chains: string[] | undefined): { node: string; group: string; protocol: string } | null {
  const list = Array.isArray(chains) ? chains.filter(Boolean) : []
  if (!list.length) return null

  let node = ""
  let group = ""

  for (const name of list) {
    if (LOCAL_POLICIES.test(name)) return null
    const type = proxies[name]?.type || ""
    if (isGroupType(type) || (proxies[name] && Array.isArray(proxies[name].all))) {
      if (!group) group = name
      continue
    }
    if (!node) {
      node = name
    } else if (!group) {
      // 链里节点之后的第一个名字按策略组处理（组表读不到时也不丢组名）
      group = name
    }
  }

  if (!node) {
    for (const name of list) {
      const resolved = resolveSelection(proxies, name)
      if (resolved) return { node: resolved.node, group: group || name, protocol: resolved.protocol }
    }
    return null
  }

  return { node, group: group || node, protocol: proxies[node]?.type || "" }
}

function normalizeHost(value: unknown): string {
  let text = str(value).toLowerCase()
  const matched = text.match(/^https?:\/\/([^/?#]+)/)
  if (matched) text = matched[1]
  return text.replace(/:\d+$/, "").replace(/^www\./, "")
}

export type OutboundStat = { node: string; group: string; protocol: string; count: number; bytes: number }

/** 从活跃连接条目里宽松取 host / 策略 / 策略组 / 字节数。 */
function connHost(conn: Conn): string {
  const raw =
    conn.URL || conn.url || conn.host || conn.hostname || conn.domain ||
    conn.destination || conn.remoteHost || conn.metadata?.host || conn.request?.url || ""
  return normalizeHost(raw)
}

function connPolicy(conn: Conn): string {
  return str(
    conn.policy || conn.policyName || conn.outbound || conn.proxy || conn.node ||
    conn.finalPolicy || conn.matchedPolicy || ""
  )
}

function connGroup(conn: Conn): string {
  return str(conn.policyGroup || conn.group || conn.rulePolicy || conn.rule || "")
}

function connBytes(conn: Conn): number {
  return (
    num(conn.inBytes) + num(conn.outBytes) + num(conn.download) + num(conn.upload) +
    num(conn.bytesIn) + num(conn.bytesOut) + num(conn.received) + num(conn.sent)
  )
}

function connChains(conn: Conn): string[] {
  if (Array.isArray(conn.chains)) return conn.chains.map(str).filter(Boolean)
  if (Array.isArray(conn.chain)) return conn.chain.map(str).filter(Boolean)
  const policy = connPolicy(conn)
  const group = connGroup(conn)
  const list: string[] = []
  if (policy) list.push(policy)
  if (group && group !== policy) list.push(group)
  return list
}

/** 统计活跃连接的出口分布，按流量+连接数排出主导出口。 */
export function summarizeConnections(proxies: Proxies, conns: Conn[]): {
  outbound: OutboundStat | null
  byHost: Map<string, OutboundStat>
  groups: Map<string, number>
  active: number
} {
  const stats = new Map<string, OutboundStat>()
  const byHost = new Map<string, OutboundStat>()
  const groups = new Map<string, number>()
  let active = 0

  for (const conn of conns) {
    if (!conn || typeof conn !== "object") continue
    const parsed = parseChains(proxies, connChains(conn))
    if (!parsed) continue
    active += 1

    const bytes = connBytes(conn)
    const prev = stats.get(parsed.node)
    if (prev) {
      prev.count += 1
      prev.bytes += bytes
    } else {
      stats.set(parsed.node, { ...parsed, count: 1, bytes })
    }

    if (parsed.group) groups.set(parsed.group, (groups.get(parsed.group) || 0) + 1)

    const host = connHost(conn)
    if (host) {
      const old = byHost.get(host)
      if (!old || old.bytes < bytes) byHost.set(host, { ...parsed, count: 1, bytes })
    }
  }

  let outbound: OutboundStat | null = null
  for (const stat of stats.values()) {
    if (
      !outbound ||
      stat.bytes > outbound.bytes ||
      (stat.bytes === outbound.bytes && stat.count > outbound.count)
    ) {
      outbound = stat
    }
  }

  return { outbound, byHost, groups, active }
}

/** 被其他组引用最多、且有明确 now 的策略组（用作默认观察组）。 */
export function busiestGroup(proxies: Proxies): string {
  const refs = new Map<string, number>()
  for (const [name, entry] of Object.entries(proxies)) {
    if (!entry || typeof entry !== "object") continue
    if (!isGroupType(entry.type || "") && !Array.isArray(entry.all)) continue
    const target = entry.now
    if (!target) continue
    const child = proxies[target]
    if (child && (isGroupType(child.type || "") || Array.isArray(child.all))) {
      refs.set(name, (refs.get(name) || 0) + 1)
    }
  }
  let best = ""
  let bestCount = 0
  for (const [name, count] of refs) {
    if (count > bestCount) {
      best = name
      bestCount = count
    }
  }
  if (best) return best
  // 兜底：第一个有 now 的组
  for (const [name, entry] of Object.entries(proxies)) {
    if (entry && entry.now) return name
  }
  return ""
}

/** /v1/policy_groups 防御性解析 → 统一成 {组名: {type, now, all}}。 */
export function parsePolicyGroups(data: any): Proxies {
  const out: Proxies = {}
  if (!data || typeof data !== "object") return out

  const addGroup = (name: string, entry: any) => {
    if (!name || !entry || typeof entry !== "object") return
    const membersRaw = entry.members || entry.all || entry.policies || entry.proxies || entry.children || []
    const all: string[] = Array.isArray(membersRaw)
      ? membersRaw.map((m: any) => (typeof m === "string" ? m : str(m?.name || m?.policy || m?.id))).filter(Boolean)
      : []
    const now = str(entry.selected || entry.now || entry.current || entry.selection || "")
    out[name] = { type: str(entry.type) || "select", now: now || undefined, all }
  }

  const list = Array.isArray(data)
    ? data
    : Array.isArray(data.groups)
      ? data.groups
      : Array.isArray(data.policy_groups)
        ? data.policy_groups
        : Array.isArray(data.policyGroups)
          ? data.policyGroups
          : null

  if (list) {
    for (const item of list) {
      if (item && typeof item === "object") addGroup(str(item.name || item.group || item.id), item)
    }
    return out
  }

  // 字典形态：{组名: {...}}
  const dict = data.groups && typeof data.groups === "object" ? data.groups : data
  for (const [name, entry] of Object.entries(dict)) addGroup(name, entry)
  return out
}

/** /v1/requests/active 防御性解析 → 连接条目数组。 */
export function parseActiveRequests(data: any): Conn[] {
  if (Array.isArray(data)) return data.filter((x) => x && typeof x === "object")
  if (!data || typeof data !== "object") return []
  for (const key of ["requests", "active", "connections", "items", "list"]) {
    if (Array.isArray(data[key])) return data[key].filter((x: any) => x && typeof x === "object")
  }
  return []
}

/** /v1/traffic：interface 非 lo0 求和累计下载/上传；无 interface 时退回 connector 求和。 */
export function parseTraffic(data: any): { download: number; upload: number; topPolicy: string; directBytes: number; proxyBytes: number } {
  let download = 0
  let upload = 0
  let topPolicy = ""
  let topBytes = 0
  let directBytes = 0
  let proxyBytes = 0
  if (!data || typeof data !== "object") return { download, upload, topPolicy, directBytes, proxyBytes }

  const iface = data.interface && typeof data.interface === "object" ? data.interface : null
  if (iface) {
    for (const [name, entry] of Object.entries<any>(iface)) {
      if (name === "lo0" || !entry || typeof entry !== "object") continue
      download += num(entry.in)
      upload += num(entry.out)
    }
  }

  const connector = data.connector && typeof data.connector === "object" ? data.connector : null
  if (connector) {
    let cDown = 0
    let cUp = 0
    for (const [name, entry] of Object.entries<any>(connector)) {
      if (!entry || typeof entry !== "object") continue
      const inn = num(entry.in)
      const out = num(entry.out)
      cDown += inn
      cUp += out
      if (/^DIRECT$/i.test(name)) directBytes += inn + out
      else if (!REJECT_POLICIES.test(name)) proxyBytes += inn + out
      if (!REJECT_POLICIES.test(name) && inn + out > topBytes) {
        topBytes = inn + out
        topPolicy = name
      }
    }
    if (!download && !upload) {
      download = cDown
      upload = cUp
    }
  }

  return { download, upload, topPolicy, directBytes, proxyBytes }
}

/** /v1/metrics Prometheus 文本：内存 / 活跃请求 / DNS 缓存 / 运行时间。 */
export function parseMetrics(text: string): {
  memoryBytes?: number
  activeRequests?: number
  dnsCache?: number
  uptimeSeconds?: number
} {
  const out: ReturnType<typeof parseMetrics> = {}
  if (!text) return out
  const grab = (name: string): number | undefined => {
    const matched = text.match(new RegExp(`^${name}(?:\\{[^}]*\\})?\\s+([0-9.eE+-]+)`, "m"))
    if (!matched) return undefined
    const value = Number(matched[1])
    return Number.isFinite(value) ? value : undefined
  }
  out.memoryBytes = grab("surge_memory_bytes")
  out.activeRequests = grab("surge_active_requests")
  out.dnsCache = grab("surge_dns_cache_entries")
  out.uptimeSeconds = grab("surge_uptime_seconds")
  return out
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  let value = bytes
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  return `${value < 10 && index > 0 ? value.toFixed(1) : Math.round(value)} ${units[index]}`
}

export async function readSurgeState(settings: Settings): Promise<SurgeState> {
  if (!settings.apiEnabled) {
    return { info: null, error: "未启用 Surge API", detail: "仍可使用本机自测" }
  }

  let base: string
  try {
    base = apiBase(settings)
  } catch (_) {
    return { info: null, error: "API 地址无效", detail: "请仅填写主机名或 IP" }
  }

  const auth = headers(settings)
  const [outbound, traffic, metrics, active, groups] = await Promise.all([
    httpJson<any>(`${base}/v1/outbound`, 1500, auth),
    httpJson<any>(`${base}/v1/traffic`, 1500, auth),
    httpText(`${base}/v1/metrics`, 1500, auth),
    httpJson<any>(`${base}/v1/requests/active`, 1800, auth),
    httpJson<any>(`${base}/v1/policy_groups`, 1500, auth),
  ])

  if ([outbound, traffic, active, groups].some((r) => r.status === 401 || r.status === 403) || metrics.status === 401 || metrics.status === 403) {
    return { info: null, error: "API 认证失败或无权限", detail: "请检查 X-Key 密钥与 http-api 配置" }
  }

  const anyOk = outbound.ok || traffic.ok || metrics.ok || active.ok || groups.ok
  if (!anyOk) {
    return {
      info: null,
      error: "无法连接 Surge API",
      detail: `请确认 Surge 已开启且配置含 http-api（/v1/outbound HTTP ${outbound.status || "无响应"}）`,
    }
  }

  const modeRaw = outbound.ok ? str(outbound.data?.mode).toLowerCase() : ""
  const mode = MODES[modeRaw] || modeRaw || "未知"
  const proxies = groups.ok ? parsePolicyGroups(groups.data) : {}
  const conns = active.ok ? parseActiveRequests(active.data) : []
  const trafficInfo = traffic.ok ? parseTraffic(traffic.data) : { download: 0, upload: 0, topPolicy: "", directBytes: 0, proxyBytes: 0 }
  const metricsInfo = metrics.ok ? parseMetrics(metrics.text) : {}

  const stats: Partial<SurgeInfo> = {
    downloadBytes: trafficInfo.download || undefined,
    uploadBytes: trafficInfo.upload || undefined,
    memoryBytes: metricsInfo.memoryBytes,
    dnsCache: metricsInfo.dnsCache,
    uptimeSeconds: metricsInfo.uptimeSeconds,
  }
  // 活跃数优先 metrics 的 surge_active_requests，其次活跃连接条数
  const activeCount =
    typeof metricsInfo.activeRequests === "number" ? metricsInfo.activeRequests : conns.length || undefined

  if (modeRaw === "direct") {
    return {
      info: { mode, policy: "DIRECT", node: "全部直连", protocol: "Direct", source: "direct", active: activeCount, ...stats },
      error: "",
      detail: `活跃连接：${activeCount ?? "未知"}（仅当前连接，不含历史）`,
    }
  }

  const summary = summarizeConnections(proxies, conns)
  const wanted = settings.policyGroup.trim()

  // 直连流量占主导（默认直连配置）：出口就是 DIRECT，不要拿次要代理节点误报
  if (!wanted && trafficInfo.directBytes > 0 && trafficInfo.directBytes >= trafficInfo.proxyBytes) {
    return {
      info: { mode, policy: "DIRECT", node: "DIRECT 直连", protocol: "Direct", source: "direct", active: activeCount, ...stats },
      error: "",
      detail: `累计流量以直连为主（直连 ${formatBytes(trafficInfo.directBytes)} / 代理 ${formatBytes(trafficInfo.proxyBytes)}）`,
    }
  }
  const autoGroup = wanted || busiestGroup(proxies)

  // ① 活跃连接里的真实出口优先
  let primary: OutboundStat | null = summary.outbound
  if (wanted) {
    const fromConn = Array.from(summary.byHost.values()).find((item) => item.group === wanted)
    if (fromConn) primary = fromConn
    else {
      const resolved = resolveSelection(proxies, wanted)
      if (resolved) primary = { ...resolved, group: wanted, count: 0, bytes: 0 }
    }
  }

  // ② 策略组链
  if (!primary && autoGroup) {
    const resolved = resolveSelection(proxies, autoGroup)
    if (resolved) primary = { ...resolved, group: autoGroup, count: 0, bytes: 0 }
  }

  // ③ 累计流量最大的策略（引擎启动以来，含 DIRECT）
  if (!primary && trafficInfo.topPolicy) {
    primary = { node: trafficInfo.topPolicy, group: "", protocol: "", count: 0, bytes: 0 }
  }

  if (!primary) {
    // 降级：模式/统计照常展示，出口未知，不白屏
    return {
      info: { mode, policy: "", node: "", protocol: "", active: activeCount, ...stats },
      error: "没有可用的出口信息",
      detail: `活跃连接：${activeCount ?? "未知"}；策略组 ${Object.keys(proxies).length} 个`,
    }
  }

  const fromConnections = primary.count > 0
  const detail = fromConnections
    ? `实时出口来自 ${summary.active} 条活跃连接（${primary.count} 条走该节点${primary.bytes ? `，累计 ${formatBytes(primary.bytes)}` : ""}）；不含历史记录`
    : `出口来自策略组链：${primary.group || "累计流量"} → ${primary.node}（当前无走代理的活跃连接）`

  return {
    info: {
      mode,
      policy: primary.group || autoGroup || "",
      node: primary.node,
      protocol: primary.protocol,
      source: fromConnections ? "connections" : "policy-chain",
      active: activeCount,
      ...stats,
    },
    error: "",
    detail,
  }
}

export async function fetchSurgeState(settings: Settings): Promise<SurgeInfo | null> {
  try {
    return (await readSurgeState(settings)).info
  } catch (_) {
    return null
  }
}

/**
 * 按域名把每条探测服务对回活跃连接里真实使用的出口节点。
 * 返回 Map<host, 节点信息>；没有命中就留空，由调用方回退到主出口。
 */
export async function fetchServicePolicies(
  settings: Settings,
  hosts: string[]
): Promise<Map<string, { node: string; group: string; protocol: string }>> {
  const map = new Map<string, { node: string; group: string; protocol: string }>()
  if (!settings.apiEnabled || !Array.isArray(hosts) || hosts.length === 0) return map

  let base: string
  try {
    base = apiBase(settings)
  } catch (_) {
    return map
  }

  try {
    const [groups, active] = await Promise.all([
      httpJson<any>(`${base}/v1/policy_groups`, 1500, headers(settings)),
      httpJson<any>(`${base}/v1/requests/active`, 1800, headers(settings)),
    ])
    if (!active.ok) return map

    const proxies = groups.ok ? parsePolicyGroups(groups.data) : {}
    const summary = summarizeConnections(proxies, parseActiveRequests(active.data))

    for (const wanted of hosts) {
      const target = normalizeHost(wanted)
      if (!target) continue
      for (const [host, stat] of summary.byHost) {
        if (host !== target && !host.endsWith(`.${target}`)) continue
        map.set(target, { node: stat.node, group: stat.group, protocol: stat.protocol })
        break
      }
    }
  } catch (_) {
    return map
  }

  return map
}

/* ------------------------------------------------------------------ */
/* 服务归属：活跃连接实测优先，未命中回退到当前出口节点                 */
/* ------------------------------------------------------------------ */

export function hostOf(url: string): string {
  const matched = String(url || "").match(/^https?:\/\/([^/?#]+)/i)
  return normalizeHost(matched ? matched[1] : "")
}

export type PolicyHit = { node: string; group: string; protocol: string }

/**
 * 把出口信息写到每条服务上：
 * - 活跃连接里按域名命中 → 标「实测」；
 * - 未命中则用当前出口节点回退（source 留空），避免出现空白/未知。
 */
export function attachServicePolicies<T extends { id: string; policy?: string; policyGroup?: string; policySource?: "connections" | "" }>(
  items: T[],
  defs: { id: string; url: string }[],
  hits: Map<string, PolicyHit>,
  fallback: PolicyHit | null
): T[] {
  const byId = new Map(defs.map((item) => [item.id, hostOf(item.url)]))
  return items.map((item) => {
    const host = byId.get(item.id) || ""
    const hit = host ? hits.get(host) : undefined
    if (hit) {
      return { ...item, policy: hit.node, policyGroup: hit.group, policySource: "connections" as const }
    }
    if (fallback && fallback.node) {
      return { ...item, policy: fallback.node, policyGroup: fallback.group, policySource: "" as const }
    }
    return item
  })
}
