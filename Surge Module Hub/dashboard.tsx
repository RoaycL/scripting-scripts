import {
  Button, GeometryReader, HStack, Image, LazyVStack, Link, Navigation, NavigationStack, Picker, ProgressView,
  RoundedRectangle, Script, ScrollView, Spacer, Text, TextField, VStack, Widget, useEffect, useState,
} from 'scripting'
import type { DynamicShapeStyle, LinearGradient } from 'scripting'
import { SITE, cached, categoryFor, parts, reportInstall, sorted, source, sync, wash } from './catalog'
import type { Catalog, Category, Entry } from './catalog'

// 配色和字体取自 surge.roayc.com：日间淡紫底，夜间深色；全站等宽字体
const bg = { light: '#F5F3FA', dark: '#0E1014' } satisfies DynamicShapeStyle
const surface = { light: '#FFFFFF', dark: '#171A20' } satisfies DynamicShapeStyle
const sunk = { light: '#ECE9F4', dark: '#0A0C0F' } satisfies DynamicShapeStyle
const ink = { light: '#1C1730', dark: '#E9EBEF' } satisfies DynamicShapeStyle
const muted = { light: '#5E5876', dark: '#9BA2AE' } satisfies DynamicShapeStyle
const line = { light: '#E1DCEC', dark: '#282D36' } satisfies DynamicShapeStyle
const btnSoft = { light: '#E5EEFB', dark: '#1A2536' } satisfies DynamicShapeStyle
const btnSoftInk = { light: '#1F64BF', dark: '#8FC0FF' } satisfies DynamicShapeStyle
// 选中的分类：网站用正文色做底、背景色做字，日夜自动反转
const chipOn = { light: '#1C1730', dark: '#E9EBEF' } satisfies DynamicShapeStyle
const chipOnInk = { light: '#F5F3FA', dark: '#0E1014' } satisfies DynamicShapeStyle
const surgeText: LinearGradient = { colors: ['#3E9AED', '#8C8BF8', '#B965F1', '#EB8FE7', '#FEB67A'], startPoint: 'leading', endPoint: 'trailing' }
const surgeBtn: LinearGradient = { colors: ['#2470D0', '#4A6AE0'], startPoint: 'leading', endPoint: 'trailing' }
const wide = { maxWidth: 'infinity', alignment: 'leading' } as const
const mono = 'monospaced' as const
const logoPath = `${Script.directory}/assets/logo.png`

const rounded = (r: number) => ({ type: 'rect', cornerRadius: r, style: 'continuous' }) as const
const outline = (r: number) => <RoundedRectangle cornerRadius={r} stroke={{ shapeStyle: line, strokeStyle: { lineWidth: 1 } }} />

function Icon({ entry, category, size = 42 }: { entry?: Entry; category: Category; size?: number }) {
  const shape = rounded(size * 0.29)
  if (entry?.icon) {
    return <Image imageUrl={entry.icon} resizable scaleToFill frame={{ width: size, height: size }} clipShape={shape}
      background={{ style: sunk, shape }} overlay={outline(size * 0.29)} accessibilityHidden={true}
      placeholder={<Image systemName={category.icon} font={size * 0.43} foregroundStyle={category.color} />} />
  }
  return <Image systemName={category.icon} font={size * 0.43} foregroundStyle={category.color} accessibilityHidden={true}
    frame={{ width: size, height: size }} background={{ style: wash(category.color), shape }} />
}

/** 网站上“安装”那种浅蓝胶囊 */
function SoftPill({ title }: { title: string }) {
  return <Text font={14} fontWeight="bold" fontDesign={mono} foregroundStyle={btnSoftInk} lineLimit={1}
    padding={{ horizontal: 16, vertical: 7 }} background={{ style: btnSoft, shape: 'capsule' }}>{title}</Text>
}

function Titles({ entry, category, large = false }: { entry: Entry; category: Category; large?: boolean }) {
  return <VStack alignment="leading" spacing={2}>
    {entry.series ? <Text font={12} fontWeight="semibold" fontDesign={mono} foregroundStyle={category.color} lineLimit={1}>{entry.series}</Text> : null}
    <Text font={large ? 21 : 16} fontWeight="bold" fontDesign={mono} foregroundStyle={ink} lineLimit={large ? 3 : 2}>{entry.title}</Text>
    <Text font={12} fontDesign={mono} foregroundStyle={muted} lineLimit={1}>
      {[entry.author || '未知作者', entry.updated ? `${entry.updated} 更新` : ''].filter(Boolean).join('，')}
    </Text>
  </VStack>
}

/** 模块成分：彩色条 + 文字，和网站卡片底部一致 */
function Composition({ entry, detailed = false }: { entry: Entry; detailed?: boolean }) {
  const sections = Object.entries(entry.sec).sort((a, b) => b[1] - a[1])
  if (!sections.length) return null
  const total = sections.reduce((n, [, v]) => n + Math.sqrt(v), 0)
  const height = detailed ? 10 : 6
  return <VStack alignment="leading" spacing={detailed ? 10 : 6}>
    {/* 各段宽度按条目数的平方根分配，和网站一样：大的不至于把小的挤没 */}
    <GeometryReader frame={{ maxWidth: 'infinity', minHeight: height, maxHeight: height }} accessibilityHidden={true}>
      {proxy => <HStack spacing={0} frame={{ width: proxy.size.width, height }} clipShape={{ type: 'rect', cornerRadius: height / 2 }}>
        {sections.map(([key, value]) => <Text key={key} font={1}
          frame={{ width: Math.max(4, proxy.size.width * Math.sqrt(value) / total), height }} background={parts[key][1]}> </Text>)}
      </HStack>}
    </GeometryReader>
    {detailed ? sections.map(([key, value]) => <HStack key={key} spacing={8}>
      <Image systemName="square.fill" font={9} foregroundStyle={parts[key][1]} accessibilityHidden={true} />
      <Text font={14} fontDesign={mono} foregroundStyle={ink}>{parts[key][0]}</Text>
      <Spacer />
      <Text font={14} fontWeight="bold" fontDesign={mono} foregroundStyle={ink} monospacedDigit>{String(value)}</Text>
    </HStack>) : <Text font={12} fontDesign={mono} foregroundStyle={muted} lineLimit={1}>
      {sections.slice(0, 2).map(([key, value]) => `${value} ${parts[key][0]}`).join('，')}{sections.length > 2 ? ` 等 ${sections.length} 类` : ''}
    </Text>}
  </VStack>
}

async function install(entry: Entry) {
  const host = source(entry.url)
  if (!host) return
  const ok = await Dialog.confirm({
    title: '安装到 Surge',
    message: `模块：${entry.name}\n来源：${host}${entry.hostCount ? `\n会解密 ${entry.hostCount} 个域名的 HTTPS 流量。` : ''}\n仅安装你信任的第三方模块。`,
    confirmLabel: '打开 Surge', cancelLabel: '取消',
  })
  if (!ok) return
  void reportInstall(entry.id)
  await Safari.openURL(`surge:///install-module?url=${encodeURIComponent(entry.url)}`)
}

function Heading({ title }: { title: string }) {
  return <Text font={13} fontWeight="semibold" fontDesign={mono} foregroundStyle={muted} padding={{ top: 8 }}>{title}</Text>
}

// 模块详情：和网站一样从底部弹出，可下拉关闭
function Detail({ entry, category, onClose }: { entry: Entry; category: Category; onClose: () => void }) {
  const host = source(entry.url)
  return <ScrollView background={surface} presentationDetents={[0.88, 'large']} presentationDragIndicator="visible"
    presentationCornerRadius={22} presentationBackground={surface}>
    <VStack alignment="leading" spacing={12} padding={{ horizontal: 22, top: 26, bottom: 30 }} frame={{ maxWidth: 640 }}>
      <VStack alignment="leading" spacing={14} frame={wide}>
        <HStack alignment="top" spacing={14}>
          <Icon entry={entry} category={category} size={54} />
          <Titles entry={entry} category={category} large />
          <Spacer minLength={0} />
          <Button buttonStyle="plain" action={onClose} accessibilityLabel="关闭">
            <Image systemName="xmark" font={13} fontWeight="semibold" foregroundStyle={muted}
              frame={{ width: 34, height: 34 }} background={{ style: sunk, shape: 'circle' }} />
          </Button>
        </HStack>
        <Text font={15} fontDesign={mono} foregroundStyle={ink} lineSpacing={4} textSelection={true}>{entry.desc || '暂无模块简介'}</Text>
        {host ? <Button buttonStyle="plain" action={() => install(entry)}>
          <Text font={16} fontWeight="bold" fontDesign={mono} foregroundStyle="white" frame={{ maxWidth: 'infinity' }}
            padding={{ vertical: 14 }} background={{ style: surgeBtn, shape: rounded(14) }}
            shadow={{ color: 'rgba(36,112,208,0.35)', radius: 12, y: 8 }}>安装到 Surge</Text>
        </Button> : <Text font={13} fontDesign={mono} foregroundStyle={muted}>此模块没有可用的 HTTPS 安装地址。</Text>}

        {Object.keys(entry.sec).length ? <><Heading title="模块成分" /><Composition entry={entry} detailed /></> : null}
        {entry.args ? <Text font={13} fontDesign={mono} foregroundStyle={muted}>支持自定义参数，安装后可在 Surge 的模块设置里调整。</Text> : null}

        {entry.hostCount ? <>
          <Heading title="会解密这些域名的 HTTPS 流量（MITM）" />
          <VStack alignment="leading" spacing={6}>
            {entry.hosts.map((h, i) => <Text key={i} font={12} fontDesign={mono} foregroundStyle={ink} textSelection={true}
              padding={{ horizontal: 8, vertical: 3 }} background={{ style: sunk, shape: rounded(6) }}>{h}</Text>)}
            {entry.hostCount > entry.hosts.length ? <Text font={12} fontDesign={mono} foregroundStyle={muted}>{`另有 ${entry.hostCount - entry.hosts.length} 个`}</Text> : null}
          </VStack>
          <Text font={13} fontDesign={mono} foregroundStyle={muted}>需要在 Surge 里开启 MITM 并信任证书，这部分功能才会生效。</Text>
        </> : <Text font={13} fontDesign={mono} foregroundStyle={muted}>这个模块不解密 HTTPS 流量，无需开启 MITM。</Text>}

        <Heading title="模块地址" />
        <HStack spacing={8} padding={{ leading: 12, trailing: 8, vertical: 8 }} background={{ style: sunk, shape: rounded(10) }}>
          <Text font={12} fontDesign={mono} foregroundStyle={ink} lineLimit={1} truncationMode="middle" textSelection={true}>{entry.url || '暂无地址'}</Text>
          <Spacer minLength={0} />
          {entry.url ? <Button buttonStyle="plain" action={async () => { await Pasteboard.setString(entry.url) }}>
            <Text font={13} fontDesign={mono} foregroundStyle={ink} padding={{ horizontal: 10, vertical: 6 }}
              background={{ style: surface, shape: rounded(8) }} overlay={outline(8)}>复制链接</Text>
          </Button> : null}
        </HStack>
        <HStack spacing={8}>
          {entry.url ? <Link url={entry.url}><Text font={13} fontDesign={mono} foregroundStyle={ink} padding={{ horizontal: 12, vertical: 7 }}
            background={{ style: surface, shape: rounded(8) }} overlay={outline(8)}>查看源文件</Text></Link> : null}
          {entry.home ? <Link url={entry.home}><Text font={13} fontDesign={mono} foregroundStyle={ink} padding={{ horizontal: 12, vertical: 7 }}
            background={{ style: surface, shape: rounded(8) }} overlay={outline(8)}>项目主页</Text></Link> : null}
        </HStack>
      </VStack>
    </VStack>
  </ScrollView>
}

function ModuleCard({ entry, category, onOpen }: { entry: Entry; category: Category; onOpen: (entry: Entry) => void }) {
  return <VStack alignment="leading" spacing={12} padding={16} frame={wide} background={{ style: surface, shape: rounded(18) }} overlay={outline(18)}>
    <Button buttonStyle="plain" action={() => onOpen(entry)}>
      <VStack alignment="leading" spacing={10} frame={wide}>
        <HStack alignment="top" spacing={12}>
          <Icon entry={entry} category={category} />
          <Titles entry={entry} category={category} />
          <Spacer minLength={0} />
        </HStack>
        {entry.desc ? <Text font={14} fontDesign={mono} foregroundStyle={muted} lineLimit={2} lineSpacing={2} multilineTextAlignment="leading">{entry.desc.split('\n')[0]}</Text> : null}
      </VStack>
    </Button>
    <HStack spacing={14}>
      <Composition entry={entry} />
      {Object.keys(entry.sec).length ? null : <Spacer minLength={0} />}
      {source(entry.url) ? <Button buttonStyle="plain" action={() => install(entry)}><SoftPill title="安装" /></Button> : null}
    </HStack>
  </VStack>
}

function Chip({ title, count, active }: { title: string; count: number; active: boolean }) {
  return <HStack spacing={5} padding={{ horizontal: 12, vertical: 6 }} background={active ? { style: chipOn, shape: 'capsule' } : undefined}>
    <Text font={14} fontDesign={mono} foregroundStyle={active ? chipOnInk : muted}>{title}</Text>
    <Text font={12} fontDesign={mono} foregroundStyle={active ? chipOnInk : muted} opacity={0.75} monospacedDigit>{String(count)}</Text>
  </HStack>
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
  const [selected, setSelected] = useState<Entry | null>(null)
  // 从小组件点某一行进来时带着模块 id：数据到了就直接弹出它的详情
  const [linked, setLinked] = useState<string>(Script.queryParameters?.id ?? '')
  useEffect(() => {
    if (!linked || !data) return
    const hit = data.modules.find(m => m.id === linked)
    if (hit) { setSelected(hit); setLinked('') } else if (!loading) setLinked('')
  }, [data, loading, linked])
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
  const categories = [{ id: 'all', name: '全部', count: all.length },
    ...(data?.categories ?? []).map(c => ({ id: c.id, name: c.name, count: all.filter(m => m.category === c.id).length })).filter(c => c.count)]
  const pick = (fn: () => void) => { fn(); setLimit(24) }
  // 和网站的默认视图一样：看全部、没搜索、按“最新”时按分类分组
  const grouped = category === 'all' && !words.length && mode === 'latest'
  const shown = rows.slice(0, limit)
  const groups = grouped
    ? [...(data?.categories ?? []).map(c => c.id), ''].map(id => ({ id, items: shown.filter(m => id ? m.category === id : !(data?.categories ?? []).some(c => c.id === m.category)) })).filter(g => g.items.length)
    : [{ id: '__flat', items: shown }]
  const legend = [...new Set(all.flatMap(m => Object.keys(m.sec)))].filter(k => parts[k] && k !== 'General' && k !== 'Host')

  return <ScrollView navigationTitle="Surge Module Hub" navigationBarTitleDisplayMode="inline" background={bg}
    refreshable={reload} scrollDismissesKeyboard="interactively" toolbar={{ cancellationAction: <Button title="关闭" action={dismiss} /> }}
    sheet={{
      isPresented: selected !== null,
      onChanged: (shown: boolean) => { if (!shown) setSelected(null) },
      content: selected
        ? <Detail entry={selected} category={categoryFor(data, selected.category)} onClose={() => setSelected(null)} />
        : <VStack />,
    }}>
    <LazyVStack alignment="leading" spacing={14} padding={16} frame={{ maxWidth: 700 }}>
      <HStack spacing={9}>
        <Image filePath={logoPath} resizable frame={{ width: 26, height: 26 }} accessibilityHidden={true} />
        <Text font={15} fontWeight="heavy" fontDesign={mono} foregroundStyle={ink} kerning={0.3}>Surge Module Hub</Text>
        <Spacer minLength={0} />
        <Link url={SITE} accessibilityLabel="打开网站">
          <Image systemName="arrow.up.right" font={13} fontWeight="semibold" foregroundStyle={ink} frame={{ width: 34, height: 34 }}
            background={{ style: surface, shape: 'circle' }} overlay={<RoundedRectangle cornerRadius={17} stroke={{ shapeStyle: line, strokeStyle: { lineWidth: 1 } }} />} />
        </Link>
      </HStack>

      <VStack alignment="leading" spacing={12} padding={{ top: 10 }}>
        <HStack spacing={0}>
          <Text font={34} fontWeight="heavy" fontDesign={mono} foregroundStyle={surgeText} lineLimit={1} minScaleFactor={0.6}>Surge</Text>
          <Text font={34} fontWeight="heavy" fontDesign={mono} foregroundStyle={ink} lineLimit={1} minScaleFactor={0.6}> Module Hub</Text>
        </HStack>
        <Text font={15} fontDesign={mono} foregroundStyle={muted} lineSpacing={4}>收集网上好用的 Surge 模块。找到想要的，点一下就装进 Surge。</Text>
      </VStack>

      <HStack spacing={10} padding={{ horizontal: 16, vertical: 15 }} background={{ style: surface, shape: rounded(16) }} overlay={outline(16)}
        shadow={{ color: 'rgba(60,40,120,0.10)', radius: 14, y: 8 }}>
        <Image systemName="magnifyingglass" font={17} foregroundStyle={muted} accessibilityHidden={true} />
        <TextField title="搜索模块名、功能或作者" value={query} textFieldStyle="plain" submitLabel="search"
          autocorrectionDisabled={true} onChanged={value => pick(() => setQuery(value))} />
        {query ? <Button title="清除搜索" systemImage="xmark.circle.fill" labelStyle="iconOnly" buttonStyle="plain" foregroundStyle={muted}
          action={() => pick(() => setQuery(''))} /> : null}
      </HStack>

      <Text font={1} frame={{ maxWidth: 'infinity', minHeight: 2, maxHeight: 2 }} background={{ style: surgeText, shape: 'capsule' }}
        opacity={0.6} accessibilityHidden={true}> </Text>

      <ScrollView axes="horizontal" scrollIndicator="hidden">
        <HStack spacing={2}>{categories.map(c => <Button key={c.id} buttonStyle="plain" action={() => pick(() => setCategory(c.id))}>
          <Chip title={c.name} count={c.count} active={category === c.id} />
        </Button>)}</HStack>
      </ScrollView>
      <Picker title="排序" pickerStyle="segmented" value={mode} onChanged={(value: string) => pick(() => setMode(value))}>
        <Text tag="latest">最新</Text><Text tag="hot">热门</Text><Text tag="updated">更新</Text><Text tag="name">名称</Text>
      </Picker>
      {data ? <VStack alignment="leading" spacing={6}>
        <Text font={13} fontDesign={mono} foregroundStyle={muted}>
          {`${rows.length} 个模块，来自 ${authors} 位作者${offline ? '（离线缓存）' : ''}`}
        </Text>
        {/* 成分条颜色说明，和网站列表上方的一样 */}
        <ScrollView axes="horizontal" scrollIndicator="hidden">
          <HStack spacing={12}>{legend.map(k => <HStack key={k} spacing={5}>
            <Image systemName="square.fill" font={8} foregroundStyle={parts[k][1]} accessibilityHidden={true} />
            <Text font={12} fontDesign={mono} foregroundStyle={muted}>{parts[k][0]}</Text>
          </HStack>)}</HStack>
        </ScrollView>
      </VStack> : null}
      {!data && loading ? <ProgressView title="正在加载模块" /> : null}
      {!data && offline && !loading ? <Button title="无法连接，点按重试" action={reload} /> : null}
      {data && !rows.length ? <VStack spacing={6} padding={28} frame={{ maxWidth: 'infinity' }} background={{ style: surface, shape: rounded(18) }} overlay={outline(18)}>
        <Text font={16} fontWeight="bold" fontDesign={mono} foregroundStyle={ink}>{query.trim() ? `没有找到和“${query.trim()}”相关的模块` : '没有找到模块'}</Text>
        <Text font={13} fontDesign={mono} foregroundStyle={muted}>换个关键词试试，或者清除筛选后浏览全部模块。</Text>
      </VStack> : null}
      {groups.map(g => {
        const c = categoryFor(data, g.id)
        return <VStack key={g.id} alignment="leading" spacing={12} padding={grouped ? { top: 12 } : 0}>
          {grouped ? <HStack spacing={10}>
            <Image systemName={c.icon} font={14} foregroundStyle={c.color} frame={{ width: 30, height: 30 }}
              background={{ style: wash(c.color), shape: rounded(9) }} accessibilityHidden={true} />
            <Text font={20} fontWeight="heavy" fontDesign={mono} foregroundStyle={ink}>{c.name}</Text>
            <Text font={14} fontDesign={mono} foregroundStyle={muted}>{String(all.filter(m => g.id ? m.category === g.id : !(data?.categories ?? []).some(k => k.id === m.category)).length)}</Text>
          </HStack> : null}
          {g.items.map(m => <ModuleCard key={m.id} entry={m} category={categoryFor(data, m.category)} onOpen={setSelected} />)}
        </VStack>
      })}
      {limit < rows.length ? <Button title={`载入更多 · ${limit}/${rows.length}`} action={() => setLimit(limit + 24)} /> : null}
      <VStack alignment="leading" spacing={10} padding={{ vertical: 12 }}>
        <Button title="预览桌面小组件" systemImage="rectangle.on.rectangle" action={async () => { await Widget.preview({ family: 'systemMedium' }) }} />
        <Text font={12} fontDesign={mono} foregroundStyle={muted}>模块版权归各自作者所有，这里只做收集和索引，安装链接直接指向作者的原始文件。</Text>
      </VStack>
    </LazyVStack>
  </ScrollView>
}

export default function Dashboard() { return <NavigationStack><Home /></NavigationStack> }
