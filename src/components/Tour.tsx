import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ModuleDef } from '../algorithms/registry'

type T = (en: string, zh: string) => string
type Box = { top: number; left: number; width: number; height: number }
type Step = { target: string; title: [string, string]; body: [string, string] }

// What the picture means depends on the kind of module.
function pictureStep(mod: ModuleDef): Step {
  const target = '.bar-stage, .graph-wrap, .dp-wrap, .ds-stage'
  const title: [string, string] = ['THE PICTURE', '視覺化']
  if (mod.category === 'sorting') return { target, title, body: ['Each bar is one value. White bars are being compared, bright green bars are moving, and dim green bars are already in their final place.', '每根長條是一個數值。白色是正在比較的，亮綠色是正在移動的，暗綠色代表已經排好。'] }
  if (mod.category === 'searching') return { target, title, body: ['The bars are the array. The white bar is the one being checked, the green window is where the target can still be, and faded bars have been ruled out.', '長條就是陣列。白色是正在檢查的，綠色範圍是目標還可能在的地方，變暗的已被排除。'] }
  if (mod.category === 'graph') return { target, title, body: ['Squares are vertices and lines are edges (numbers are weights). The bright square is where the algorithm is now; filled squares are finished. You can drag squares around.', '方塊是頂點，線是邊（數字是權重）。亮起的方塊是演算法目前的位置，填滿的代表已完成。方塊可以拖曳。'] }
  if (mod.category === 'dp') return { target, title, body: ['Each cell is one smaller problem. The bright cell is being filled in, using the outlined cells it depends on. The last cell is the answer.', '每一格是一個較小的子問題。亮起的格子正在填入，依據框起的格子計算。最後一格就是答案。'] }
  return { target, title, body: ['This is the structure in memory. Bright means being worked on, dashed means being compared, green is a result, and red is being removed. Tags like top or head are pointers.', '這是結構在記憶體中的樣子。亮起代表正在處理，虛線代表比較中，綠色是結果，紅色是被移除。top、head 等標籤是指標。'] }
}

function buildSteps(mod: ModuleDef): Step[] {
  const ds = mod.section === 'structures'
  return [
    { target: '.visualizer-heading h1', title: ['WELCOME', '歡迎'], body: [`This page plays ${mod.en} one step at a time, so you can watch exactly what it does. The tour takes about a minute.`, `這一頁會一步一步播放「${mod.zh}」，讓你看清楚它每一步做了什麼。導覽大約一分鐘。`] },
    { target: '.transport', title: ['PLAY CONTROLS', '播放控制'], body: ['▶ runs it. ◀◀ and ▶▶ move one step back or forward, and the outer buttons jump to the start or the end. On a keyboard: Space, ← and →.', '▶ 開始執行。◀◀ 與 ▶▶ 前後各走一步，最外側按鈕跳到開頭或結尾。鍵盤：空白鍵、← 與 →。'] },
    { target: '.knob-wrap', title: ['SPEED', '速度'], body: ['Turn the knob to change the speed: drag it, scroll over it, or use the - and = keys. Slow it right down the first time.', '轉動旋鈕調整速度：拖曳、在上面捲動，或按 - 與 = 鍵。第一次建議放慢一點。'] },
    pictureStep(mod),
    { target: '.step-caption-row', title: ['WHAT IS HAPPENING', '目前發生什麼'], body: ['This line says what the current step does, in plain words. If you only read one thing, read this.', '這一行用白話說明目前這一步在做什麼。只看一個地方的話，就看這裡。'] },
    { target: '.code-panel', title: ['THE CODE', '程式碼'], body: ['The highlighted line is the code running right now, so you can match each move in the picture to the line that caused it.', '亮起的那一行就是正在執行的程式碼，可以把圖中的每個動作對應到造成它的那一行。'] },
    { target: '.timeline', title: ['TIMELINE', '時間軸'], body: ['Drag along the timeline to jump to any moment. The tick marks show the important events, like swaps or visits.', '沿著時間軸拖曳可跳到任何時刻。刻度標示重要事件，例如交換或走訪。'] },
    { target: '.hood-panel', title: ['UNDER THE HOOD', '幕後結構'], body: ['The helper data structure this algorithm relies on, updating live. Use the link to open that structure on its own page.', '這個演算法依賴的輔助資料結構，會即時更新。用連結可開啟該結構的獨立頁面。'] },
    { target: '.input-panel', title: ['YOUR OWN INPUT', '自訂輸入'], body: ds ? ['Change the starting contents or the program of operations. The one-tap buttons add a single operation and play it straight away.', '修改初始內容或操作程式。單一操作按鈕會加入一個操作並立刻播放。'] : ['Try your own input here: change the values and the run starts over with them. The RANDOMIZE button is a quick way to experiment.', '在這裡試試自己的輸入：修改數值後會重新開始執行。「隨機產生」可以快速實驗。'] },
    { target: '.top-view', title: ['SIMPLE OR DETAILED', '簡易或詳細'], body: ['SIMPLE shows the essentials. DETAILED adds the variables, the full log and the counters. Press ? any time to see this tour again.', '「簡易」只顯示重點。「詳細」加入變數、完整紀錄與計數。隨時按 ? 可再看一次導覽。'] },
    { target: '.eject-button', title: ['WHEN YOU ARE DONE', '結束之後'], body: ['A run report pops up at the end, and practice problems wait at the bottom of the page. EJECT (or Esc) takes you back to the library.', '執行結束會出現報告，頁面底部還有練習題。「退出」（或 Esc）回到模組庫。'] }
  ]
}

/** First-run tour: dims the page and points at one part of it at a time. Steps whose target is missing are skipped. */
export default function Tour({ t, mod, onDone }: { t: T; mod: ModuleDef; onDone: () => void }) {
  const steps = useMemo(() => buildSteps(mod).filter(s => document.querySelector(s.target)), [mod])
  const [i, setI] = useState(0)
  const [box, setBox] = useState<Box | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const step = steps[Math.min(i, steps.length - 1)]
  const last = i >= steps.length - 1
  const next = () => (last ? onDone() : setI(i + 1))

  // Bring the target into view, then keep the highlight glued to it while the page scrolls, resizes or animates.
  useLayoutEffect(() => {
    const el = step && document.querySelector<HTMLElement>(step.target)
    if (!el) { setBox(null); return }
    const r0 = el.getBoundingClientRect()
    if (r0.top < 70 || r0.bottom > window.innerHeight - 20) el.scrollIntoView({ block: r0.height > window.innerHeight * .6 ? 'start' : 'center', behavior: 'auto' })
    const measure = () => {
      const r = el.getBoundingClientRect()
      setBox(b => b && b.top === r.top && b.left === r.left && b.width === r.width && b.height === r.height ? b : { top: r.top, left: r.left, width: r.width, height: r.height })
    }
    measure()
    const poll = window.setInterval(measure, 150)
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => { window.clearInterval(poll); window.removeEventListener('scroll', measure, true); window.removeEventListener('resize', measure) }
  }, [step])
  useEffect(() => { nextRef.current?.focus({ preventScroll: true }) }, [i])

  // Capture keys before the visualizer's own shortcuts (Esc would otherwise eject).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onDone() }
      else if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); next() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); setI(k => Math.max(0, k - 1)) }
      else if (e.key === ' ') e.stopPropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  if (!step) return null
  const pad = 6, vw = window.innerWidth, vh = window.innerHeight
  const cardW = Math.min(360, vw - 24)
  const cardH = cardRef.current?.offsetHeight ?? 170
  let cardTop = vh / 2 - cardH / 2, cardLeft = (vw - cardW) / 2
  if (box) {
    const below = box.top + box.height + pad + 12, above = box.top - pad - 12 - cardH
    const right = box.left + box.width + pad + 12, left = box.left - pad - 12 - cardW
    const midTop = Math.max(8, Math.min(vh - cardH - 8, box.top + box.height / 2 - cardH / 2))
    cardLeft = Math.max(12, Math.min(vw - cardW - 12, box.left + box.width / 2 - cardW / 2))
    if (below + cardH < vh - 8) cardTop = below
    else if (above > 8) cardTop = above
    // Tall targets: sit beside them when there is room, otherwise hug the bottom edge.
    else if (right + cardW < vw - 12) { cardTop = midTop; cardLeft = right }
    else if (left > 12) { cardTop = midTop; cardLeft = left }
    else cardTop = Math.max(8, vh - cardH - 8)
  }
  // Portalled to <body>: the visualizer page is transformed, which would break position: fixed.
  return createPortal(<div className={`tour ${document.querySelector('.app-shell.light-theme') ? 'tour-light' : ''}`} role="dialog" aria-modal="true" aria-label={t('Quick tour', '導覽')}>
    <div className="tour-scrim" onClick={onDone} />
    {box && <div className="tour-ring" style={{ top: box.top - pad, left: box.left - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} />}
    <div className="tour-card" ref={cardRef} style={{ top: cardTop, left: cardLeft, width: cardW }}>
      <div className="tour-count"><span>{t(...step.title)}</span><span>{i + 1}/{steps.length}</span></div>
      <div className="tour-dots" aria-hidden="true">{steps.map((_, k) => <i key={k} className={k === i ? 'on' : k < i ? 'past' : ''} />)}</div>
      <p>{t(...step.body)}</p>
      <div className="tour-actions">
        <button className="tour-skip" onClick={onDone}>{t('SKIP TOUR', '略過導覽')}</button>
        <div>
          {i > 0 && <button onClick={() => setI(i - 1)}>{t('BACK', '上一步')}</button>}
          <button ref={nextRef} className="tour-next" onClick={next}>{last ? t('START', '開始') : t('NEXT', '下一步')} ▸</button>
        </div>
      </div>
    </div>
  </div>, document.body)
}
