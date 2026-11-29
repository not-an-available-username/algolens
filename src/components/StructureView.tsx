import { useLayoutEffect, useRef, useState } from 'react'
import { Shuffle } from 'lucide-react'
import Typewriter from './Typewriter'
import { useNarrow } from './fx'
import { DEFAULTS, LIMITS, OPS, heapLayout, isWord, randomInit } from '../structures/ds'
import type { DSStep, Item, Ptr, StructId, TNode, Tone } from '../structures/ds'

type T = (en: string, zh: string) => string
const tc = (tone?: Tone) => tone ? `t-${tone}` : ''
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * FLIP for every [data-fid] element inside `ref`: anything that changed position since the
 * last render slides from where it was; anything new pops in. Works for HTML and SVG.
 */
export function useFlip(ref: React.RefObject<HTMLElement>, animate: boolean) {
  const prev = useRef(new Map<string, DOMRect>())
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const els = Array.from(root.querySelectorAll<HTMLElement | SVGGraphicsElement>('[data-fid]'))
    const next = new Map<string, DOMRect>()
    const motion = animate && !reduced() && prev.current.size > 0
    for (const el of els) {
      const key = el.dataset.fid!, r = el.getBoundingClientRect()
      next.set(key, r)
      if (!motion) continue
      const was = prev.current.get(key)
      const scale = el instanceof SVGElement ? (el.ownerSVGElement?.getScreenCTM()?.a || 1) : 1
      if (was) {
        const dx = (was.left - r.left) / scale, dy = (was.top - r.top) / scale
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1)
          el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 360, easing: 'cubic-bezier(.3,.7,.2,1)' })
      } else {
        el.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' })
      }
    }
    prev.current = next
  })
}

const LEGEND: { tone: Tone; en: string; zh: string }[] = [
  { tone: 'hot', en: 'Active', zh: '目前' }, { tone: 'cmp', en: 'Compared', zh: '比較' },
  { tone: 'ok', en: 'Result', zh: '結果' }, { tone: 'new', en: 'New', zh: '新增' }, { tone: 'bad', en: 'Removed', zh: '移除' }
]

export function DSView({ id, s, stepKey, animate, t }: { id: StructId; s: DSStep; stepKey: number; animate: boolean; t: T }) {
  const ref = useRef<HTMLDivElement>(null)
  const narrow = useNarrow()
  useFlip(ref, animate)
  const filled = s.slots?.filter(Boolean).length ?? 0
  const tag = {
    array: `${t('ARRAY', '陣列')} / ${filled} ${t('OF', '/')} ${LIMITS.array}`,
    linkedlist: `${t('LIST', '串列')} / ${s.nodes?.length ?? 0} ${t('NODES', '個節點')}`,
    stack: `${t('STACK', '堆疊')} / ${filled} ${t('OF', '/')} ${LIMITS.stack}`,
    queue: `${t('QUEUE', '佇列')} / ${filled} ${t('OF', '/')} ${LIMITS.queue}`,
    hashtable: `${s.buckets?.flat().length ?? 0} ${t('KEYS', '個鍵')} · ${LIMITS.buckets} ${t('BUCKETS', '個桶')}`,
    bst: `BST / ${s.tree?.length ?? 0} ${t('NODES', '個節點')}`,
    heap: `${t('MIN-HEAP', '最小堆積')} / ${s.slots?.length ?? 0} ${t('ITEMS', '項')}`,
    deque: `${t('DEQUE', '雙端佇列')} / ${filled} ${t('OF', '/')} ${LIMITS.deque}`,
    trie: `TRIE / ${s.ends?.length ?? 0} ${t('WORDS', '個單字')} · ${Math.max(0, (s.tree?.length ?? 1) - 1)} ${t('NODES', '個節點')}`,
    unionfind: `${s.tree?.filter(n => n.parent === null).length ?? 0} ${t('SETS', '個集合')} / ${s.slots?.length ?? 0} ${t('ELEMENTS', '個元素')}`
  }[id]
  return <>
    <div className="panel-heading"><span><Typewriter text={t('EXECUTION VISUALIZATION', '執行視覺化')} speed={22} holdCursor={900} /></span><span className="panel-tag">{tag}</span></div>
    <div className="info-strip">
      <div className="info-region"><span className="info-label">{t('OP:', '操作：')}</span><span className="info-value">{s.op < 0 ? t('load', '載入') : s.opText}</span></div>
      <div className="info-legend">{LEGEND.map(l => <span key={l.tone}><i className={`sw ds-sw ${tc(l.tone)}`} />{t(l.en, l.zh)}</span>)}</div>
    </div>
    <div className={`ds-stage ds-stage-${id}`} ref={ref}>
      {s.mark === 'err' && <div key={stepKey} className="ds-flash" aria-hidden="true" />}
      {s.float && <div className="ds-float"><b>"{s.float.v}"</b><span>{s.float.note}</span></div>}
      {(id === 'array' || id === 'queue' || id === 'deque') && <SlotRow s={s} wrap={id !== 'array'} />}
      {id === 'trie' && <TreeDiagram nodes={s.tree ?? []} tones={s.tones} ptrs={s.ptrs} ends={s.ends} narrow={narrow} />}
      {id === 'unionfind' && <>
        <TreeDiagram nodes={s.tree ?? []} tones={s.tones} ptrs={s.ptrs} narrow={narrow} />
        <SlotRow s={s} compact label="parent[]" />
      </>}
      {id === 'stack' && <StackColumn s={s} />}
      {id === 'linkedlist' && <ListDiagram s={s} narrow={narrow} />}
      {id === 'hashtable' && <Buckets s={s} />}
      {id === 'bst' && <TreeDiagram nodes={s.tree ?? []} tones={s.tones} ptrs={s.ptrs} narrow={narrow} />}
      {id === 'heap' && <>
        <TreeDiagram nodes={heapTree(s.slots as Item[])} tones={s.tones}
          ptrs={s.ptrs.map(p => p.slot !== undefined && s.slots![p.slot] ? { ...p, id: s.slots![p.slot]!.id } : p)} narrow={narrow} />
        <SlotRow s={s} compact />
      </>}
    </div>
  </>
}

// The heap lives in an array; index k sits at level ⌊log₂(k+1)⌋ with parent ⌊(k-1)/2⌋.
function heapTree(a: Item[]): TNode[] {
  const lay = heapLayout(a.length)
  return a.map((it, k) => ({ id: it.id, v: it.v, x: lay[k].x, depth: lay[k].depth, parent: lay[k].parent === null ? null : a[lay[k].parent!].id }))
}

function Tags({ ptrs }: { ptrs: Ptr[] }) {
  return <>{ptrs.map(p => <span key={p.label} className={`ds-tag ${p.tone ?? ''}`}>{p.label}</span>)}</>
}

function SlotRow({ s, wrap = false, compact = false, label }: { s: DSStep; wrap?: boolean; compact?: boolean; label?: string }) {
  const slots = s.slots ?? []
  // A compact row sits under a tree that already uses the same item ids, so its FLIP keys get a prefix.
  const fid = (id: number) => compact ? `a${id}` : String(id)
  return <div className={`ds-slots ${wrap ? 'ring' : ''} ${compact ? 'compact' : ''}`} style={{ ['--n' as string]: slots.length }}>
    {label && <span className="ds-row-label">{label}</span>}
    {slots.map((it, i) => <div className={`ds-slot ${tc(s.slotTones[i])}`} key={i}>
      <div className="ds-tags"><Tags ptrs={s.ptrs.filter(p => p.slot === i)} /></div>
      <div className="ds-well">{it && <div data-fid={fid(it.id)} className={`ds-cell ${tc(s.tones[it.id])}`}>{it.v}</div>}</div>
      <small className="ds-idx">{i}</small>
    </div>)}
    {wrap && <div className="ds-ring-back" aria-hidden="true"><span>↺ mod {slots.length}</span></div>}
  </div>
}

function StackColumn({ s }: { s: DSStep }) {
  const slots = s.slots ?? []
  return <div className="ds-stack">
    {slots.map((it, i) => ({ it, i })).reverse().map(({ it, i }) => <div className={`ds-sslot ${tc(s.slotTones[i])}`} key={i}>
      <small className="ds-idx">{i}</small>
      <div className="ds-well">{it && <div data-fid={it.id} className={`ds-cell ${tc(s.tones[it.id])}`}>{it.v}</div>}</div>
      <div className="ds-tags"><Tags ptrs={s.ptrs.filter(p => p.slot === i)} /></div>
    </div>)}
  </div>
}

function Buckets({ s }: { s: DSStep }) {
  return <div className="ds-buckets">
    {(s.buckets ?? []).map((chain, b) => <div className={`ds-bucket ${tc(s.slotTones[b])}`} key={b}>
      <span className="ds-bidx">{b}</span>
      <div className="ds-chain">
        {chain.length ? chain.map((e, k) => <span className="ds-link-wrap" key={e.id}>
          {k > 0 && <span className="ds-link" aria-hidden="true">→</span>}
          <span data-fid={e.id} className={`ds-cell ${tc(s.tones[e.id])}`}>{e.v}</span>
        </span>) : <span className="ds-null">∅</span>}
      </div>
    </div>)}
  </div>
}

function ListDiagram({ s, narrow }: { s: DSStep; narrow: boolean }) {
  const nodes = s.nodes ?? []
  const perRow = narrow ? 3 : 6
  const NW = 78, NH = 40, GX = 38, RH = 104, X0 = 24, Y0 = 44
  const rows = Math.max(1, Math.ceil(nodes.length / perRow))
  const W = X0 * 2 + perRow * NW + (perRow - 1) * GX, H = Y0 + rows * RH - 20
  const pos = new Map(nodes.map((nd, i) => [nd.id, { x: X0 + (i % perRow) * (NW + GX), y: Y0 + Math.floor(i / perRow) * RH, i }]))
  if (!nodes.length) return <div className="ds-empty">head → null <small>(empty list)</small></div>
  return <svg className="ds-svg ds-list" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Linked list">
    <defs><marker id="ds-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" className="ds-arrowhead" /></marker></defs>
    {nodes.map(nd => {
      const a = pos.get(nd.id)!, sx = a.x + NW - 14, sy = a.y + NH / 2
      if (nd.next === null) return null
      const b = pos.get(nd.next)
      if (!b) return null
      let d: string
      if (b.i === a.i + 1 && Math.floor(b.i / perRow) === Math.floor(a.i / perRow)) d = `M${sx} ${sy} L${b.x - 2} ${b.y + NH / 2}`
      else if (b.i > a.i && b.y === a.y) d = `M${sx} ${a.y} C${sx} ${a.y - 40}, ${b.x + 20} ${b.y - 40}, ${b.x + 20} ${b.y - 2}`
      else if (b.i > a.i) d = `M${sx} ${a.y + NH} C${sx} ${a.y + NH + 40}, ${b.x - 40} ${b.y + NH / 2}, ${b.x - 2} ${b.y + NH / 2}`
      else d = `M${sx} ${a.y + NH} C${sx} ${a.y + NH + 46}, ${b.x + 24} ${b.y + NH + 46}, ${b.x + 24} ${b.y + NH + 2}`
      return <path key={nd.id} d={d} className={`ds-edge ${s.tones[nd.id] === 'bad' ? 'faint' : ''}`} markerEnd="url(#ds-arrow)" />
    })}
    {nodes.map(nd => {
      const a = pos.get(nd.id)!
      const tags = [...(s.head === nd.id ? [{ label: 'head', tone: 'cold' as const }] : []), ...s.ptrs.filter(p => p.id === nd.id && p.label !== 'head')]
      return <g key={nd.id} data-fid={nd.id} className={`ds-node ${tc(s.tones[nd.id])}`}>
        <rect className="ds-box" x={a.x} y={a.y} width={NW - 28} height={NH} />
        <rect className="ds-box ds-ptrbox" x={a.x + NW - 28} y={a.y} width={28} height={NH} />
        <text x={a.x + (NW - 28) / 2} y={a.y + NH / 2 + 6} textAnchor="middle">{nd.v}</text>
        {nd.next === null ? <line className="ds-nullslash" x1={a.x + NW - 24} y1={a.y + NH - 5} x2={a.x + NW - 4} y2={a.y + 5} /> : <circle className="ds-dot" cx={a.x + NW - 14} cy={a.y + NH / 2} r={3.5} />}
        {tags.map((p, k) => <text key={p.label} className={`ds-svgtag ${p.tone ?? ''}`} x={a.x + (NW - 28) / 2} y={a.y - 10 - k * 18} textAnchor="middle">{p.label}</text>)}
      </g>
    })}
  </svg>
}

export function TreeDiagram({ nodes, tones, ptrs, narrow, ends }: { nodes: TNode[]; tones: Record<number, Tone>; ptrs: Ptr[]; narrow: boolean; ends?: number[] }) {
  if (!nodes.length) return <div className="ds-empty">root → null <small>(empty)</small></div>
  const maxD = Math.max(...nodes.map(n => n.depth))
  const W = narrow ? Math.max(360, nodes.length * 36) : Math.max(680, nodes.length * 46)
  const DY = 66, Y0 = 46, R = 19
  const H = Y0 + maxD * DY + R + 18
  const at = new Map(nodes.map(n => [n.id, { x: 26 + n.x * (W - 52), y: Y0 + n.depth * DY }]))
  const lit = (id: number) => !!tones[id] && tones[id] !== 'cmp'
  return <svg className="ds-svg ds-tree" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Tree">
    {nodes.map(n => {
      if (n.parent === null || !at.has(n.parent)) return null
      const a = at.get(n.parent)!, b = at.get(n.id)!
      return <line key={'e' + n.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={`ds-edge ${lit(n.id) && lit(n.parent) ? 'lit' : ''}`} />
    })}
    {nodes.map(n => {
      const p = at.get(n.id)!
      const tags = ptrs.filter(q => q.id === n.id)
      return <g key={n.id} data-fid={n.id} className={`ds-node ${tc(tones[n.id])}`}>
        <circle className="ds-disc" cx={p.x} cy={p.y} r={R} />
        {ends?.includes(n.id) && <circle className="ds-endring" cx={p.x} cy={p.y} r={R - 4} />}
        <text x={p.x} y={p.y + 6} textAnchor="middle">{n.v}</text>
        {tags.map((q, k) => <text key={q.label} className={`ds-svgtag ${q.tone ?? ''}`} x={p.x} y={p.y - R - 8 - k * 17} textAnchor="middle">{q.label}</text>)}
      </g>
    })}
  </svg>
}

// ---------- input panel: starting contents, the program, and one-tap operations ----------
export function DSInput({ id, init, program, errors, onInit, onProgram, onQuick, t }: {
  id: StructId; init: string; program: string; errors: string[]; t: T
  onInit: (v: string) => void; onProgram: (v: string) => void; onQuick: (opText: string) => void
}) {
  const uf = id === 'unionfind'
  const [val, setVal] = useState(id === 'hashtable' ? 'mango' : id === 'trie' ? 'card' : uf ? '5' : '42')
  const [idx, setIdx] = useState(uf ? '2' : '0')
  const needsIndex = uf || OPS[id].some(o => o.arg.startsWith('index'))
  const valueOk = id === 'hashtable' ? /^[A-Za-z0-9_-]{1,10}$/.test(val) : id === 'trie' ? isWord(val) : /^-?\d{1,3}$/.test(val)
  const idxOk = /^\d{1,2}$/.test(idx)
  const limit = { array: LIMITS.array, linkedlist: LIMITS.list, stack: LIMITS.stack, queue: LIMITS.queue, deque: LIMITS.deque, hashtable: LIMITS.keys, bst: LIMITS.bst, heap: LIMITS.heap, trie: LIMITS.words, unionfind: LIMITS.uf }[id]
  const initHint = id === 'hashtable' ? t('WORDS OR NUMBERS', '單字或數字') : id === 'trie' ? t('WORDS, LETTERS ONLY', '單字，僅限字母') : uf ? t('NUMBER OF ELEMENTS 2..10', '元素數量 2..10') : t('NUMBERS -999..999', '數字 -999..999')
  return <>
    <label className="field-label">{t('INITIAL CONTENTS', '初始內容')} <small>{initHint}{uf ? '' : ` · ${t('MAX', '最多')} ${limit}`}</small></label>
    <input className="text-input" value={init} onChange={e => onInit(e.target.value)} spellCheck={false} />
    <label className="field-label">{t('PROGRAM', '程式')} <small>{t('RUNS IN ORDER', '依序執行')} · {t('MAX', '最多')} {LIMITS.ops}</small></label>
    <textarea value={program} onChange={e => onProgram(e.target.value)} spellCheck={false} />
    {errors.length > 0 && <div className="input-error">! {errors.slice(0, 3).join(' · ')}</div>}
    <div className="ds-quick">
      <span className="ds-quick-label">{t('RUN ONE OPERATION', '執行單一操作')}</span>
      <div className="ds-quick-args">
        {needsIndex && <label>{uf ? 'a' : t('index', '索引')}<input className="text-input" value={idx} onChange={e => setIdx(e.target.value.trim())} inputMode="numeric" /></label>}
        <label>{uf ? 'b' : id === 'hashtable' ? t('key', '鍵') : id === 'trie' ? t('word', '單字') : t('value', '值')}<input className="text-input" value={val} onChange={e => setVal(e.target.value.trim())} inputMode={id === 'hashtable' || id === 'trie' ? 'text' : 'numeric'} spellCheck={false} /></label>
      </div>
      <div className="input-actions ds-ops">{OPS[id].map(o => {
        const args = o.arg === 'none' ? [] : o.arg === 'index' || (uf && o.arg === 'value') ? [idx] : o.arg === 'index value' || o.arg === 'pair' ? [idx, val] : [val]
        const usesIdx = o.arg.startsWith('index') || o.arg === 'pair' || (uf && o.arg === 'value')
        const usesVal = o.arg !== 'none' && o.arg !== 'index' && !(uf && o.arg === 'value')
        const ok = (!usesIdx || idxOk) && (!usesVal || valueOk)
        return <button key={o.name} disabled={!ok} onClick={() => onQuick([o.name, ...args].join(' '))}>{o.name}{args.length ? ` ${args.join(' ')}` : ''}</button>
      })}</div>
    </div>
    <div className="input-actions"><button onClick={() => onInit(randomInit(id))}><Shuffle size={12} /> {t('RANDOM CONTENTS', '隨機內容')}</button><button onClick={() => onProgram('')}>{t('CLEAR PROGRAM', '清除程式')}</button><button onClick={() => { onInit(DEFAULTS[id].init); onProgram(DEFAULTS[id].program) }}>{t('DEFAULT', '預設值')}</button></div>
  </>
}
