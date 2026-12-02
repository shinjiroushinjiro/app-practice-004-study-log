// 「1週間」の画面。合計 → 教科ごと → 曜日ごと → 切り替えボタン。
// 数字の計算は records.ts にある。ここは見せ方だけ。
import { useEffect, useState } from 'react'
import SubjectBars from './SubjectBars.tsx'
import WeekFlowers from './WeekFlowers.tsx'
import type { DailyGoals } from './goals.ts'
import {
  dayBefore,
  dayLabel,
  recordsIn,
  subjectOf,
  toDateString,
  totalMinutes,
  weekDates,
} from './records.ts'
import type { StudyRecord, SubjectId } from './records.ts'
import { subjectButtonStyle } from './subjectStyle.ts'
import { useSubjects } from './useSubjects.ts'

const WEEKDAYS = ['月', '火', '水', '木', '金', '土', '日']
const ALL_COLOR = '#1f5f86'

type Props = {
  records: StudyRecord[]
  goals: DailyGoals | null // 日ごとの目標。花を出すのに使う。読めなければ null
}

export default function WeekSummary({ records, goals }: Props) {
  const { nameOf, shown: shownSubjects } = useSubjects()
  // 曜日ごとのグラフで見る教科
  const [picked, setSelected] = useState<SubjectId | 'all'>('all')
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

  // 選んでいた教科のボタンが無くなったら、「全部」に戻す
  const choices = shownSubjects(thisWeek.map((r) => r.subject))
  const selected = choices.some((s) => s.id === picked) ? picked : 'all'

  const shown = selected === 'all' ? thisWeek : thisWeek.filter((r) => r.subject === selected)
  const days = dates.map((date) => totalMinutes(shown.filter((r) => r.date === date)))
  // 教科を切り替えても比べられるように、棒の高さの基準は「全部」の一番長い日にする
  const longestDay = Math.max(
    1,
    ...dates.map((date) => totalMinutes(thisWeek.filter((r) => r.date === date))),
  )
  const shownName = selected === 'all' ? '全部' : nameOf(selected)
  const shownColor = selected === 'all' ? ALL_COLOR : subjectOf(selected).color

  return (
    <section className="week">
      <p className="week-total">
        今週 <strong>{totalMinutes(thisWeek)}分</strong>
        <span>前の週 {totalMinutes(lastWeek)}分</span>
      </p>
      <SubjectBars records={thisWeek} />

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
            <small className="date">{dayLabel(dates[i], i === 0)}</small>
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
        {choices.map((s) => (
          <button
            key={s.id}
            type="button"
            className="choice subject"
            style={subjectButtonStyle(s)}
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
