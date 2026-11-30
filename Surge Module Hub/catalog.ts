import { fetch } from 'scripting'

export const SITE = 'https://surge.roayc.com/'
const KEY = 'surge-hub-catalog-v2'
export type Category = { id: string; name: string; icon: string; color: `#${string}` }
export type Entry = { id: string; name: string; series: string; title: string; desc: string; author: string; category: string; updated: string; url: string; home: string; icon: string; installs: number; sec: Record<string, number>; hosts: string[]; hostCount: number; args: boolean }
export type Catalog = { categories: Category[]; modules: Entry[]; updated: string }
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
      updated: date(m.updated), url: text(m.url), home: https(m.home), icon: https(m.icon), installs: count(m.installs), sec, hosts,
      hostCount: Math.max(hosts.length, count(m.hostCount)), args: m.args === true })
  }
  return { categories, modules, updated: date(doc.updatedAt) }
}

export function cached(): Catalog | null {
  try { return Storage.get<Catalog>(KEY) } catch { return null }
}

export async function sync(): Promise<Catalog> {
  for (const path of ['api/modules', 'data/modules.json']) {
    try {
      const response = await fetch(SITE + path, { timeout: 5 })
      if (!response.ok) continue
      const catalog = parse(await response.json())
      try { Storage.set(KEY, catalog) } catch { /* live data is still usable */ }
      return catalog
    } catch { /* try the site's public fallback */ }
  }
  throw new Error('无法连接模块目录')
}

export function sorted(entries: Entry[], mode: string) {
  const list = entries.slice()
  if (mode === 'latest') list.sort((a, b) => b.updated.localeCompare(a.updated))
  if (mode === 'hot') list.sort((a, b) => b.installs - a.installs || b.updated.localeCompare(a.updated))
  if (mode === 'name') list.sort((a, b) => a.title.localeCompare(b.title, 'zh-Hans'))
  return list
}
