import { HStack, Image, Link, Script, Spacer, Text, VStack, Widget } from 'scripting'
import type { DynamicShapeStyle, LinearGradient } from 'scripting'
import { cachedWidget, categoryFor, sorted, syncWidget, wash } from './catalog'
import type { Catalog } from './catalog'

// 和 surge.roayc.com 一致：白底（夜间深色）、等宽字体、Surge 渐变标题
const surface = { light: '#FFFFFF', dark: '#171A20' } satisfies DynamicShapeStyle
const ink = { light: '#1C1730', dark: '#E9EBEF' } satisfies DynamicShapeStyle
const muted = { light: '#5E5876', dark: '#9BA2AE' } satisfies DynamicShapeStyle
const btnSoft = { light: '#E5EEFB', dark: '#1A2536' } satisfies DynamicShapeStyle
const btnSoftInk = { light: '#1F64BF', dark: '#8FC0FF' } satisfies DynamicShapeStyle
const surgeText: LinearGradient = { colors: ['#3E9AED', '#8C8BF8', '#B965F1', '#EB8FE7', '#FEB67A'], startPoint: 'leading', endPoint: 'trailing' }
const mono = 'monospaced' as const
const logoPath = `${Script.directory}/assets/logo.png`

const hot = /^(热门|hot|popular)$/i.test((Widget.parameter ?? '').trim())
const open = Script.createRunURLScheme('Surge Module Hub', { mode: hot ? 'hot' : 'latest' })
// 点某一行直接打开那个模块的详情弹窗
const openModule = (id: string) => Script.createRunURLScheme('Surge Module Hub', { mode: hot ? 'hot' : 'latest', id })

function WidgetView({ data, offline }: { data: Catalog | null; offline: boolean }) {
  const small = Widget.family === 'systemSmall'
  const large = Widget.family === 'systemLarge' || Widget.family === 'systemExtraLarge'
  const list = sorted(data?.modules ?? [], hot ? 'hot' : 'latest').slice(0, small ? 1 : large ? 6 : 3)
  const plain = Widget.isTransparentMode || Widget.isBlurMode || Widget.isTransparentBackground
  const first = list[0]
  // 小号小组件只能整体点击：直接打开显示的那个模块；中号和大号每一行单独可点
  return <VStack alignment="leading" spacing={0} widgetURL={small && first ? openModule(first.id) : open} widgetBackground={plain ? undefined : surface}
    frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
    <HStack spacing={6}>
      <Image filePath={logoPath} resizable frame={{ width: small ? 16 : 18, height: small ? 16 : 18 }} />
      <HStack spacing={0}>
        <Text font={small ? 12 : 14} fontWeight="heavy" fontDesign={mono} foregroundStyle={surgeText} lineLimit={1}>Surge</Text>
        <Text font={small ? 12 : 14} fontWeight="heavy" fontDesign={mono} foregroundStyle={ink} lineLimit={1} minScaleFactor={0.7}>{small ? '' : ' Module Hub'}</Text>
      </HStack>
      <Spacer minLength={2} />
      <Text font={10} fontWeight="bold" fontDesign={mono} foregroundStyle={btnSoftInk}
        padding={{ horizontal: 7, vertical: 2 }} background={{ style: btnSoft, shape: 'capsule' }}>{hot ? '热门' : '最新'}</Text>
    </HStack>
    <Spacer minLength={4} />
    {small ? (first ? <VStack alignment="leading" spacing={5}>
      <Image systemName={categoryFor(data, first.category).icon} font={15} foregroundStyle={categoryFor(data, first.category).color}
        frame={{ width: 32, height: 32 }} background={{ style: wash(categoryFor(data, first.category).color), shape: { type: 'rect', cornerRadius: 9, style: 'continuous' } }} />
      <Text font={14} fontWeight="bold" fontDesign={mono} foregroundStyle={ink} lineLimit={2}>{first.title}</Text>
      <Text font={10} fontDesign={mono} foregroundStyle={muted} lineLimit={1}>{first.updated || categoryFor(data, first.category).name}</Text>
    </VStack> : <Text font={13} fontDesign={mono} foregroundStyle={ink}>{offline ? '暂无法连接' : '暂无模块'}</Text>)
    : list.length ? <VStack alignment="leading" spacing={large ? 10 : 6}>
      {list.map(m => {
        const c = categoryFor(data, m.category)
        return <Link key={m.id} url={openModule(m.id)}><HStack spacing={8}>
          <Image systemName={c.icon} font={11} foregroundStyle={c.color} frame={{ width: 24, height: 24 }}
            background={{ style: wash(c.color), shape: { type: 'rect', cornerRadius: 7, style: 'continuous' } }} />
          <VStack alignment="leading" spacing={1}>
            <Text font={13} fontWeight="semibold" fontDesign={mono} foregroundStyle={ink} lineLimit={1}>{m.title}</Text>
            {large && m.author ? <Text font={10} fontDesign={mono} foregroundStyle={muted} lineLimit={1}>{m.author}</Text> : null}
          </VStack>
          <Spacer minLength={3} />
          <Text font={10} fontDesign={mono} foregroundStyle={muted} monospacedDigit lineLimit={1}>{m.updated ? m.updated.slice(5) : c.name}</Text>
        </HStack></Link>
      })}
    </VStack> : <Text font={13} fontDesign={mono} foregroundStyle={ink}>{offline ? '暂无法连接' : '暂无模块'}</Text>}
    <Spacer minLength={4} />
    {/* 用了按行链接后整体点击不再生效，底栏单独链接到列表 */}
    {!small ? <Link url={open}><HStack spacing={4}>
      <Text font={10} fontDesign={mono} foregroundStyle={muted} lineLimit={1}>{data ? `${data.total} 个模块${offline ? ' · 离线' : ''}` : '模块收集站'}</Text>
      <Spacer minLength={1} /><Image systemName="arrow.up.right" font={9} fontWeight="semibold" foregroundStyle={btnSoftInk} />
    </HStack></Link> : null}
  </VStack>
}

async function main() {
  let data: Catalog | null = null
  let offline = false
  try { data = await syncWidget(hot) } catch { data = cachedWidget(hot); offline = true }
  Widget.present(<WidgetView data={data} offline={offline} />, {
    policy: 'after', date: new Date(Date.now() + (offline ? 20 : 60) * 60_000),
  })
}
main()
