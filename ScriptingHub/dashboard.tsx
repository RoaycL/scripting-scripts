import {
  Button, Divider, HStack, Image, LazyVStack, Link, Navigation, NavigationLink, NavigationStack,
  Picker, ProgressView, RoundedRectangle, Script, ScrollView, Spacer, Text, TextField, VStack, Widget, useEffect, useState,
} from 'scripting'
import type { DynamicShapeStyle, LinearGradient } from 'scripting'
import { SITE_URL, byPopular, cachedConfig, cachedDirectory, fetchConfig, fetchDirectory, formatDate, previewPlugin, reportInstall, submitPlugin } from './catalog'
import type { Directory, DirectoryPlugin, Preview, SiteConfig } from './catalog'

// 配色取自 scripting.roayc.com 的默认（Apple）主题，日间/夜间各一套
const paper = { light: '#F5F5F7', dark: '#000000' } satisfies DynamicShapeStyle
const surface = { light: '#FFFFFF', dark: '#1C1C1E' } satisfies DynamicShapeStyle
const soft = { light: '#F2F2F7', dark: '#2C2C2E' } satisfies DynamicShapeStyle
const ink = { light: '#1D1D1F', dark: '#F5F5F7' } satisfies DynamicShapeStyle
const muted = { light: '#86868B', dark: '#8E8E93' } satisfies DynamicShapeStyle
const blue = { light: '#0071E3', dark: '#2997FF' } satisfies DynamicShapeStyle
const blueWash = { light: 'rgba(0,113,227,0.08)', dark: 'rgba(41,151,255,0.16)' } satisfies DynamicShapeStyle
const line = { light: 'rgba(0,0,0,0.08)', dark: 'rgba(255,255,255,0.08)' } satisfies DynamicShapeStyle
const heroLight: LinearGradient = { colors: ['#FFFFFF', '#F3F7FF', '#F1F8F3'], startPoint: 'topTrailing', endPoint: 'bottomLeading' }
const heroDark: LinearGradient = { colors: ['#1C1C1E', '#15202E', '#14211A'], startPoint: 'topTrailing', endPoint: 'bottomLeading' }
const heroFill = { light: heroLight, dark: heroDark }
const card = { type: 'rect', cornerRadius: 24, style: 'continuous' } as const
const wide = { maxWidth: 'infinity', alignment: 'leading' } as const
const logoPath = `${Script.directory}/assets/logo.png`

/** 网站卡片的细边框 */
const outline = (radius = 24) => <RoundedRectangle cornerRadius={radius} stroke={{ shapeStyle: line, strokeStyle: { lineWidth: 1 } }} />

function Logo({ size }: { size: number }) {
  return <Image filePath={logoPath} resizable frame={{ width: size, height: size }}
    clipShape={{ type: 'rect', cornerRadius: size * 0.24, style: 'continuous' }} accessibilityHidden={true} />
}

function SymbolTile({ name, size = 56 }: { name?: string; size?: number }) {
  return <Image systemName={name || 'puzzlepiece.extension'} font={size * 0.46} foregroundStyle={blue}
    frame={{ width: size, height: size }} background={{ style: soft, shape: { type: 'rect', cornerRadius: size * 0.28, style: 'continuous' } }}
    overlay={outline(size * 0.28)} accessibilityHidden={true} />
}

/** 网站上“安装”那种浅蓝胶囊 */
function SoftPill({ title }: { title: string }) {
  return <Text font={13} fontWeight="bold" foregroundStyle={blue} lineLimit={1}
    padding={{ horizontal: 16, vertical: 6 }} background={{ style: blueWash, shape: 'capsule' }}>{title}</Text>
}

/** 网站开场区下方的统计胶囊 */
function StatPill({ title }: { title: string }) {
  return <Text font={13} fontWeight="semibold" foregroundStyle={ink} lineLimit={1} frame={{ maxWidth: 'infinity' }}
    padding={{ vertical: 9 }} background={{ style: surface, shape: 'capsule' }} overlay={<RoundedRectangle cornerRadius={99} stroke={{ shapeStyle: line, strokeStyle: { lineWidth: 1 } }} />}>{title}</Text>
}

function sourceHost(url: string) {
  return /^https:\/\/([a-z0-9.-]+)(?::\d+)?(?:[/?#]|$)/i.exec(url)?.[1] ?? ''
}

async function install(item: DirectoryPlugin) {
  const host = sourceHost(item.url)
  if (!host) return
  const ok = await Dialog.confirm({
    title: '导入插件', message: `从 ${host} 导入「${item.name}」？\n仅导入你信任的第三方脚本。`,
    confirmLabel: '导入', cancelLabel: '取消',
  })
  if (!ok) return
  void reportInstall(item.id)
  await Safari.openURL(Script.createImportScriptsURLScheme([item.url]))
}

function Brand() {
  return <HStack spacing={10} padding={{ horizontal: 14, vertical: 11 }} frame={wide}
    background={{ style: surface, shape: card }} overlay={outline()}>
    <Logo size={40} />
    <VStack alignment="leading" spacing={1}>
      <Text font={19} fontWeight="heavy" foregroundStyle={blue}>ScriptingHub</Text>
      <Text font={10} fontWeight="medium" fontDesign="monospaced" kerning={1.4} foregroundStyle={muted}>PLUGIN INDEX</Text>
    </VStack>
    <Spacer minLength={0} />
    <Link url={SITE_URL} accessibilityLabel="打开 ScriptingHub 网站">
      <Image systemName="arrow.up.right" font={14} fontWeight="semibold" foregroundStyle={ink} frame={{ width: 40, height: 40 }}
        background={{ style: surface, shape: 'circle' }} overlay={<RoundedRectangle cornerRadius={20} stroke={{ shapeStyle: line, strokeStyle: { lineWidth: 1 } }} />} />
    </Link>
  </HStack>
}

function Hero({ config, total, matches, popular, busy, offline }: {
  config: SiteConfig; total: number | null; matches: number; popular: boolean; busy: boolean; offline: boolean
}) {
  const count = busy && total === null ? '正在同步…' : total === null ? '未连接' : `${matches}/${total} 个插件${offline ? ' · 离线' : ''}`
  return <VStack alignment="leading" spacing={12} padding={22} frame={wide}
    background={{ style: heroFill, shape: card }} overlay={outline()}>
    <Text font={11} fontWeight="bold" fontDesign="monospaced" kerning={1.2} foregroundStyle={blue}
      padding={{ horizontal: 10, vertical: 4 }} background={{ style: blueWash, shape: 'capsule' }}>COMMUNITY SCRIPT REGISTRY</Text>
    <Text font={32} fontWeight="heavy" foregroundStyle={ink} minScaleFactor={0.7}>{config.title}</Text>
    <Text font={15} foregroundStyle={muted} lineSpacing={3}>{config.subtitle}</Text>
    <VStack spacing={8} padding={{ top: 6 }}>
      <StatPill title={count} />
      <StatPill title={popular ? '按热门排序' : '按最新排序'} />
    </VStack>
  </VStack>
}

function PluginMeta({ item }: { item: DirectoryPlugin }) {
  const date = formatDate(item.time)
  const meta = [item.version ? `v${item.version}` : '', date ? `更新于 ${date}` : '暂无更新时间'].filter(Boolean).join(' · ')
  return <Text font={12} fontWeight="medium" foregroundStyle={muted} monospacedDigit lineLimit={1}>{meta}</Text>
}

function PluginCard({ item, popular }: { item: DirectoryPlugin; popular: boolean }) {
  return <VStack alignment="leading" spacing={14} padding={20} frame={wide}
    background={{ style: surface, shape: card }} overlay={outline()}>
    <NavigationLink buttonStyle="plain" destination={<PluginDetail item={item} />}>
      <VStack alignment="leading" spacing={14} frame={wide}>
        <HStack spacing={14}>
          <SymbolTile name={item.symbol} />
          <VStack alignment="leading" spacing={4}>
            <Text font={17} fontWeight="bold" foregroundStyle={ink} lineLimit={2}>{item.name}</Text>
            <Text font={12} fontWeight="semibold" foregroundStyle={muted} lineLimit={1}>{item.author || '脚本作者'}</Text>
          </VStack>
          <Spacer minLength={4} />
          {popular && item.rank !== null ? <SoftPill title={`#${item.rank}`} /> : null}
        </HStack>
        {item.description ? <Text font={14} foregroundStyle={muted} lineLimit={3} lineSpacing={3} multilineTextAlignment="leading">{item.description}</Text> : null}
      </VStack>
    </NavigationLink>
    <Divider />
    <HStack spacing={8}>
      <PluginMeta item={item} />
      <Spacer minLength={6} />
      {sourceHost(item.url) ? <Button buttonStyle="plain" action={() => install(item)}><SoftPill title="安装" /></Button> : null}
    </HStack>
  </VStack>
}

function Section({ title, children }: { title: string; children: any }) {
  return <VStack alignment="leading" spacing={9} padding={20} frame={wide} background={{ style: surface, shape: card }} overlay={outline()}>
    <Text font={15} fontWeight="bold" foregroundStyle={ink}>{title}</Text>
    {children}
  </VStack>
}

function PluginDetail({ item, onClose }: { item: DirectoryPlugin; onClose?: () => void }) {
  const host = sourceHost(item.url)
  return <ScrollView navigationTitle="插件详情" navigationBarTitleDisplayMode="inline" background={paper}
    toolbar={onClose ? { cancellationAction: <Button title="关闭" action={onClose} /> } : undefined}>
    <VStack alignment="leading" spacing={12} padding={16} frame={{ maxWidth: 680 }}>
      <VStack alignment="leading" spacing={14} padding={22} frame={wide} background={{ style: heroFill, shape: card }} overlay={outline()}>
        <HStack spacing={14}>
          <SymbolTile name={item.symbol} size={64} />
          <VStack alignment="leading" spacing={4}>
            <Text font={10} fontWeight="bold" fontDesign="monospaced" kerning={1.2} foregroundStyle={blue}>SCRIPTING PLUGIN</Text>
            <Text font={22} fontWeight="heavy" foregroundStyle={ink}>{item.name}</Text>
            <Text font={13} fontWeight="semibold" foregroundStyle={muted}>{item.author || '脚本作者'}</Text>
          </VStack>
          <Spacer minLength={0} />
        </HStack>
        <PluginMeta item={item} />
        {host ? <Button buttonStyle="plain" action={() => install(item)}>
          <HStack spacing={7} frame={{ maxWidth: 'infinity' }} padding={{ vertical: 14 }} background={{ style: blue, shape: 'capsule' }}>
            <Image systemName="square.and.arrow.down" font={15} fontWeight="semibold" foregroundStyle="white" />
            <Text font={16} fontWeight="bold" foregroundStyle="white">安装到 Scripting</Text>
          </HStack>
        </Button> : null}
      </VStack>
      <Section title="插件简介">
        <Text font={15} foregroundStyle={muted} textSelection={true} lineSpacing={4}>{item.description || '暂无简介'}</Text>
      </Section>
      <Section title="资源来源">
        <Text font={12} fontDesign="monospaced" foregroundStyle={muted} textSelection={true}
          padding={12} frame={wide} background={{ style: soft, shape: { type: 'rect', cornerRadius: 12, style: 'continuous' } }}>
          {host ? item.url : '此条目没有可用的 HTTPS 导入链接。'}
        </Text>
        {host ? <Button buttonStyle="plain" action={async () => { await Pasteboard.setString(item.url) }}><SoftPill title="复制链接" /></Button> : null}
      </Section>
    </VStack>
  </ScrollView>
}

// 投稿：先读取预览（名称、作者、版本，是否已收录），确认后提交到插件中心，和网站上的“提交插件”一样
function SubmitView({ onClose, onSubmitted }: { onClose: () => void; onSubmitted: () => void }) {
  const [url, setUrl] = useState('')
  const [preview, setPreview] = useState<Preview | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function read() {
    if (!url.trim()) return
    setBusy(true); setError(''); setPreview(null)
    try { setPreview(await previewPlugin(url)) } catch (e) { setError(String((e as Error)?.message ?? e)) } finally { setBusy(false) }
  }
  async function submit() {
    if (!preview) return
    setBusy(true); setError('')
    try {
      const result = await submitPlugin(preview.url)
      await Dialog.alert({ title: result.existed ? '已经收录过了' : '提交成功', message: result.existed ? `「${result.name}」已在插件中心里。` : `「${result.name}」已加入插件中心。` })
      onSubmitted()
      onClose()
    } catch (e) { setError(String((e as Error)?.message ?? e)) } finally { setBusy(false) }
  }
  const ref = (w: { id: number; name: string | null; author: string | null }) => `#${w.id} ${w.name || '未命名'}${w.author ? ` · ${w.author}` : ''}`

  return <ScrollView navigationTitle="提交插件" navigationBarTitleDisplayMode="inline" background={paper}
    toolbar={{ cancellationAction: <Button title="取消" action={onClose} /> }} scrollDismissesKeyboard="interactively">
    <VStack alignment="leading" spacing={12} padding={16} frame={{ maxWidth: 680 }}>
      <Section title="插件链接">
        <Text font={13} foregroundStyle={muted}>任意网站的 .scripting / .zip 下载地址，或 GitHub 仓库、文件夹地址。</Text>
        <TextField title="https://…" value={url} onChanged={(v: string) => { setUrl(v); setPreview(null); setError('') }}
          textFieldStyle="roundedBorder" autocorrectionDisabled={true} keyboardType="URL" textInputAutocapitalization="never" submitLabel="go" onSubmit={read} />
        <Button buttonStyle="plain" action={read}><SoftPill title={busy && !preview ? '读取中…' : '读取'} /></Button>
      </Section>
      {error ? <Text font={14} foregroundStyle="systemRed" padding={{ horizontal: 4 }}>{error}</Text> : null}
      {preview ? <Section title={preview.existing ? '这个链接已经收录了' : '读取成功'}>
        {preview.existing ? <Text font={14} foregroundStyle={ink}>{ref(preview.existing)}</Text> : <>
          <Text font={17} fontWeight="bold" foregroundStyle={ink}>{preview.name || '未命名脚本'}{preview.version ? `  v${preview.version.replace(/^v/i, '')}` : ''}</Text>
          {preview.author ? <Text font={13} foregroundStyle={muted}>{`作者 ${preview.author}`}</Text> : null}
          {preview.description ? <Text font={14} foregroundStyle={muted} lineLimit={4}>{preview.description}</Text> : null}
          {preview.similar.length ? <VStack alignment="leading" spacing={4}>
            <Text font={13} fontWeight="semibold" foregroundStyle={ink}>站里有名字相近的插件，可能是它的旧地址：</Text>
            {preview.similar.map(w => <Text key={w.id} font={13} foregroundStyle={muted}>{ref(w)}</Text>)}
            <Text font={12} foregroundStyle={muted}>如果是同一个插件换了地址，联系站长更新即可，不用重复提交。</Text>
          </VStack> : null}
          <Button buttonStyle="plain" action={submit}>
            <Text font={16} fontWeight="bold" foregroundStyle="white" frame={{ maxWidth: 'infinity' }} padding={{ vertical: 13 }}
              background={{ style: blue, shape: 'capsule' }}>{busy ? '提交中…' : '提交到插件中心'}</Text>
          </Button>
        </>}
      </Section> : null}
    </VStack>
  </ScrollView>
}

function DirectoryView() {
  const dismiss = Navigation.useDismiss()
  const [directory, setDirectory] = useState<Directory | null>(cachedDirectory())
  const [config, setConfig] = useState<SiteConfig>(cachedConfig())
  const [busy, setBusy] = useState(true)
  const [offline, setOffline] = useState(false)
  const [sort, setSort] = useState<string>(Script.queryParameters?.mode === 'popular' ? 'popular' : 'latest')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(24)
  const [submitting, setSubmitting] = useState(false)
  const [opened, setOpened] = useState<DirectoryPlugin | null>(null)
  // 从小组件点某一行进来时带着插件 id：数据到了就直接打开它的详情
  const [linked, setLinked] = useState<string>(Script.queryParameters?.id ?? '')
  useEffect(() => {
    if (!linked || !directory) return
    const hit = directory.items.find(item => String(item.id) === linked)
    if (hit) { setOpened(hit); setLinked('') } else if (!busy) setLinked('')
  }, [directory, busy, linked])

  async function reload() {
    setBusy(true)
    fetchConfig().then(setConfig).catch(() => { /* keep cached text */ })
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
    toolbar={{
      cancellationAction: <Button title="关闭" action={dismiss} />,
      primaryAction: <Button title="投稿" systemImage="plus" action={() => setSubmitting(true)} />,
    }}
    refreshable={reload} scrollDismissesKeyboard="interactively"
    sheet={[
      {
        isPresented: submitting,
        onChanged: setSubmitting,
        content: <NavigationStack><SubmitView onClose={() => setSubmitting(false)} onSubmitted={() => { void reload() }} /></NavigationStack>,
      },
      {
        isPresented: opened !== null,
        onChanged: (shown: boolean) => { if (!shown) setOpened(null) },
        content: opened ? <NavigationStack><PluginDetail item={opened} onClose={() => setOpened(null)} /></NavigationStack> : <VStack />,
      },
    ]}>
    <LazyVStack alignment="leading" spacing={14} padding={16} frame={{ maxWidth: 680 }}>
      <Brand />
      <Hero config={config} total={directory?.items.length ?? null} matches={matches.length} popular={popular} busy={busy} offline={offline} />
      <HStack spacing={8} padding={{ horizontal: 18, vertical: 13 }} background={{ style: surface, shape: 'capsule' }}
        overlay={<RoundedRectangle cornerRadius={99} stroke={{ shapeStyle: line, strokeStyle: { lineWidth: 1 } }} />}>
        <TextField title="搜索插件、组件或作者..." value={query} onChanged={updateQuery} textFieldStyle="plain"
          autocorrectionDisabled={true} submitLabel="search" />
        {query
          ? <Button title="清除搜索" systemImage="xmark.circle.fill" labelStyle="iconOnly" buttonStyle="plain" foregroundStyle={muted} action={() => updateQuery('')} />
          : <Image systemName="magnifyingglass" font={15} foregroundStyle={muted} accessibilityHidden={true} />}
      </HStack>
      <Picker title="排序" value={sort} onChanged={(value: string) => { setSort(value); setLimit(24) }} pickerStyle="segmented">
        <Text tag="latest">最新</Text>
        <Text tag="popular">热门</Text>
      </Picker>
      {needle ? <Text font={13} fontWeight="semibold" foregroundStyle={muted}>{`找到 ${matches.length} 个插件`}</Text> : null}
      {!directory && busy ? <ProgressView title="正在同步插件" /> : null}
      {!directory && offline && !busy ? <Button title="连接失败，点按重试" systemImage="arrow.clockwise" action={reload} /> : null}
      {directory && !matches.length ? <Text font={15} foregroundStyle={muted} padding={12}>{needle ? `没有找到和“${query.trim()}”相关的插件` : '暂无插件'}</Text> : null}
      {matches.slice(0, limit).map(item => <PluginCard key={item.id} item={item} popular={popular} />)}
      {limit < matches.length ? <Button title={`载入更多 · ${limit}/${matches.length}`} action={() => setLimit(limit + 24)} /> : null}
      <VStack alignment="leading" spacing={10} padding={{ vertical: 12 }}>
        <Button title="预览桌面小组件" systemImage="rectangle.on.rectangle" action={async () => { await Widget.preview({ family: 'systemMedium' }) }} />
        <Text font={12} foregroundStyle={muted}>{config.warning || '内容来自互联网，版权归原作者所有。'}</Text>
      </VStack>
    </LazyVStack>
  </ScrollView>
}

export default function Dashboard() {
  return <NavigationStack><DirectoryView /></NavigationStack>
}
