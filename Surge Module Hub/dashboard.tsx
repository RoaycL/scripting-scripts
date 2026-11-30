import { Button, Divider, HStack, Image, LazyVStack, Link, Navigation, NavigationLink, NavigationStack, Picker, ProgressView, Script, ScrollView, Spacer, Text, TextField, VStack, Widget, useEffect, useState } from 'scripting'
import type { DynamicShapeStyle, LinearGradient } from 'scripting'
import { SITE, cached, categoryFor, parts, sorted, source, sync } from './catalog'
import type { Catalog, Category, Entry } from './catalog'

const paper = { light: '#F5F3FA', dark: '#0E1014' } satisfies DynamicShapeStyle
const card = { light: '#FFFFFF', dark: '#171A20' } satisfies DynamicShapeStyle
const tint = { light: '#5B38C1', dark: '#A8BBFF' } satisfies DynamicShapeStyle
const soft = { light: '#EFEAFD', dark: '#22283B' } satisfies DynamicShapeStyle
const subtle = { light: '#5E5876', dark: '#A6AAB5' } satisfies DynamicShapeStyle
const rounded = { type: 'rect', cornerRadius: 19 } as const
const box = { style: card, shape: rounded }
const wide = { maxWidth: 'infinity', alignment: 'leading' } as const
const gradient: LinearGradient = { colors: ['#2563BD', '#5E45C5', '#9444BA'], startPoint: 'topLeading', endPoint: 'bottomTrailing' }

function Chip({ title, active = false }: { title: string; active?: boolean }) {
  return <Text font={12} fontWeight="semibold" foregroundStyle={active ? 'white' : tint} fixedSize={{ horizontal: true, vertical: false }}
    padding={{ horizontal: 10, vertical: 6 }} background={{ style: active ? '#5B38C1' : soft, shape: 'capsule' }}>{title}</Text>
}
function Icon({ category }: { category: Category }) {
  return <Image systemName={category.icon} font={18} foregroundStyle={category.color} accessibilityHidden={true}
    frame={{ width: 42, height: 42 }} background={{ style: soft, shape: { type: 'rect', cornerRadius: 12 } }} />
}
function Info({ entry, category }: { entry: Entry; category: Category }) {
  return <HStack spacing={10}>
    <Icon category={category} />
    <VStack alignment="leading" spacing={3}>
      <Text font="headline" foregroundStyle="label">{entry.name}</Text>
      <Text font="caption" foregroundStyle={subtle}>{[entry.author || '未知作者', entry.updated].filter(Boolean).join(' · ')}</Text>
    </VStack>
    <Spacer minLength={0} />
  </HStack>
}
function Composition({ entry, detailed = false }: { entry: Entry; detailed?: boolean }) {
  const sections = Object.entries(entry.sec).sort((a, b) => b[1] - a[1])
  if (!sections.length) return null
  return <VStack alignment="leading" spacing={7}>
    <HStack spacing={2}>
      {sections.map(([key]) => <Text key={key} font={1} frame={{ maxWidth: 'infinity', minHeight: 4, maxHeight: 4 }} background={parts[key][1]} accessibilityHidden={true}> </Text>)}
    </HStack>
    {detailed ? sections.map(([key, value]) => <HStack key={key}>
      <Image systemName="square.fill" font={8} foregroundStyle={parts[key][1]} accessibilityHidden={true} />
      <Text font="subheadline" foregroundStyle={subtle}>{parts[key][0]}</Text><Spacer />
      <Text font="subheadline" monospacedDigit>{String(value)}</Text>
    </HStack>) : <Text font="caption" foregroundStyle={subtle} lineLimit={1}>{sections.slice(0, 2).map(([key, value]) => `${value} ${parts[key][0]}`).join(' · ')}{sections.length > 2 ? ` 等 ${sections.length} 类` : ''}</Text>}
  </VStack>
}
function Install({ entry }: { entry: Entry }) {
  const [confirmed, setConfirmed] = useState(false)
  const host = source(entry.url)
  if (!host) return <Text font="footnote" foregroundStyle={subtle}>此模块没有可用的 HTTPS 安装地址。</Text>
  if (confirmed) return <Link url={`surge:///install-module?url=${encodeURIComponent(entry.url)}`}><Chip title="打开 Surge 确认安装" active /></Link>
  return <Button buttonStyle="plain" action={async () => {
    setConfirmed(await Dialog.confirm({ title: '安装到 Surge', message: `模块：${entry.name}\n来源：${host}${entry.hostCount ? '\n目录标记此模块涉及 HTTPS 解密。' : ''}\n仅安装你信任的第三方模块。`, confirmLabel: '继续', cancelLabel: '取消' }))
  }}><Chip title="安装到 Surge" active /></Button>
}
function Detail({ entry, category }: { entry: Entry; category: Category }) {
  return <ScrollView navigationTitle="模块详情" navigationBarTitleDisplayMode="inline" background={paper}>
    <VStack alignment="leading" spacing={12} padding={16} frame={{ maxWidth: 700 }}>
      <VStack alignment="leading" spacing={12} padding={16} frame={wide} background={box}>
        <Info entry={entry} category={category} /><Chip title={category.name} />
        <Text font="body" foregroundStyle={subtle} textSelection={true}>{entry.desc || '暂无模块简介'}</Text>
        <Install entry={entry} />
      </VStack>
      {Object.keys(entry.sec).length ? <VStack alignment="leading" spacing={10} padding={16} frame={wide} background={box}>
        <Text font="headline">模块成分</Text><Composition entry={entry} detailed />
      </VStack> : null}
      <VStack alignment="leading" spacing={8} padding={16} frame={wide} background={box}>
        <Text font="headline">HTTPS 解密（MITM）</Text>
        <Text font="subheadline" foregroundStyle={subtle}>{entry.hostCount ? `目录标记涉及 ${entry.hostCount} 个域名。安装前请核对来源。` : '目录未标记涉及 HTTPS 解密的域名。'}</Text>
        {entry.hosts.map((host, i) => <Text key={i} font="footnote" fontDesign="monospaced" textSelection={true}>{host}</Text>)}
        {entry.hostCount > entry.hosts.length ? <Text font="footnote" foregroundStyle={subtle}>{`另有 ${entry.hostCount - entry.hosts.length} 个未列出`}</Text> : null}
      </VStack>
      <VStack alignment="leading" spacing={8} padding={16} frame={wide} background={box}>
        <Text font="headline">模块地址</Text>
        <Text font="footnote" foregroundStyle={subtle} textSelection={true}>{entry.url || '暂无地址'}</Text>
        {entry.args ? <Text font="footnote" foregroundStyle={subtle}>此模块支持自定义参数。</Text> : null}
      </VStack>
    </VStack>
  </ScrollView>
}
function ModuleCard({ entry, category }: { entry: Entry; category: Category }) {
  return <NavigationLink buttonStyle="plain" destination={<Detail entry={entry} category={category} />}>
    <VStack alignment="leading" spacing={10} padding={14} frame={wide} background={box}>
      <Info entry={entry} category={category} />
      <Text font="subheadline" foregroundStyle={subtle} lineLimit={2} multilineTextAlignment="leading">{entry.desc || '暂无模块简介'}</Text>
      <Divider />
      <HStack spacing={10}><Composition entry={entry} /><Spacer minLength={0} /><Chip title="详情 ›" /></HStack>
    </VStack>
  </NavigationLink>
}
function Home() {
  const dismiss = Navigation.useDismiss()
  const [data, setData] = useState<Catalog | null>(cached())
  const [loading, setLoading] = useState(true)
  const [offline, setOffline] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [mode, setMode] = useState<string>(Script.queryParameters?.mode === 'hot' ? 'hot' : 'latest')
  const [limit, setLimit] = useState(24)
  async function reload() {
    setLoading(true)
    try { setData(await sync()); setOffline(false) } catch { setOffline(true) } finally { setLoading(false) }
  }
  useEffect(() => { void reload() }, [])
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const all = data?.modules ?? []
  const rows = sorted(all.filter(m => (category === 'all' || m.category === category) && words.every(word =>
    `${m.name} ${m.author} ${m.desc} ${categoryFor(data, m.category).name}`.toLowerCase().includes(word))), mode)
  const authors = new Set(rows.map(m => m.author).filter(Boolean)).size
  const categories = [{ id: 'all', name: '全部' }, ...(data?.categories ?? [])]
  return <ScrollView navigationTitle="Surge Module Hub" navigationBarTitleDisplayMode="inline" background={paper}
    refreshable={reload} scrollDismissesKeyboard="interactively" toolbar={{ cancellationAction: <Button title="关闭" action={dismiss} /> }}>
    <LazyVStack alignment="leading" spacing={12} padding={16} frame={{ maxWidth: 700 }}>
      <VStack alignment="leading" spacing={10} padding={19} frame={wide} background={{ style: gradient, shape: rounded }}>
        <HStack><Image systemName="waveform.path" font={23} foregroundStyle="white" /><Spacer />
          <Link url={SITE} accessibilityLabel="打开网站"><Image systemName="arrow.up.right" foregroundStyle="white" padding={8} /></Link></HStack>
        <Text font={11} fontDesign="monospaced" fontWeight="bold" foregroundStyle="white">SURGE MODULE HUB</Text>
        <Text font={31} fontWeight="bold" foregroundStyle="white">Surge 模块收集站</Text>
        <Text font="subheadline" foregroundStyle="white">发现、筛选并查看 Surge 模块</Text>
        <Text font="caption" foregroundStyle="white">{loading ? '正在同步目录…' : data ? `${all.length} 个模块${offline ? ' · 离线缓存' : data.updated ? ` · ${data.updated}` : ''}` : '当前无法连接'}</Text>
      </VStack>
      <HStack spacing={8} padding={13} background={box}>
        <Image systemName="magnifyingglass" foregroundStyle={subtle} accessibilityHidden={true} />
        <TextField title="搜索模块、作者或简介" value={query} textFieldStyle="plain" submitLabel="search" onChanged={value => { setQuery(value); setLimit(24) }} />
        {query ? <Button title="清除搜索" systemImage="xmark.circle.fill" labelStyle="iconOnly" buttonStyle="plain" action={() => { setQuery(''); setLimit(24) }} /> : null}
      </HStack>
      <ScrollView axes="horizontal" scrollIndicator="hidden">
        <HStack spacing={6}>{categories.map(c => <Button key={c.id} buttonStyle="plain" action={() => { setCategory(c.id); setLimit(24) }}><Chip title={c.name} active={category === c.id} /></Button>)}</HStack>
      </ScrollView>
      <Picker title="排序" pickerStyle="segmented" value={mode} onChanged={(value: string) => { setMode(value); setLimit(24) }}>
        <Text tag="latest">最新</Text><Text tag="hot">热门</Text><Text tag="name">名称</Text>
      </Picker>
      {data ? <Text font="caption" foregroundStyle={subtle}>{`${rows.length} 个模块 · ${authors} 位作者`}</Text> : null}
      {!data && loading ? <ProgressView title="正在加载模块" /> : null}
      {!data && offline && !loading ? <Button title="无法连接，点按重试" action={reload} /> : null}
      {data && !rows.length ? <Text foregroundStyle={subtle}>没有符合筛选条件的模块。</Text> : null}
      {rows.slice(0, limit).map(m => <ModuleCard key={m.id} entry={m} category={categoryFor(data, m.category)} />)}
      {limit < rows.length ? <Button title={`载入更多 · ${limit}/${rows.length}`} action={() => setLimit(limit + 24)} /> : null}
      <Button title="预览桌面小组件" systemImage="rectangle.on.rectangle" action={async () => { await Widget.preview({ family: 'systemMedium' }) }} />
    </LazyVStack>
  </ScrollView>
}
export default function Dashboard() { return <NavigationStack><Home /></NavigationStack> }
