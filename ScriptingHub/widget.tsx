import { HStack, Image, Script, Spacer, Text, VStack, Widget } from 'scripting'
import { formatDate, loadCatalog } from './catalog'
import type { Catalog, Plugin } from './catalog'
import type { LinearGradient } from 'scripting'

const accent = '#C4BAFF'
const ink = '#FFFFFF'
const muted = '#C5C8E7'
const plate = '#37325B'
const popular = /^(热门|popular|hot)$/i.test((Widget.parameter ?? '').trim())
const openURL = Script.createRunURLScheme('ScriptingHub', { mode: popular ? 'popular' : 'latest' })
const mode = popular ? '热门' : '最新'

function stamp(item: Plugin) {
  if (popular) return `#${item.rank}`
  return formatDate(item.time)
}

function PluginRow({ item, detailed }: { item: Plugin; detailed: boolean }) {
  return (
    <HStack spacing={8}>
      <Image systemName={item.symbol || 'puzzlepiece.extension'} font={11} foregroundStyle={accent}
        frame={{ width: detailed ? 28 : 22, height: detailed ? 28 : 20 }}
        background={{ style: plate, shape: { type: 'rect', cornerRadius: 7 } }} />
      <VStack alignment="leading" spacing={1}>
        <Text font={13} fontWeight="semibold" foregroundStyle={ink} lineLimit={1}>{item.name}</Text>
        {detailed && item.author ? <Text font={10} foregroundStyle={muted} lineLimit={1}>{item.author}{item.version ? ` · v${item.version}` : ''}</Text> : null}
      </VStack>
      <Spacer minLength={4} />
      <Text font={10} monospacedDigit foregroundStyle={muted} lineLimit={1}>{stamp(item)}</Text>
    </HStack>
  )
}

function HubView({ snapshot, offline }: Catalog) {
  const small = Widget.family === 'systemSmall'
  const large = Widget.family === 'systemLarge' || Widget.family === 'systemExtraLarge'
  const limit = small ? 1 : large ? 6 : 3
  const entries = (popular ? snapshot?.popular : snapshot?.latest)?.slice(0, limit) ?? []
  const featured = entries[0]
  const background: LinearGradient | undefined = Widget.isTransparentMode || Widget.isBlurMode || Widget.isTransparentBackground
    ? undefined
    : { colors: ['#312653', '#171B33', '#15273B'], startPoint: 'topLeading', endPoint: 'bottomTrailing' }
  const count = snapshot ? `${snapshot.total} 个插件${offline ? ' · 离线' : ''}` : (offline ? '暂无法连接' : '插件中心')
  return (
    <VStack alignment="leading" spacing={0} widgetBackground={background} widgetURL={openURL}
      frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
      <HStack spacing={6}>
        <Image systemName="square.stack.3d.up.fill" font={small ? 13 : 15} foregroundStyle={accent} />
        <Text font={small ? 13 : 15} fontWeight="bold" foregroundStyle={ink} lineLimit={1} minScaleFactor={0.7}>ScriptingHub</Text>
        <Spacer minLength={0} />
        {!small ? <Text font={10} fontWeight="semibold" foregroundStyle={accent}
          padding={{ horizontal: 7, vertical: 3 }} background={{ style: plate, shape: 'capsule' }}>{mode}</Text> : null}
      </HStack>
      {small ? (
        <>
          <Spacer minLength={4} />
          <HStack spacing={5}>
            {featured ? <Image systemName={featured.symbol || 'puzzlepiece.extension'} font={11} foregroundStyle={accent} /> : null}
            <Text font={10} fontWeight="semibold" foregroundStyle={accent} lineLimit={1}>{mode}{featured && stamp(featured) ? ` · ${stamp(featured)}` : ''}</Text>
          </HStack>
          <Text font={16} fontWeight="bold" foregroundStyle={ink} lineLimit={2} padding={{ top: 3 }}>
            {featured?.name ?? (offline ? '暂无法同步' : '暂无插件')}
          </Text>
          <Spacer minLength={4} />
        </>
      ) : entries.length ? (
        <>
          <Spacer minLength={3} />
          <VStack alignment="leading" spacing={large ? 6 : 3}>
            {entries.map(item => <PluginRow key={item.id} item={item} detailed={large} />)}
          </VStack>
          <Spacer minLength={3} />
        </>
      ) : (
        <>
          <Spacer minLength={3} />
          <Text font={14} foregroundStyle={ink}>{offline ? '无法同步，点按前往网站' : popular ? '暂无热门排名' : '暂无插件'}</Text>
          <Spacer minLength={3} />
        </>
      )}
      <HStack spacing={4}>
        <Text font={10} foregroundStyle={muted} lineLimit={1}>{count}</Text>
        <Spacer minLength={2} />
        <Image systemName="arrow.up.right" font={10} fontWeight="semibold" foregroundStyle={accent} />
      </HStack>
    </VStack>
  )
}

async function main() {
  const catalog = await loadCatalog()
  const minutes = catalog.offline ? 20 : 60
  Widget.present(<HubView {...catalog} />, {
    policy: 'after', date: new Date(Date.now() + minutes * 60_000),
  })
}

main()
