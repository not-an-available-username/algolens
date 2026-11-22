import { practice, problemUrl } from '../algorithms/practice'
import type { Rating } from '../algorithms/practice'
import type { ModuleId } from '../algorithms/registry'

const RATINGS: Record<Rating, { en: string; zh: string; tone: string }> = {
  easy: { en: 'EASY', zh: '簡單', tone: 'diff-beginner' },
  medium: { en: 'MEDIUM', zh: '中等', tone: 'diff-intermediate' },
  hard: { en: 'HARD', zh: '困難', tone: 'diff-advanced' }
}

export default function Practice({ id, t }: { id: ModuleId; t: (en: string, zh: string) => string }) {
  return <section className="panel practice-panel" id="practice" data-id="EXERCISES">
    <div className="panel-heading"><span>{t('PRACTICE PROBLEMS', '練習題')}</span><span className="panel-tag">LEETCODE</span></div>
    <ul className="practice-list">
      {practice[id].map(p => <li key={p.num}>
        <a className="practice-link" href={problemUrl(p)} target="_blank" rel="noopener noreferrer">
          <span className="practice-num">{p.num}</span>
          <span className="practice-name">{p.title}<small>{t(p.en, p.zh)}</small></span>
          <span className={`diff-badge ${RATINGS[p.rating].tone}`}>{t(RATINGS[p.rating].en, RATINGS[p.rating].zh)}</span>
          <span className="practice-out" aria-hidden="true">↗</span>
        </a>
      </li>)}
    </ul>
  </section>
}
