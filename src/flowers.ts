// 花のスタンプの決まり。花は保存せず、記録と日ごとの目標から毎回計算する。
import { judgeGoals } from './goals.ts'
import type { DailyGoal } from './goals.ts'
import { subjectName } from './records.ts'
import type { MathName, StudyRecord, SubjectId } from './records.ts'

// 教科の花 5 種類、一言メモの花、3 つそろったときの特別な花
export type FlowerKind = SubjectId | 'memo' | 'special'

export function flowerName(kind: FlowerKind, mathName: MathName = '算数'): string {
  if (kind === 'memo') return '一言メモの花'
  if (kind === 'special') return '特別な花'
  return `${subjectName(kind, mathName)}の花`
}

// その日に咲いた花を、咲いた順に。records には、その日の記録だけを渡す。
// 記録を入力した順にたどり、目標を達成させた記録の教科の花にする。
export function flowersOf(goal: DailyGoal | undefined, records: StudyRecord[]): FlowerKind[] {
  if (!goal) return []
  const sorted = [...records].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const flowers: FlowerKind[] = []
  let done = judgeGoals(goal, []).map((g) => g.done)

  sorted.forEach((record, count) => {
    const now = judgeGoals(goal, sorted.slice(0, count + 1)).map((g) => g.done)
    now.forEach((isDone, index) => {
      // 3 番（一言メモ）は専用の花
      if (isDone && !done[index]) flowers.push(index === 2 ? 'memo' : record.subject)
    })
    done = now
  })

  if (done.every(Boolean)) flowers.push('special')
  return flowers
}
