import { HStack, Image, Link, Script, Spacer, Text, VStack, Widget } from 'scripting'
import type { DynamicShapeStyle } from 'scripting'
import { formatDate, loadCatalog } from './catalog'
import type { Catalog, Plugin } from './catalog'

// 和 scripting.roayc.com 一致：白底（夜间深灰）、苹果蓝、浅灰图标底
const surface = { light: '#FFFFFF', dark: '#1C1C1E' } satisfies DynamicShapeStyle
const soft = { light: '#F2F2F7', dark: '#2C2C2E' } satisfies DynamicShapeStyle
const ink = { light: '#1D1D1F', dark: '#F5F5F7' } satisfies DynamicShapeStyle
const muted = { light: '#86868B', dark: '#8E8E93' } satisfies DynamicShapeStyle
const blue = { light: '#0071E3', dark: '#2997FF' } satisfies DynamicShapeStyle
const blueWash = { light: 'rgba(0,113,227,0.08)', dark: 'rgba(41,151,255,0.16)' } satisfies DynamicShapeStyle
const logoPath = `${Script.directory}/assets/logo.png`

const popular = /^(热门|popular|hot)$/i.test((Widget.parameter ?? '').trim())
const openURL = Script.createRunURLScheme('ScriptingHub', { mode: popular ? 'popular' : 'latest' })
// 点某一行直接打开那个插件的详情
const openPlugin = (id: number) => Script.createRunURLScheme('ScriptingHub', { mode: popular ? 'popular' : 'latest', id: String(id) })
const mode = popular ? '热门' : '最新'

function stamp(item: Plugin) {
  if (popular) return item.rank ? `#${item.rank}` : ''
  return formatDate(item.time).slice(5)
}

function Tile({ symbol, size }: { symbol?: string; size: number }) {
  return <Image systemName={symbol || 'puzzlepiece.extension'} font={size * 0.48} foregroundStyle={blue}
    frame={{ width: size, height: size }} background={{ style: soft, shape: { type: 'rect', cornerRadius: size * 0.28, style: 'continuous' } }} />
}

function PluginRow({ item, detailed }: { item: Plugin; detailed: boolean }) {
  return (
    <HStack spacing={9}>
      <Tile symbol={item.symbol} size={detailed ? 30 : 24} />
      <VStack alignment="leading" spacing={1}>
        <Text font={13} fontWeight="semibold" foregroundStyle={ink} lineLimit={1}>{item.name}</Text>
        {detailed && item.author ? <Text font={10} foregroundStyle={muted} lineLimit={1}>{item.author}{item.version ? ` · v${item.version}` : ''}</Text> : null}
      </VStack>
      <Spacer minLength={4} />
      <Text font={11} fontWeight="medium" monospacedDigit foregroundStyle={muted} lineLimit={1}>{stamp(item)}</Text>
    </HStack>
  )
}

function HubView({ snapshot, offline }: Catalog) {
  const small = Widget.family === 'systemSmall'
  const large = Widget.family === 'systemLarge' || Widget.family === 'systemExtraLarge'
  const limit = small ? 1 : large ? 6 : 3
  const entries = (popular ? snapshot?.popular : snapshot?.latest)?.slice(0, limit) ?? []
  const featured = entries[0]
  const plain = Widget.isTransparentMode || Widget.isBlurMode || Widget.isTransparentBackground
  const count = snapshot ? `${snapshot.total} 个插件${offline ? ' · 离线' : ''}` : (offline ? '暂无法连接' : '插件中心')
  return (
    <VStack alignment="leading" spacing={0} widgetBackground={plain ? undefined : surface} widgetURL={small && featured ? openPlugin(featured.id) : openURL}
      frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
      <HStack spacing={7}>
        <Image filePath={logoPath} resizable frame={{ width: small ? 20 : 22, height: small ? 20 : 22 }}
          clipShape={{ type: 'rect', cornerRadius: 5, style: 'continuous' }} />
        <Text font={small ? 14 : 15} fontWeight="heavy" foregroundStyle={blue} lineLimit={1} minScaleFactor={0.7}>ScriptingHub</Text>
        <Spacer minLength={0} />
        {!small ? <Text font={11} fontWeight="bold" foregroundStyle={blue}
          padding={{ horizontal: 9, vertical: 3 }} background={{ style: blueWash, shape: 'capsule' }}>{mode}</Text> : null}
      </HStack>
      {small ? (
        <>
          <Spacer minLength={6} />
          {featured ? <Tile symbol={featured.symbol} size={34} /> : null}
          <Text font={15} fontWeight="bold" foregroundStyle={ink} lineLimit={2} padding={{ top: 7 }}>
            {featured?.name ?? (offline ? '暂无法同步' : '暂无插件')}
          </Text>
          <Text font={10} fontWeight="semibold" foregroundStyle={muted} lineLimit={1} padding={{ top: 2 }}>
            {mode}{featured && stamp(featured) ? ` · ${stamp(featured)}` : ''}
          </Text>
          <Spacer minLength={2} />
        </>
      ) : entries.length ? (
        <>
          <Spacer minLength={4} />
          <VStack alignment="leading" spacing={large ? 9 : 6}>
            {entries.map(item => <Link key={item.id} url={openPlugin(item.id)}><PluginRow item={item} detailed={large} /></Link>)}
          </VStack>
          <Spacer minLength={4} />
        </>
      ) : (
        <>
          <Spacer minLength={4} />
          <Text font={14} foregroundStyle={ink}>{offline ? '无法同步，点按打开' : popular ? '暂无热门排名' : '暂无插件'}</Text>
          <Spacer minLength={4} />
        </>
      )}
      {/* 用了按行链接后整体点击不再生效，底栏单独链接到列表 */}
      {!small ? <Link url={openURL}><HStack spacing={4}>
        <Text font={10} fontWeight="medium" foregroundStyle={muted} lineLimit={1}>{count}</Text>
        <Spacer minLength={2} />
        <Image systemName="arrow.up.right" font={10} fontWeight="semibold" foregroundStyle={blue} />
      </HStack></Link> : null}
    </VStack>
  )
}

async function main() {
  const catalog = await loadCatalog(popular)
  const minutes = catalog.offline ? 20 : 60
  Widget.present(<HubView {...catalog} />, {
    policy: 'after', date: new Date(Date.now() + minutes * 60_000),
  })
}

main()
