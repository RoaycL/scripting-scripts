import { fetch } from 'scripting'

export const SITE = 'https://surge.roayc.com/'
const KEY = 'surge-hub-catalog-v1'
export type Category = { id: string; name: string; icon: string; color: `#${string}` }
export type Entry = { id: string; name: string; desc: string; author: string; category: string; updated: string; url: string; installs: number; sec: Record<string, number>; hosts: string[]; hostCount: number; args: boolean }
export type Catalog = { categories: Category[]; modules: Entry[]; updated: string }
export const parts: Record<string, [string, `#${string}`]> = {
  Rule: ['规则', '#3B82C4'], Script: ['脚本', '#8B6FD1'], 'URL Rewrite': ['URL 重写', '#2FA39A'],
  'Map Local': ['本地映射', '#D9A12B'], 'Body Rewrite': ['正文重写', '#D96A5B'], 'Header Rewrite': ['请求头重写', '#C76BA6'],
  Host: ['本地 DNS', '#5BA85B'], Panel: ['面板', '#4FA9D6'], General: ['通用设置', '#7B8A9C'],
}
const icons: Record<string, string> = { wrench: 'wrench.and.screwdriver', shield: 'shield', subtitle: 'captions.bubble', bolt: 'bolt', phone: 'iphone', globe: 'globe', chart: 'chart.bar', check: 'checkmark.circle' }
const unknown: Category = { id: '', name: '未分类', icon: 'shippingbox', color: '#7B8A9C' }
export const categoryFor = (data: Catalog | null, id: string) => data?.categories.find(c => c.id === id) ?? unknown
const text = (value: unknown) => typeof value === 'string' ? value.trim() : ''
const count = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
export const date = (value: unknown) => /^\d{4}-\d{2}-\d{2}/.exec(text(value))?.[0] ?? ''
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
    modules.push({ id, name, desc: text(m.desc), author: text(m.author), category: text(m.category),
      updated: date(m.updated), url: text(m.url), installs: count(m.installs), sec, hosts,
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
  if (mode === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans'))
  return list
}
