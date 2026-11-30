import { fetch } from 'scripting'

export const SITE = 'https://surge.roayc.com/'
const KEY = 'surge-hub-catalog-v2'
const WIDGET_KEY = 'surge-hub-widget-v1'
/** 请求头带上脚本名：网站据此知道请求来自 Apple 设备上的 Scripting，安装次数才会计入 */
export const HEADERS = { 'User-Agent': 'Surge Module Hub/1.3 (Scripting; iOS)' }
export type Category = { id: string; name: string; icon: string; color: `#${string}` }
export type Entry = { id: string; name: string; series: string; title: string; desc: string; author: string; category: string; updated: string; url: string; home: string; icon: string; installs: number; sec: Record<string, number>; hosts: string[]; hostCount: number; args: boolean }
export type Catalog = { categories: Category[]; modules: Entry[]; updated: string; total: number }
export const parts: Record<string, [string, `#${string}`]> = {
  Rule: ['规则', '#3B82C4'], Script: ['脚本', '#8B6FD1'], 'URL Rewrite': ['URL 重写', '#2FA39A'],
  'Map Local': ['本地映射', '#D9A12B'], 'Body Rewrite': ['正文重写', '#D96A5B'], 'Header Rewrite': ['请求头重写', '#C76BA6'],
  Host: ['本地 DNS', '#5BA85B'], Panel: ['面板', '#4FA9D6'], General: ['通用设置', '#7B8A9C'],
}
const icons: Record<string, string> = { wrench: 'wrench.and.screwdriver', shield: 'checkmark.shield', subtitle: 'captions.bubble', bolt: 'bolt', phone: 'iphone', globe: 'globe', chart: 'chart.bar', check: 'checkmark.circle', play: 'play.rectangle', music: 'music.note', lock: 'lock', star: 'star', box: 'shippingbox' }
const unknown: Category = { id: '', name: '未分类', icon: 'shippingbox', color: '#7B8A9C' }
export const categoryFor = (data: Catalog | null, id: string) => data?.categories.find(c => c.id === id) ?? unknown
const text = (value: unknown) => typeof value === 'string' ? value.trim() : ''
const count = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
export const date = (value: unknown) => /^\d{4}-\d{2}-\d{2}/.exec(text(value))?.[0] ?? ''
const https = (value: unknown) => /^https:\/\//i.test(text(value)) ? text(value) : ''
// 图标可能是网站上的相对路径（/assets/module-icons/…），补成完整地址
const iconUrl = (value: unknown) => /^\/[\w/.-]+$/.test(text(value)) ? SITE + text(value).slice(1) : https(value)
// 和网站一样：去掉名字里的装饰 emoji；“DualSubs: YouTube”这类拆成系列名和标题
const strip = (value: string) => value.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u20E3\uF8FF]/gu, '').replace(/\s+/g, ' ').trim()
function splitName(name: string) {
  const i = name.search(/[:：]/)
  const a = i > 0 ? strip(name.slice(0, i)) : '', b = i > 0 ? strip(name.slice(i + 1)) : ''
  return a && b && !/\s/.test(a) ? { series: a, title: b } : { series: '', title: strip(name) || name }
}
/** 分类色的 15% 浅底，和网站图标底色一致 */
export function wash(hex: string, alpha = 0.15) {
  const m = /^#([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return m ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${alpha})` : `rgba(123,138,156,${alpha})`
}
export const source = (url: string) => /^https:\/\/([a-z0-9.-]+)(?::\d+)?(?:[/?#]|$)/i.exec(url)?.[1] ?? ''

function parse(doc: any): Catalog {
  if (!Array.isArray(doc?.modules) || !Array.isArray(doc?.categories)) throw new Error('目录格式无效')
  const categories: Category[] = doc.categories.filter((c: any) => text(c?.id) && text(c?.name)).map((c: any) => ({
    id: text(c.id), name: text(c.name), icon: icons[text(c.icon)] || 'shippingbox', color: /^#[a-f\d]{6}$/i.test(c.color) ? c.color : unknown.color,
  }))
  const modules: Entry[] = []
  const seen = new Set<string>()
  for (const m of doc.modules) {
    if (!m || m.hidden) continue
    const id = text(m.id), name = text(m.name)
    if (!id || !name || seen.has(id)) continue
    seen.add(id)
    const sec: Record<string, number> = {}
    for (const key of Object.keys(parts)) { const n = count(m.sec?.[key]); if (n) sec[key] = n }
    const hosts: string[] = Array.isArray(m.hosts) ? m.hosts.map(text).filter(Boolean) : []
    modules.push({ id, name, ...splitName(name), desc: text(m.desc), author: text(m.author), category: text(m.category),
      updated: date(m.updated), url: text(m.url), home: https(m.home), icon: iconUrl(m.icon), installs: count(m.installs), sec, hosts,
      hostCount: Math.max(hosts.length, count(m.hostCount)), args: m.args === true })
  }
  return { categories, modules, updated: date(doc.updatedAt), total: count(doc.total) || modules.length }
}

export function cached(): Catalog | null {
  try { return Storage.get<Catalog>(KEY) } catch { return null }
}

export async function sync(): Promise<Catalog> {
  for (const path of ['api/modules', 'data/modules.json']) {
    try {
      const response = await fetch(SITE + path, { timeout: 8, headers: HEADERS })
      if (!response.ok) continue
      const catalog = parse(await response.json())
      try { Storage.set(KEY, catalog) } catch { /* live data is still usable */ }
      return catalog
    } catch { /* try the site's public fallback */ }
  }
  throw new Error('无法连接模块目录')
}

// “最新”按目录顺序：后台新加的模块排在最前，和网站的默认排序一致。
// 不按更新日期排，因为绝大多数模块没有日期，按日期排会让少数有日期的旧模块压在最前面。
export function sorted(entries: Entry[], mode: string) {
  const list = entries.slice()
  if (mode === 'hot') list.sort((a, b) => b.installs - a.installs)
  if (mode === 'updated') list.sort((a, b) => b.updated.localeCompare(a.updated))
  if (mode === 'name') list.sort((a, b) => a.title.localeCompare(b.title, 'zh-Hans'))
  return list
}

export function cachedWidget(hot: boolean): Catalog | null {
  try { return Storage.get<Catalog>(`${WIDGET_KEY}-${hot ? 'hot' : 'latest'}`) } catch { return null }
}

// 小组件只要前几条：优先用网站的精简接口（几 KB），网站还没有这个接口时退回整份目录（约 700KB）
export async function syncWidget(hot: boolean): Promise<Catalog> {
  let catalog: Catalog
  try {
    const response = await fetch(`${SITE}api/widget?sort=${hot ? 'hot' : 'latest'}&limit=6`, { timeout: 8, headers: HEADERS })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    catalog = parse(await response.json())
  } catch {
    const full = await sync()
    catalog = { ...full, modules: sorted(full.modules, hot ? 'hot' : 'latest').slice(0, 6), total: full.modules.length }
  }
  try { Storage.set(`${WIDGET_KEY}-${hot ? 'hot' : 'latest'}`, catalog) } catch { /* live data is still usable */ }
  return catalog
}

/** 网站上的“安装”会给模块记一次安装次数，脚本里安装也一样记，热门榜才准 */
export async function reportInstall(id: string) {
  try {
    await fetch(`${SITE}api/install`, {
      method: 'POST', timeout: 5,
      headers: { ...HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
  } catch { /* 记不上不影响安装 */ }
}
