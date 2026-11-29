import { useRef } from 'react'
import { useFlip } from './StructureView'
import type { Frontier, Hood, HoodKind } from '../algorithms/graph'
import type { ModuleId } from '../algorithms/registry'

type T = (en: string, zh: string) => string

const INFO: Record<HoodKind, { name: [string, string]; tag: [string, string]; link: ModuleId; open: [string, string] }> = {
  queue: { name: ['QUEUE', '佇列'], tag: ['FIFO · FIRST IN, FIRST OUT', '先進先出'], link: 'queue', open: ['OPEN QUEUE', '開啟佇列'] },
  stack: { name: ['STACK', '堆疊'], tag: ['LIFO · LAST IN, FIRST OUT', '後進先出'], link: 'stack', open: ['OPEN STACK', '開啟堆疊'] },
  callstack: { name: ['CALL STACK', '呼叫堆疊'], tag: ['RECURSION RUNS ON A STACK', '遞迴靠堆疊運作'], link: 'stack', open: ['OPEN STACK', '開啟堆疊'] },
  heap: { name: ['MIN-HEAP', '最小堆積'], tag: ['PRIORITY QUEUE · SMALLEST AT [0]', '優先佇列 · 最小值在 [0]'], link: 'heap', open: ['OPEN HEAP', '開啟堆積'] },
  uf: { name: ['UNION-FIND', '併查集'], tag: ['parent[] · EACH ROOT NAMES A SET', 'parent[] · 每個根代表一個集合'], link: 'unionfind', open: ['OPEN UNION-FIND', '開啟併查集'] }
}

/** The helper data structure an algorithm leans on, drawn live next to the algorithm itself. */
export default function HoodPanel({ hood, animate, t, mode, onMode, onOpen }: {
  hood: Hood; animate: boolean; t: T
  mode?: Frontier; onMode?: (m: Frontier) => void; onOpen?: (id: ModuleId) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useFlip(ref, animate)
  const info = INFO[hood.kind]
  const { items } = hood
  const tone = (key: string) => hood.out.includes(key) ? 't-bad' : hood.hot.includes(key) ? (hood.kind === 'uf' ? 't-hot' : 't-new') : ''
  const lastIdx = items.length - 1
  const tagFor = (i: number): string | null => {
    if (hood.kind === 'queue') return items.length === 1 ? 'front=rear' : i === 0 ? 'front' : i === lastIdx ? 'rear' : null
    if (hood.kind === 'stack' || hood.kind === 'callstack') return i === lastIdx ? 'top' : null
    if (hood.kind === 'heap') return i === 0 ? 'min' : null
    return items[i].label === items[i].sub ? 'root' : null
  }
  const sets = hood.kind === 'uf' ? groups(hood) : []
  return <section className="panel hood-panel" data-id="UNDER_THE_HOOD">
    <div className="panel-heading"><span>{t('UNDER THE HOOD', '幕後結構')} · {t(...info.name)}</span><span className="panel-tag">{t(...info.tag)}</span></div>
    <div className="hood-top">
      <div className="hood-op"><span className="log-p">&gt;</span> {hood.op || <span className="muted">—</span>}</div>
      {mode && onMode && <div className="hood-mode" role="group" aria-label={t('Frontier container', '待訪容器')}>
        <span>{t('CONTAINER', '容器')}</span>
        <button className={mode === 'queue' ? 'picked' : ''} aria-pressed={mode === 'queue'} onClick={() => onMode('queue')}>{t('QUEUE', '佇列')}</button>
        <button className={mode === 'stack' ? 'picked' : ''} aria-pressed={mode === 'stack'} onClick={() => onMode('stack')}>{t('STACK', '堆疊')}</button>
      </div>}
    </div>
    <div className={`hood-row hood-${hood.kind}`} ref={ref}>
      {hood.kind === 'queue' && <span className="hood-end">{t('OUT', '出')} ←</span>}
      {(hood.kind === 'stack' || hood.kind === 'callstack') && <span className="hood-end">{t('BOTTOM', '底')}</span>}
      {items.length ? items.map((it, i) => <div className="hood-slot" key={it.key}>
        <span className="hood-tag">{tagFor(i) ?? ''}</span>
        {hood.kind === 'uf' && <span className="hood-name">{it.label}</span>}
        <div data-fid={`h-${it.key}`} className={`ds-cell hood-cell ${tone(it.key)} ${hood.kind === 'uf' && it.label === it.sub ? 'is-root' : ''}`}>
          {hood.kind === 'uf' ? it.sub : hood.kind === 'callstack' ? it.sub : it.label}
          {hood.kind === 'heap' && <small>{it.sub}</small>}
        </div>
        {hood.kind === 'heap' && <small className="ds-idx">{i}</small>}
      </div>) : <span className="hood-empty">∅ {t('empty', '空')}</span>}
      {hood.kind === 'queue' && <span className="hood-end">← {t('IN', '入')}</span>}
      {(hood.kind === 'stack' || hood.kind === 'callstack') && <span className="hood-end">{t('TOP', '頂')} ⇅</span>}
    </div>
    <div className="hood-foot">
      <span className="hood-note">{note(hood, sets, mode, t)}</span>
      {onOpen && <button className="hood-link" onClick={() => onOpen(info.link)}>▸ {t(...info.open)}</button>}
    </div>
  </section>
}

function groups(hood: Hood): string[][] {
  const parent = Object.fromEntries(hood.items.map(it => [it.label, it.sub!]))
  const root = (v: string) => { let r = v, n = 0; while (parent[r] !== r && n++ < 50) r = parent[r]; return r }
  const by = new Map<string, string[]>()
  for (const it of hood.items) { const r = root(it.label); by.set(r, [...(by.get(r) ?? []), it.label]) }
  return [...by.values()]
}

function note(hood: Hood, sets: string[][], mode: Frontier | undefined, t: T) {
  switch (hood.kind) {
    case 'queue': return t('Nodes leave in the order they were found, so the search spreads out level by level.', '節點依被發現的順序離開，所以搜尋一層一層向外擴散。')
    case 'stack': return mode ? t('The newest node leaves first, so the search dives down one path before backing up — DFS behaviour from BFS code.', '最新的節點先離開，所以搜尋先沿一條路深入再回頭——用 BFS 的程式碼跑出 DFS 的行為。') : t('Last in, first out.', '後進先出。')
    case 'callstack': return t('Each recursive call waits here until its neighbours are done; returning pops it off.', '每個遞迴呼叫在此等待鄰居處理完；返回時彈出。')
    case 'heap': return t('Extract-min always takes index 0; pushes sift up, so both cost O(log n).', '取出最小值永遠拿索引 0；新元素向上調整，兩者都是 O(log n)。')
    default: return sets.length ? `${t('SETS', '集合')}: ${sets.map(g => `{${g.join(',')}}`).join(' ')}` : t('Sets appear once the edges are sorted.', '邊排序後才建立集合。')
  }
}
