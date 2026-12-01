// その週に咲いた花を、曜日ごとの列にそろえて並べる。
import Flower from './Flower.tsx'
import { flowersOf } from './flowers.ts'
import type { DailyGoals } from './goals.ts'
import { dayLabel, recordsIn } from './records.ts'
import type { StudyRecord } from './records.ts'

type Props = {
  dates: string[] // 月曜から日曜
  weekdays: string[]
  records: StudyRecord[]
  goals: DailyGoals
}

export default function WeekFlowers({ dates, weekdays, records, goals }: Props) {
  return (
    <>
      <h3>この週に咲いた花</h3>
      <ol className="week-flowers">
        {dates.map((date, i) => (
          <li key={date} aria-label={`${weekdays[i]}曜日の花`}>
            <span>{weekdays[i]}</span>
            <small className="date">{dayLabel(date, i === 0)}</small>
            {flowersOf(goals[date], recordsIn(records, [date])).map((kind, n) => (
              <Flower key={n} kind={kind} size={36} />
            ))}
          </li>
        ))}
      </ol>
    </>
  )
}
