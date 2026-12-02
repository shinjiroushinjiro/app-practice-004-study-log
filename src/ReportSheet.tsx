// 「まとめの紙」の画面。塾長・保護者に渡す、1 週間分の 1 枚。印刷して使う。
import { useState } from 'react'
import SubjectBars from './SubjectBars.tsx'
import WeekFlowers from './WeekFlowers.tsx'
import type { DailyGoals } from './goals.ts'
import {
  dayBefore,
  formatDate,
  isLater,
  recordsIn,
  totalMinutes,
  weekDates,
} from './records.ts'
import type { StudyRecord } from './records.ts'
import { useSubjects } from './useSubjects.ts'

const WEEKDAYS = ['月', '火', '水', '木', '金', '土', '日']
// 紙 1 枚に収まるように、一言メモはこの件数まで（新しいほうを残す）
export const MAX_REPORT_MEMOS = 10
// 一言メモがこの件数以上の週は、手書きのメモ欄を小さくする
const MANY_MEMOS = 6

type Props = {
  title: string | null // 大きい目標。まだ無ければ null
  titleBroken: boolean // 大きい目標が読めないか
  records: StudyRecord[]
  goals: DailyGoals | null // 花を出すのに使う。読めなければ null
  today: string
  onOpenParents: () => void
}

export default function ReportSheet({ title, titleBroken, records, goals, today, onOpenParents }: Props) {
  const { nameOf } = useSubjects()
  // 週が明けてから印刷できるように、前の週も選べる
  const [lastWeek, setLastWeek] = useState(false)
  const thisDates = weekDates(today)
  const dates = lastWeek ? weekDates(dayBefore(thisDates[0])) : thisDates
  const weekName = lastWeek ? '前の週' : '今週'
  const week = recordsIn(records, dates)
  const later = week.filter(isLater)
  // 勉強した日の順（同じ日は入力した順）
  const memos = week
    .filter((r) => r.memo)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
  const shown = memos.slice(-MAX_REPORT_MEMOS)

  return (
    <>
      {/* 白い枠は、紙に印刷する範囲。印刷しないボタンは、枠の外に置く */}
      <div className="choices two no-print">
        {[false, true].map((last) => (
          <button
            key={String(last)}
            type="button"
            className="choice"
            aria-pressed={lastWeek === last}
            onClick={() => setLastWeek(last)}
          >
            {last ? '前の週' : '今週'}
          </button>
        ))}
      </div>
      <section className="report">
        <p className="report-head">
          <span>
            {formatDate(dates[0])}〜{formatDate(dates[6])}
          </span>
          {/* 名前はアプリに保存せず、印刷した紙に手で書く */}
          <span>名前（　　　　　　　）</span>
        </p>

        <h3>大きい目標</h3>
        {/* 「読めない」と「まだ無い」は、紙でも区別する */}
        <p className="report-goal">
          {titleBroken ? '（読みこめませんでした）' : (title ?? '（まだ決めていません）')}
        </p>

        <h3>{weekName}の勉強</h3>
        <p className="week-total">
          合計 <strong>{totalMinutes(week)}分</strong>
          {later.length > 0 && (
            <span>
              うち、あとで記録 {later.length}件・{totalMinutes(later)}分
            </span>
          )}
        </p>
        <SubjectBars records={week} />

        <h3>一言メモ</h3>
        {memos.length === 0 ? (
          <p>{weekName}の一言メモは、ありません。</p>
        ) : (
          <ul className="report-memos" aria-label="一言メモ">
            {shown.map((r) => (
              <li key={r.id}>
                {formatDate(r.date)} {nameOf(r.subject)}: {r.memo}
                {isLater(r) && <span className="report-later">（あとで記録）</span>}
              </li>
            ))}
          </ul>
        )}
        {memos.length > shown.length && <p>ほかに {memos.length - shown.length}件あります。</p>}

        {goals ? (
          <WeekFlowers dates={dates} weekdays={WEEKDAYS} records={records} goals={goals} />
        ) : (
          <p>この週の花は、読みこめませんでした。</p>
        )}

        <div className="report-confirm">
          <h3>確認欄</h3>
          <div className="report-check">
            <span>先生</span>
            <span>おうちの人</span>
          </div>
        </div>

        {/* 紙に手で書き込む欄（入力欄ではない。何も保存しない）。一言メモが多い週は、小さくして 1 枚に収める */}
        <div className="report-note">
          <h3>先生・おうちの人のメモ（手書き）</h3>
          <div
            className={shown.length >= MANY_MEMOS ? 'report-lines small' : 'report-lines'}
            aria-hidden="true"
          />
        </div>
      </section>

      {/* 中身を読んで確かめてから押せるように、紙の下に置く */}
      <button type="button" className="primary no-print" onClick={() => window.print()}>
        印刷する
      </button>

      {/* 子どもが誤って変えないように、一番下に小さく置く */}
      <button type="button" className="parent-link no-print" onClick={onOpenParents}>
        保護者の方へ
      </button>
    </>
  )
}
