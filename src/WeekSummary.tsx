// 「1週間」の画面。合計 → 教科ごと → 曜日ごと → 切り替えボタン。
// 数字の計算は records.ts にある。ここは見せ方だけ。
import { useEffect, useState } from 'react'
import WeekFlowers from './WeekFlowers.tsx'
import type { DailyGoals } from './goals.ts'
import {
  SUBJECTS,
  dayBefore,
  recordsIn,
  subjectOf,
  toDateString,
  totalMinutes,
  weekDates,
} from './records.ts'
import type { StudyRecord, SubjectId } from './records.ts'

const WEEKDAYS = ['月', '火', '水', '木', '金', '土', '日']
const ALL_COLOR = '#555'

type Props = {
  records: StudyRecord[]
  goals: DailyGoals | null // 日ごとの目標。花を出すのに使う。読めなければ null
}

export default function WeekSummary({ records, goals }: Props) {
  // 曜日ごとのグラフで見る教科
  const [selected, setSelected] = useState<SubjectId | 'all'>('all')
  const [today, setToday] = useState(() => toDateString(new Date()))

  // 画面を開いたまま日や週が変わることがあるので、次のときに「今日」を取り直す:
  // 画面に戻ったとき、別のタブで記録が変わったとき、1 分ごと
  useEffect(() => {
    const refresh = () => setToday(toDateString(new Date()))
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', refresh)
    document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, 60_000)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', refresh)
      document.removeEventListener('visibilitychange', refresh)
      window.clearInterval(timer)
    }
  }, [])

  const dates = weekDates(today)
  const thisWeek = recordsIn(records, dates)
  // 月曜の 1 日前（前の週の日曜）がある週が、前の週
  const lastWeek = recordsIn(records, weekDates(dayBefore(dates[0])))

  const subjects = SUBJECTS.map((s) => ({
    ...s,
    minutes: totalMinutes(thisWeek.filter((r) => r.subject === s.id)),
  }))
  // 一番長い教科の棒を、横いっぱいにする（0 で割らないように、最低 1）
  const longestSubject = Math.max(1, ...subjects.map((s) => s.minutes))

  const shown = selected === 'all' ? thisWeek : thisWeek.filter((r) => r.subject === selected)
  const days = dates.map((date) => totalMinutes(shown.filter((r) => r.date === date)))
  // 教科を切り替えても比べられるように、棒の高さの基準は「全部」の一番長い日にする
  const longestDay = Math.max(
    1,
    ...dates.map((date) => totalMinutes(thisWeek.filter((r) => r.date === date))),
  )
  const shownName = selected === 'all' ? '全部' : subjectOf(selected).label
  const shownColor = selected === 'all' ? ALL_COLOR : subjectOf(selected).color

  return (
    <section>
      <h2 className="screen-title">1週間の記録</h2>
      <div className="week-box">
        <p className="week-total">
          今週 <strong>{totalMinutes(thisWeek)}分</strong>
          <span>前の週 {totalMinutes(lastWeek)}分</span>
        </p>

        <ul className="subject-bars" aria-label="教科ごとの時間">
          {subjects.map((s) => (
            <li key={s.id}>
              <span>{s.label}</span>
              <span aria-hidden="true">
                <span
                  className="bar"
                  style={{ width: `${(s.minutes / longestSubject) * 100}%`, background: s.color }}
                />
              </span>
              <span className="amount">{s.minutes}分</span>
            </li>
          ))}
        </ul>
      </div>

      <h3>曜日ごと（{shownName}）</h3>
      <ol className="day-bars">
        {days.map((minutes, i) => (
          <li key={dates[i]} aria-label={`${WEEKDAYS[i]}曜日 ${minutes}分`}>
            <div className="column">
              {minutes > 0 && <span>{minutes}</span>}
              <span
                className="bar"
                style={{ height: `${(minutes / longestDay) * 120}px`, background: shownColor }}
              />
            </div>
            {WEEKDAYS[i]}
          </li>
        ))}
      </ol>

      <div className="choices three">
        <button
          type="button"
          className="choice"
          aria-pressed={selected === 'all'}
          onClick={() => setSelected('all')}
        >
          全部
        </button>
        {SUBJECTS.map((s) => (
          <button
            key={s.id}
            type="button"
            className="choice subject"
            style={{ borderBottomColor: s.color }}
            aria-pressed={selected === s.id}
            onClick={() => setSelected(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* 読めないときは、花が咲いていないように見せない */}
      {goals && (
        <WeekFlowers dates={dates} weekdays={WEEKDAYS} records={records} goals={goals} />
      )}
    </section>
  )
}
