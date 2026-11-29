import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

type T = (en: string, zh: string) => string
type Box = { top: number; left: number; width: number; height: number }

const STEPS: { target: string; en: string; zh: string }[] = [
  { target: '.transport .play', en: 'Press ▶ to run the algorithm. ◀◀ and ▶▶ (or the arrow keys) move one step at a time.', zh: '按 ▶ 執行演算法。◀◀ 與 ▶▶（或方向鍵）可一次走一步。' },
  { target: '.code-panel', en: 'The highlighted line is the code running right now. The caption under the picture says the same thing in plain words.', zh: '亮起的那一行就是正在執行的程式碼。圖下方的說明會用白話描述同一件事。' },
  { target: '.timeline', en: 'Drag the timeline to jump to any moment. Switch to DETAILED (top right) for variables, the full log and counters.', zh: '拖曳時間軸可跳到任何時刻。切換到右上角的「詳細」可看到變數、完整紀錄與計數。' }
]

/** A three-step first-run tour: dims the page and points at one control at a time. */
export default function Tour({ t, onDone }: { t: T; onDone: () => void }) {
  const [i, setI] = useState(0)
  const [box, setBox] = useState<Box | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const step = STEPS[i]
  const last = i === STEPS.length - 1
  const next = () => (last ? onDone() : setI(i + 1))

  // Bring the target into view, then keep the highlight glued to it while the page scrolls or resizes.
  useLayoutEffect(() => {
    const el = document.querySelector<HTMLElement>(step.target)
    if (!el) { setBox(null); return }
    el.scrollIntoView({ block: 'center', behavior: 'auto' })
    const measure = () => {
      const r = el.getBoundingClientRect()
      setBox(b => b && b.top === r.top && b.left === r.left && b.width === r.width && b.height === r.height ? b : { top: r.top, left: r.left, width: r.width, height: r.height })
    }
    measure()
    // The page may still be animating in (or reflowing), so keep following the target for as long as the tour is open.
    const poll = window.setInterval(measure, 150)
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => { window.clearInterval(poll); window.removeEventListener('scroll', measure, true); window.removeEventListener('resize', measure) }
  }, [step.target])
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

  const pad = 6, vw = window.innerWidth, vh = window.innerHeight
  const cardW = Math.min(340, vw - 24)
  const cardH = cardRef.current?.offsetHeight ?? 150
  let cardTop = vh / 2 - cardH / 2, cardLeft = (vw - cardW) / 2
  if (box) {
    const below = box.top + box.height + pad + 12
    cardTop = below + cardH < vh - 8 ? below : Math.max(8, box.top - pad - 12 - cardH)
    cardLeft = Math.max(12, Math.min(vw - cardW - 12, box.left + box.width / 2 - cardW / 2))
  }
  // Portalled to <body>: the visualizer page is transformed, which would break position: fixed.
  return createPortal(<div className={`tour ${document.querySelector('.app-shell.light-theme') ? 'tour-light' : ''}`} role="dialog" aria-modal="true" aria-label={t('Quick tour', '導覽')}>
    <div className="tour-scrim" onClick={onDone} />
    {box && <div className="tour-ring" style={{ top: box.top - pad, left: box.left - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} />}
    <div className="tour-card" ref={cardRef} style={{ top: cardTop, left: cardLeft, width: cardW }}>
      <div className="tour-count">{t('QUICK TOUR', '導覽')} · {i + 1}/{STEPS.length}</div>
      <p>{t(step.en, step.zh)}</p>
      <div className="tour-actions">
        <button className="tour-skip" onClick={onDone}>{t('SKIP', '略過')}</button>
        <div>
          {i > 0 && <button onClick={() => setI(i - 1)}>{t('BACK', '上一步')}</button>}
          <button ref={nextRef} className="tour-next" onClick={next}>{last ? t('GOT IT', '知道了') : t('NEXT', '下一步')} ▸</button>
        </div>
      </div>
    </div>
  </div>, document.body)
}
