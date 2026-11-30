import {
  Button, Divider, HStack, Image, LazyVStack, Link, Navigation, NavigationLink, NavigationStack,
  Picker, ProgressView, Script, ScrollView, Spacer, Text, TextField, VStack, Widget, useEffect, useState,
} from 'scripting'
import type { Color, DynamicShapeStyle, LinearGradient } from 'scripting'
import { SITE_URL, byPopular, cachedDirectory, fetchDirectory, formatDate } from './catalog'
import type { Directory, DirectoryPlugin } from './catalog'

const paper = { light: '#F5F5F7', dark: '#101115' } satisfies DynamicShapeStyle
const surface = { light: '#FFFFFF', dark: '#1C1D23' } satisfies DynamicShapeStyle
const soft = { light: '#F1F2F7', dark: '#272A33' } satisfies DynamicShapeStyle
const ink = { light: '#1D1D1F', dark: '#F5F5F7' } satisfies DynamicShapeStyle
const muted = { light: '#636570', dark: '#B2B3C0' } satisfies DynamicShapeStyle
const blue = { light: '#0064CC', dark: '#8DBFFF' } satisfies DynamicShapeStyle
const blueWash = { light: '#E9F3FF', dark: '#24364D' } satisfies DynamicShapeStyle
const heroLight: LinearGradient = { colors: ['#FFFFFF', '#EAF2FF', '#F4EAFF'], startPoint: 'topLeading', endPoint: 'bottomTrailing' }
const heroDark: LinearGradient = { colors: ['#252833', '#202D44', '#34263E'], startPoint: 'topLeading', endPoint: 'bottomTrailing' }
const heroFill = { light: heroLight, dark: heroDark }
const accents: Color[] = ['#23D18B', '#FF6B35', '#2F6DF6', '#FFD166']
const rounded = { type: 'rect', cornerRadius: 22 } as const
const tile = { type: 'rect', cornerRadius: 14 } as const

function Pill({ title, highlighted = false }: { title: string; highlighted?: boolean }) {
  return <Text font={11} fontWeight="semibold" foregroundStyle={highlighted ? blue : muted} lineLimit={1}
    padding={{ horizontal: 9, vertical: 5 }} background={{ style: highlighted ? blueWash : soft, shape: 'capsule' }}>{title}</Text>
}

function SymbolTile({ name, size = 48 }: { name?: string; size?: number }) {
  return <Image systemName={name || 'puzzlepiece.extension'} font={size * 0.44} fontWeight="medium" foregroundStyle={blue}
    frame={{ width: size, height: size }} background={{ style: soft, shape: tile }} accessibilityHidden={true} />
}

function Hero({ directory, matches, popular, busy, offline }: { directory: Directory | null; matches: number; popular: boolean; busy: boolean; offline: boolean }) {
  return <VStack alignment="leading" spacing={10} padding={20} frame={{ maxWidth: 'infinity', alignment: 'leading' }}
    background={{ style: heroFill, shape: rounded }}>
    <HStack spacing={9}>
      <SymbolTile name="square.stack.3d.up.fill" size={36} />
      <VStack alignment="leading" spacing={2}>
        <Text font={15} fontWeight="bold" foregroundStyle={ink}>ScriptingHub</Text>
        <Text font={10} fontWeight="medium" foregroundStyle={muted}>PLUGIN INDEX</Text>
      </VStack>
      <Spacer minLength={0} />
      <Link url={SITE_URL} accessibilityLabel="打开 ScriptingHub 网站">
        <Image systemName="arrow.up.right" font={13} foregroundStyle={blue} frame={{ width: 38, height: 38 }}
          background={{ style: blueWash, shape: 'capsule' }} />
      </Link>
    </HStack>
    <Text font={10} fontWeight="bold" kerning={0.7} foregroundStyle={blue} padding={{ top: 7 }}>COMMUNITY SCRIPT REGISTRY</Text>
    <Text font={37} fontWeight="bold" foregroundStyle={ink}>插件中心</Text>
    <Text font={14} foregroundStyle={muted}>只为 Scripting 打造</Text>
    <HStack spacing={6} padding={{ top: 3 }}>
      <Pill highlighted title={busy ? '正在同步' : directory ? `${matches}/${directory.items.length} 个插件` : '未连接'} />
      <Pill title={popular ? '按热门排序' : '按最新排序'} />
      {offline && directory ? <Pill title="离线" /> : null}
    </HStack>
  </VStack>
}

function PluginMeta({ item }: { item: DirectoryPlugin }) {
  const date = formatDate(item.time)
  const meta = [item.version ? `v${item.version}` : '', date ? `更新于 ${date}` : '暂无更新时间'].filter(Boolean).join(' · ')
  return <Text font={11} foregroundStyle={muted} monospacedDigit>{meta}</Text>
}

function PluginCard({ item, color, popular }: { item: DirectoryPlugin; color: Color; popular: boolean }) {
  return <VStack alignment="leading" spacing={0} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
    <HStack spacing={0}>
      <Text font={1} foregroundStyle={color} frame={{ width: 54, height: 3 }} background={color}> </Text>
      <Spacer minLength={0} />
    </HStack>
    <NavigationLink buttonStyle="plain" destination={<PluginDetail item={item} />}>
      <VStack alignment="leading" spacing={11} padding={15} frame={{ maxWidth: 'infinity', alignment: 'leading' }}>
          <HStack spacing={10}>
            <SymbolTile name={item.symbol} />
            <VStack alignment="leading" spacing={3}>
              <Text font="headline" foregroundStyle={ink} lineLimit={2}>{item.name}</Text>
              <Text font="caption" foregroundStyle={muted} lineLimit={1}>{item.author || '脚本作者'}</Text>
            </VStack>
            <Spacer minLength={4} />
            {popular && item.rank !== null ? <Pill highlighted title={`#${item.rank}`} /> : null}
          </HStack>
          <Text font="subheadline" foregroundStyle={muted} lineLimit={3} multilineTextAlignment="leading">{item.description || '暂无简介'}</Text>
        <Divider />
        <HStack spacing={8}>
          <PluginMeta item={item} />
          <Spacer minLength={0} />
          <Pill title="详情 ›" highlighted />
        </HStack>
      </VStack>
    </NavigationLink>
  </VStack>
}

function sourceHost(url: string) {
  return /^https:\/\/([a-z0-9.-]+)(?::\d+)?(?:[/?#]|$)/i.exec(url)?.[1] ?? ''
}

function InstallLabel({ title }: { title: string }) {
  return <HStack spacing={7} frame={{ maxWidth: 'infinity' }} padding={13}
    background={{ style: '#0064CC', shape: 'capsule' }}>
    <Image systemName="square.and.arrow.down" font={15} foregroundStyle="white" />
    <Text font={15} fontWeight="semibold" foregroundStyle="white">{title}</Text>
  </HStack>
}

function PluginDetail({ item }: { item: DirectoryPlugin }) {
  const [confirmed, setConfirmed] = useState(false)
  const host = sourceHost(item.url)
  return <ScrollView navigationTitle="插件详情" navigationBarTitleDisplayMode="inline" background={paper}>
    <VStack alignment="leading" spacing={12} padding={16} frame={{ maxWidth: 680 }}>
      <VStack alignment="leading" spacing={13} padding={19} frame={{ maxWidth: 'infinity', alignment: 'leading' }}
        background={{ style: heroFill, shape: rounded }}>
        <HStack spacing={13}>
          <SymbolTile name={item.symbol} size={61} />
          <VStack alignment="leading" spacing={4}>
            <Text font={11} fontWeight="bold" foregroundStyle={blue}>SCRIPTING PLUGIN</Text>
            <Text font="title2" fontWeight="bold" foregroundStyle={ink}>{item.name}</Text>
            <Text font="subheadline" foregroundStyle={muted}>{item.author || '脚本作者'}</Text>
          </VStack>
          <Spacer minLength={0} />
        </HStack>
        <PluginMeta item={item} />
        {host ? (confirmed ?
          <Link url={Script.createImportScriptsURLScheme([item.url])}><InstallLabel title="打开 Scripting 导入" /></Link> :
          <Button buttonStyle="plain" action={async () => {
            setConfirmed(await Dialog.confirm({ title: '确认安装插件', message: `从 ${host} 导入「${item.name}」？仅导入你信任的第三方脚本。`, confirmLabel: '继续', cancelLabel: '取消' }))
          }}><InstallLabel title="安装" /></Button>) : null}
      </VStack>
      <VStack alignment="leading" spacing={9} padding={17} frame={{ maxWidth: 'infinity', alignment: 'leading' }}
        background={{ style: surface, shape: rounded }}>
        <Text font="headline" foregroundStyle={ink}>插件简介</Text>
        <Text font="body" foregroundStyle={muted} textSelection={true} lineSpacing={3}>{item.description || '暂无简介'}</Text>
      </VStack>
      <VStack alignment="leading" spacing={7} padding={17} frame={{ maxWidth: 'infinity', alignment: 'leading' }}
        background={{ style: surface, shape: rounded }}>
        <Text font="headline" foregroundStyle={ink}>资源来源</Text>
        <Text font="footnote" foregroundStyle={muted} textSelection={true}>{host ? item.url : '此条目无可用的 HTTPS 导入链接。'}</Text>
      </VStack>
    </VStack>
  </ScrollView>
}

function DirectoryView() {
  const dismiss = Navigation.useDismiss()
  const [directory, setDirectory] = useState<Directory | null>(cachedDirectory())
  const [busy, setBusy] = useState(true)
  const [offline, setOffline] = useState(false)
  const [sort, setSort] = useState<string>(Script.queryParameters?.mode === 'popular' ? 'popular' : 'latest')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(24)

  async function reload() {
    setBusy(true)
    try {
      setDirectory(await fetchDirectory())
      setOffline(false)
    } catch (error) {
      console.warn('ScriptingHub:', String(error))
      setOffline(true)
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => { void reload() }, [])

  const popular = sort === 'popular'
  const needle = query.trim().toLowerCase()
  const matches = (directory?.items ?? []).filter(item => !needle ||
    [item.name, item.author, item.description].some(text => text.toLowerCase().includes(needle)))
  if (popular) matches.sort(byPopular)
  function updateQuery(value: string) { setQuery(value); setLimit(24) }

  return <ScrollView navigationTitle="ScriptingHub" navigationBarTitleDisplayMode="inline" background={paper}
    toolbar={{ cancellationAction: <Button title="关闭" action={dismiss} /> }}
    refreshable={reload} scrollDismissesKeyboard="interactively">
    <LazyVStack alignment="leading" spacing={12} padding={16} frame={{ maxWidth: 680 }}>
      <Hero directory={directory} matches={matches.length} popular={popular} busy={busy} offline={offline} />
      <VStack spacing={9}>
        <HStack spacing={8} padding={{ horizontal: 13, vertical: 11 }} background={{ style: surface, shape: 'capsule' }}>
          <Image systemName="magnifyingglass" font={14} foregroundStyle={muted} accessibilityHidden={true} />
          <TextField title="搜索插件、作者或简介" value={query} onChanged={updateQuery} textFieldStyle="plain"
            autocorrectionDisabled={true} submitLabel="search" />
          {query ? <Button title="清除搜索" systemImage="xmark.circle.fill" labelStyle="iconOnly" buttonStyle="plain" action={() => updateQuery('')} /> : null}
        </HStack>
        <Picker title="排序" value={sort} onChanged={(value: string) => { setSort(value); setLimit(24) }} pickerStyle="segmented">
          <Text tag="latest">最新</Text>
          <Text tag="popular">热门</Text>
        </Picker>
      </VStack>
      <Text font="headline" foregroundStyle={ink} padding={{ top: 3 }}>
        {needle ? `搜索结果 · ${matches.length}` : popular ? '热门插件' : '最新插件'}
      </Text>
      {!directory && busy ? <ProgressView title="正在同步目录" /> : null}
      {!directory && offline && !busy ? <Button title="连接失败，点按重试" systemImage="arrow.clockwise" action={reload} /> : null}
      {directory && !matches.length ? <Text foregroundStyle={muted} padding={12}>{needle ? '未找到匹配的插件' : '暂无插件'}</Text> : null}
      {matches.slice(0, limit).map((item, index) => <VStack key={item.id} spacing={0} clipShape={rounded} background={{ style: surface, shape: rounded }}>
        <PluginCard item={item} color={accents[index % accents.length]} popular={popular} />
      </VStack>)}
      {limit < matches.length ? <Button title={`载入更多 · ${limit}/${matches.length}`} action={() => setLimit(limit + 24)} /> : null}
      <VStack alignment="leading" spacing={10} padding={{ vertical: 12 }}>
        <Button title="预览桌面小组件" systemImage="rectangle.on.rectangle" action={async () => { await Widget.preview({ family: 'systemMedium' }) }} />
        <Text font="caption" foregroundStyle={muted}>内容来自互联网，版权归原作者所有。</Text>
      </VStack>
    </LazyVStack>
  </ScrollView>
}

export default function Dashboard() {
  return <NavigationStack><DirectoryView /></NavigationStack>
}
