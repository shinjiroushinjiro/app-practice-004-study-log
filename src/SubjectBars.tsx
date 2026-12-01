// 教科ごとの時間の横の棒。「1週間」と「まとめの紙」で使う。
// 色が分からなくても読めるように、教科名と分の数字を添える。
import { totalMinutes } from './records.ts'
import type { StudyRecord } from './records.ts'
import { useSubjects } from './useSubjects.ts'

export default function SubjectBars({ records }: { records: StudyRecord[] }) {
  const { shown } = useSubjects()
  // 非表示の項目も、記録があれば出す
  const subjects = shown(records.map((r) => r.subject)).map((s) => ({
    ...s,
    minutes: totalMinutes(records.filter((r) => r.subject === s.id)),
  }))
  // 一番長い教科の棒を、横いっぱいにする（0 で割らないように、最低 1）
  const longest = Math.max(1, ...subjects.map((s) => s.minutes))

  return (
    <ul className="subject-bars" aria-label="教科ごとの時間">
      {subjects.map((s) => (
        <li key={s.id}>
          <span>{s.label}</span>
          {/* 合計と同じように、名前のすぐ横に数字を置く */}
          <span className="amount">{s.minutes}分</span>
          <span aria-hidden="true">
            <span
              className="bar"
              style={{ width: `${(s.minutes / longest) * 100}%`, background: s.color }}
            />
          </span>
        </li>
      ))}
    </ul>
  )
}
