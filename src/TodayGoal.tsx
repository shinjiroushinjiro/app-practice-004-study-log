// 「今日」の画面の、今日の目標。右上に達成した数、下に次の目標を 1 つと「スキップ」を出す。
import { MAX_SKIPS, goalOrder, judgeGoals } from './goals.ts'
import type { DailyGoal } from './goals.ts'
import type { StudyRecord } from './records.ts'
import { useSubjects } from './useSubjects.ts'

type Props = {
  goal: DailyGoal
  records: StudyRecord[] // 今日の記録だけ
  onSkip: (index: number) => void
}

export default function TodayGoal({ goal, records, onSkip }: Props) {
  const { mathName } = useSubjects()
  const goals = judgeGoals(goal, records, mathName)
  const skipped = goal.skipped ?? []
  // まだできていない目標の番号を、出す順に
  const undone = goalOrder(skipped).filter((i) => !goals[i].done)
  const next = undone.at(0)
  const skipsLeft = Math.max(MAX_SKIPS - skipped.length, 0)
  // 残りが 1 つだと、飛ばしても同じ目標が出るので、回数を使わせない
  const onlyOne = undone.length === 1

  return (
    <section className="today-goal" aria-label="今日の目標">
      <div className="today-goal-head">
        <h2>今日の目標</h2>
        <span>
          {goals.length - undone.length}/{goals.length}
        </span>
      </div>
      {next === undefined ? (
        <p>今日の目標は、3つともできた！</p>
      ) : (
        <>
          <div className="today-goal-body">
            <p>{goals[next].text}</p>
            <button
              type="button"
              disabled={skipsLeft === 0 || onlyOne}
              // 二度押しの 2 回目は数えない（detail は続けて押した回数）
              onClick={(e) => {
                if (e.detail <= 1) onSkip(next)
              }}
            >
              スキップ（残り{skipsLeft}回）
            </button>
          </div>
          {onlyOne && skipsLeft > 0 && (
            <p className="skip-note">残りの目標が1つなので、飛ばせないよ。</p>
          )}
        </>
      )}
    </section>
  )
}
