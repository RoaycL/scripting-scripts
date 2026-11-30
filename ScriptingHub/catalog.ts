import { fetch } from 'scripting'

export const SITE_URL = 'https://scripting.roayc.com/'
/** 请求头里带上脚本名：网站据此识别来自 Scripting 的请求（访问统计不把它当爬虫） */
export const HEADERS = { 'User-Agent': 'ScriptingHub/1.5 (Scripting; iOS)' }
const CACHE_KEY = 'catalog-snapshot-v1'
const DIRECTORY_KEY = 'catalog-directory-v1'
const CONFIG_KEY = 'site-config-v1'

/** 网站横幅文案（后台“站点配置”里改的那几句） */
export type SiteConfig = { title: string; subtitle: string; warning: string }
export const DEFAULT_CONFIG: SiteConfig = {
  title: 'Scripting插件中心',
  subtitle: '收集网上的 Scripting 插件，浏览、搜索并一键导入。',
  warning: '',
}

export function cachedConfig(): SiteConfig {
  try { return Storage.get<SiteConfig>(CONFIG_KEY) ?? DEFAULT_CONFIG } catch { return DEFAULT_CONFIG }
}

export async function fetchConfig(): Promise<SiteConfig> {
  const response = await fetch(`${SITE_URL}api/config`, { timeout: 6, headers: HEADERS })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const body = await response.json()
  const data = body?.data ?? {}
  const config: SiteConfig = {
    title: clean(data.bannerTitle) || DEFAULT_CONFIG.title,
    subtitle: clean(data.bannerSubtitle) || DEFAULT_CONFIG.subtitle,
    warning: clean(data.warningMessage),
  }
  try { Storage.set(CONFIG_KEY, config) } catch { /* still use live text */ }
  return config
}

export type Plugin = {
  id: number
  name: string
  symbol?: string
  author: string
  version: string
  time: string
  rank: number | null
}
export type DirectoryPlugin = Plugin & { description: string; url: string }
export type Directory = { items: DirectoryPlugin[]; fetchedAt: number }
type Snapshot = { total: number; latest: Plugin[]; popular: Plugin[] }
export type Catalog = { snapshot: Snapshot | null; offline: boolean }

function clean(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

const knownSymbols = new Map<string, boolean>()

function resolveSymbol(symbol: unknown, icon: unknown): string {
  const raw = clean(icon)
  const svg = /\/SF-Symbol\/.*\/([a-z0-9.]+)\.svg(?:[?#].*)?$/i.exec(raw)?.[1]
  for (const name of [clean(symbol), svg, raw]) {
    if (!name || !/^[a-z0-9]+(?:\.[a-z0-9]+)*$/i.test(name)) continue
    if (!knownSymbols.has(name)) knownSymbols.set(name, UIImage.fromSFSymbol(name) !== null)
    if (knownSymbols.get(name)) return name
  }
  return 'puzzlepiece.extension'
}

export function formatDate(value?: string): string {
  const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?=$|[ T])/.exec(value ?? '')
  return match ? `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}` : ''
}

function compact(value: unknown): Plugin | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>
  const name = clean(item.name)
  const id = Number(item.id)
  if (!name || !Number.isSafeInteger(id) || id <= 0) return null
  return {
    id, name,
    symbol: resolveSymbol(item.symbol, item.icon),
    author: clean(item.author).replace(/\s*\(https?:\/\/[^)]*\)\s*$/i, ''),
    version: clean(item.version).replace(/^v/i, ''),
    time: clean(item.updateTime),
    rank: typeof item.hotRank === 'number' && item.hotRank > 0 ? item.hotRank : null,
  }
}

export function byLatest(a: Plugin, b: Plugin) {
  return b.time.localeCompare(a.time) || b.id - a.id
}

export function byPopular(a: Plugin, b: Plugin) {
  return (a.rank ?? Infinity) - (b.rank ?? Infinity) || byLatest(a, b)
}

async function fetchRows(): Promise<Record<string, unknown>[]> {
  const response = await fetch(`${SITE_URL}api/plugins`, { timeout: 8, headers: HEADERS })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const body = await response.json()
  if (body?.success !== true || !Array.isArray(body.data)) throw new Error('无效的插件列表')
  return body.data
}

export function cachedDirectory(): Directory | null {
  try { return Storage.get<Directory>(DIRECTORY_KEY) } catch { return null }
}

export async function fetchDirectory(): Promise<Directory> {
  const rows = await fetchRows()
  const items: DirectoryPlugin[] = []
  const seen = new Set<number>()
  for (const row of rows) {
    const item = compact(row)
    if (!item || seen.has(item.id)) continue
    seen.add(item.id)
    items.push({ ...item,
      description: typeof row.description === 'string' ? row.description.trim() : '',
      url: typeof row.url === 'string' ? row.url.trim() : '',
    })
  }
  if (!items.length && rows.length) throw new Error('插件字段不匹配')
  const directory = { items: items.sort(byLatest), fetchedAt: Date.now() }
  try { Storage.set(DIRECTORY_KEY, directory) } catch { /* still use live data */ }
  return directory
}

/** 网站上的“安装”会给插件记一次安装次数，脚本里安装也一样记，热门榜才准 */
export async function reportInstall(id: number) {
  try {
    await fetch(`${SITE_URL}api/plugins/${id}/install`, { method: 'POST', timeout: 5, headers: HEADERS })
  } catch { /* 记不上不影响安装 */ }
}

function cachedSnapshot(): Snapshot | null {
  try { return Storage.get<Snapshot>(CACHE_KEY) } catch { return null }
}

// 小组件只要前几条：优先用网站的精简接口（几 KB），网站还没有这个接口时退回整份列表
async function fetchTop(popular: boolean): Promise<{ total: number; items: Plugin[] }> {
  try {
    const response = await fetch(`${SITE_URL}api/plugins/widget?sort=${popular ? 'popular' : 'latest'}&limit=6`, { timeout: 8, headers: HEADERS })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const body = await response.json()
    const rows = body?.data?.items
    if (body?.success !== true || !Array.isArray(rows)) throw new Error('无效的精简列表')
    return { total: Number(body.data.total) || rows.length, items: rows.map(compact).filter((item: Plugin | null): item is Plugin => item !== null) }
  } catch (error) {
    console.warn('ScriptingHub: 精简接口不可用，改读整份列表', String(error))
    const rows = await fetchRows()
    const items = rows.map(compact).filter((item): item is Plugin => item !== null)
    if (!items.length && rows.length) throw new Error('插件字段不匹配')
    const sorted = popular ? items.filter(item => item.rank !== null).sort(byPopular) : items.sort(byLatest)
    return { total: items.length, items: sorted.slice(0, 6) }
  }
}

export async function loadCatalog(popular = false): Promise<Catalog> {
  const previous = cachedSnapshot()
  try {
    const { total, items } = await fetchTop(popular)
    const snapshot: Snapshot = {
      total,
      latest: popular ? previous?.latest ?? [] : items,
      popular: popular ? items : previous?.popular ?? [],
    }
    try { Storage.set(CACHE_KEY, snapshot) } catch { /* still present live data */ }
    return { snapshot, offline: false }
  } catch (error) {
    console.warn('ScriptingHub:', String(error))
    return { snapshot: previous, offline: true }
  }
}

// ---------- 投稿 ----------
export type PreviewRef = { id: number; name: string | null; author: string | null }
export type Preview = {
  url: string; name: string | null; author: string | null; version: string | null; description: string | null
  existing: PreviewRef | null; similar: PreviewRef[]
}

async function post(path: string, body: unknown) {
  const response = await fetch(`${SITE_URL}${path}`, {
    method: 'POST', timeout: 40,
    headers: { ...HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => null)
  if (!data?.success) throw new Error(data?.message || (response.status === 429 ? '操作太频繁，请稍后再试' : `HTTP ${response.status}`))
  return data.data
}

/** 读取链接里的脚本信息（不保存），并告诉你是否已收录、有没有名字相近的插件 */
export async function previewPlugin(url: string): Promise<Preview> {
  const d = await post('api/plugins/preview', { url: url.trim() })
  const ref = (w: any): PreviewRef => ({ id: Number(w?.id), name: w?.name ?? null, author: w?.author ?? null })
  return {
    url: d.url, name: d.name ?? null, author: d.author ?? null, version: d.version ?? null, description: d.description ?? null,
    existing: d.existing ? ref(d.existing) : null, similar: Array.isArray(d.similar) ? d.similar.map(ref) : [],
  }
}

/** 提交到插件中心，返回收录后的名称和是否原本就已收录 */
export async function submitPlugin(url: string): Promise<{ id: number; name: string; existed: boolean }> {
  const d = await post('api/upload/submit', { url: url.trim() })
  return { id: Number(d.id), name: String(d.name ?? ''), existed: d.existed === true }
}
