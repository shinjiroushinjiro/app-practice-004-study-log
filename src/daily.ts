// 日ごとの目標を用意する（無い日の分を作って保存する）。
import { createDailyGoal } from './goals.ts'
import type { DailyGoals, Goal, GoalSettings } from './goals.ts'
import { SAVE_ERROR } from './loaders.ts'
import type { RecordsData } from './loaders.ts'
import { ensureDailyGoals, loadDailyGoals } from './storage.ts'

const DAILY_LOAD_ERROR = '今日の目標を読みこめませんでした。おうちの人か先生に知らせてね。'

export type DailyData = { goals: DailyGoals | null; error: string }

// 今日と、記録がある日の目標を読む。まだ無い日の分は、ここで作って保存する
// （保存した日は変えないので、何回呼んでも同じ結果になる）。
// 大きい目標を決めた日より前は作らない。どれかが読めないときも作らない。
export function prepareDaily(
  today: string,
  data: RecordsData,
  goal: Goal | null,
  settings: GoalSettings | null,
): DailyData {
  let goals: DailyGoals
  try {
    goals = loadDailyGoals()
  } catch {
    return { goals: null, error: DAILY_LOAD_ERROR }
  }
  if (!goal || !settings || data.broken) return { goals, error: '' }
  const dates = [today, ...data.records.map((r) => r.date)].filter((d) => d >= goal.startDate)
  try {
    return { goals: ensureDailyGoals(dates, () => createDailyGoal(settings)), error: '' }
  } catch {
    return { goals, error: SAVE_ERROR }
  }
}
