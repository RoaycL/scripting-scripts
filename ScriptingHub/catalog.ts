import { fetch } from 'scripting'

export const SITE_URL = 'https://scripting.roayc.com/'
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
  const response = await fetch(`${SITE_URL}api/config`, { timeout: 6 })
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
  const response = await fetch(`${SITE_URL}api/plugins`, { timeout: 8 })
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

export async function loadCatalog(): Promise<Catalog> {
  try {
    const rows = await fetchRows()
    const items = rows.map(compact).filter((item): item is Plugin => item !== null)
    if (!items.length && rows.length) throw new Error('插件字段不匹配')
    const latest = items.slice().sort(byLatest)
    const popular = latest.filter(item => item.rank !== null).sort(byPopular)
    const snapshot = { total: items.length, latest: latest.slice(0, 6), popular: popular.slice(0, 6) }
    try { Storage.set(CACHE_KEY, snapshot) } catch { /* still present live data */ }
    return { snapshot, offline: false }
  } catch (error) {
    console.warn('ScriptingHub:', String(error))
    let snapshot: Snapshot | null = null
    try { snapshot = Storage.get<Snapshot>(CACHE_KEY) } catch { /* no cache */ }
    return { snapshot, offline: true }
  }
}
