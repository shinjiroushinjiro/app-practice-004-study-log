// 「今日」の画面の、今日の目標。右上に達成した数、下に次の目標を 1 つ出す。
import { judgeGoals } from './goals.ts'
import type { DailyGoal } from './goals.ts'
import type { StudyRecord } from './records.ts'

type Props = {
  goal: DailyGoal
  records: StudyRecord[] // 今日の記録だけ
}

export default function TodayGoal({ goal, records }: Props) {
  const goals = judgeGoals(goal, records)
  const doneCount = goals.filter((g) => g.done).length
  const next = goals.find((g) => !g.done) // まだできていない、最初の目標

  return (
    <section className="today-goal" aria-label="今日の目標">
      <div className="today-goal-head">
        <h2>今日の目標</h2>
        <span>
          {doneCount}/{goals.length}
        </span>
      </div>
      <p>{next ? next.text : '今日の目標は、3つともできた！'}</p>
    </section>
  )
}
