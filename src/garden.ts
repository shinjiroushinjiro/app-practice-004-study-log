// 花畑と木の決まり。どれも保存せず、記録と日ごとの目標から毎回計算する。
import { flowersOf } from './flowers.ts'
import type { FlowerKind } from './flowers.ts'
import type { DailyGoals } from './goals.ts'
import { recordsIn, weekDates } from './records.ts'
import type { StudyRecord } from './records.ts'

// 今までに咲いた花を、古い日から順に
export function allFlowers(goals: DailyGoals, records: StudyRecord[]): FlowerKind[] {
  return Object.keys(goals)
    .sort()
    .flatMap((date) => flowersOf(goals[date], recordsIn(records, [date])))
}

// 勉強を記録した日（重なりを除く）
export function recordedDates(records: StudyRecord[]): string[] {
  return [...new Set(records.map((r) => r.date))]
}

export const MAX_TREE_STAGE = 3
const DAYS_TO_GROW = 3

// 木の大きさ（0〜3）。3 日以上記録した週があるたびに 1 段階大きくなる。
// 週が終わってから数えるので、今週の分はまだ入れない。
export function treeStage(records: StudyRecord[], today: string): number {
  const thisMonday = weekDates(today)[0]
  const daysInWeek = new Map<string, number>()
  for (const date of recordedDates(records)) {
    const monday = weekDates(date)[0]
    daysInWeek.set(monday, (daysInWeek.get(monday) ?? 0) + 1)
  }
  const grown = [...daysInWeek].filter(
    ([monday, days]) => monday < thisMonday && days >= DAYS_TO_GROW,
  ).length
  return Math.min(grown, MAX_TREE_STAGE)
}

// 花の数で決まる景色（花の数の区切りは、画面で見て決めた。要件の景色の表）
export function scenery(count: number) {
  return {
    grass: count === 0 ? 'none' : count < 10 ? 'patch' : 'all',
    sky: count < 10 ? 'none' : count < 20 ? 'overcast' : 'blue',
    clouds: count < 10 ? 0 : count < 30 ? 6 : count < 70 ? 3 : 1,
    sun: count >= 50,
    backTrees: count < 10 ? 0 : count < 20 ? 4 : 9,
    secondRow: count >= 50,
    frontTrees: count >= 100,
  } as const
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

// 花を置く場所と大きさ。中心から外へ、渦のように広げる。
// count が増えると、花畑は少しずつ広がり、花は少しずつ小さくなる。
export function flowerSpots(count: number) {
  const spread = Math.min(160, 30 + 14 * Math.sqrt(count))
  const size = Math.max(14, 48 - 2.5 * Math.sqrt(count))
  return Array.from({ length: count }, (_, i) => {
    const distance = spread * Math.sqrt(i / count)
    const angle = i * GOLDEN_ANGLE
    return {
      index: i,
      x: 180 + distance * Math.cos(angle),
      // 斜め上から見るので、縦は縮める
      y: 300 + distance * 0.7 * Math.sin(angle),
      size,
    }
  })
}
