import { HStack, Image, Script, Spacer, Text, VStack, Widget } from 'scripting'
import type { LinearGradient } from 'scripting'
import { cached, categoryFor, sorted, sync } from './catalog'
import type { Catalog } from './catalog'

const hot = /^(热门|hot|popular)$/i.test((Widget.parameter ?? '').trim())
const open = Script.createRunURLScheme('Surge Module Hub', { mode: hot ? 'hot' : 'latest' })
const tint = '#CFC8FF'
const gradient: LinearGradient = { colors: ['#252048', '#162641', '#422852'], startPoint: 'topLeading', endPoint: 'bottomTrailing' }

function WidgetView({ data, offline }: { data: Catalog | null; offline: boolean }) {
  const small = Widget.family === 'systemSmall'
  const large = Widget.family === 'systemLarge' || Widget.family === 'systemExtraLarge'
  const list = sorted(data?.modules ?? [], hot ? 'hot' : 'latest').slice(0, small ? 1 : large ? 6 : 3)
  return <VStack alignment="leading" spacing={0} widgetURL={open}
    widgetBackground={Widget.isTransparentMode || Widget.isBlurMode || Widget.isTransparentBackground ? undefined : gradient}
    frame={{ maxWidth: 'infinity', maxHeight: 'infinity', alignment: 'topLeading' }}>
    <HStack spacing={5}>
      <Image systemName="waveform.path" font={small ? 12 : 15} foregroundStyle={tint} />
      <Text font={small ? 12 : 15} fontWeight="bold" foregroundStyle="white" lineLimit={1} minScaleFactor={0.65}>Surge Module Hub</Text>
      {!small ? <Spacer minLength={2} /> : null}
      {!small ? <Text font={11} foregroundStyle={tint}>{hot ? '热门' : '最新'}</Text> : null}
    </HStack>
    <Spacer minLength={3} />
    {list.length ? <VStack alignment="leading" spacing={large ? 12 : 5}>
      {list.map(m => <HStack key={m.id} spacing={6}>
        <Image systemName={categoryFor(data, m.category).icon} font={12} foregroundStyle={tint} frame={{ width: 18 }} />
        <VStack alignment="leading" spacing={3}>
          <Text font={small ? 14 : 13} fontWeight="semibold" foregroundStyle="white" lineLimit={small ? 2 : 1}>{m.name}</Text>
          {small && m.updated ? <Text font={10} foregroundStyle={tint}>{m.updated}</Text> : null}
        </VStack>
        {!small ? <Spacer minLength={3} /> : null}
        {!small ? <Text font={10} foregroundStyle={tint} monospacedDigit>{m.updated || '—'}</Text> : null}
      </HStack>)}
    </VStack> : <Text font={13} foregroundStyle="white">{offline ? '暂无法连接' : '暂无模块'}</Text>}
    <Spacer minLength={3} />
    <HStack spacing={4}>
      <Text font={10} foregroundStyle={tint} lineLimit={1}>{data ? `${data.modules.length} 个模块${offline ? ' · 离线' : ''}` : '模块收集站'}</Text>
      <Spacer minLength={1} /><Image systemName="arrow.up.right" font={9} foregroundStyle={tint} />
    </HStack>
  </VStack>
}
async function main() {
  let data: Catalog | null = null
  let offline = false
  try { data = await sync() } catch { data = cached(); offline = true }
  Widget.present(<WidgetView data={data} offline={offline} />, {
    policy: 'after', date: new Date(Date.now() + (offline ? 20 : 60) * 60_000),
  })
}
main()
