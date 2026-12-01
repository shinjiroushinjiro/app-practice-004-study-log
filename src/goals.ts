// 目標の形と、目標についての決まりごと。画面や保存のことは書かない。
import { MAIN_SUBJECTS, subjectName, totalMinutes } from './records.ts'
import type { MathName, StudyRecord, SubjectId } from './records.ts'

export const MAX_GOAL_LENGTH = 50

// 今日の目標に使える時間（分）
export const GOAL_MINUTES = [5, 10, 15, 30]

// 今日の目標の設定。チェックの付いた教科と時間から、目標を組み合わせる
export type GoalSettings = {
  subjects: SubjectId[]
  minutes: number[]
}

// 一度も決めていないときの内容
export const DEFAULT_GOAL_SETTINGS: GoalSettings = {
  subjects: MAIN_SUBJECTS,
  minutes: [5, 10],
}

export type Goal = {
  title: string // 大きい目標の文章
  startDate: string // 最初に目標を決めた日。これより前の日には、今日の目標を作らない
}

// 画面で入力するもの（startDate は保存するときに決まる）
export type GoalInput = Omit<Goal, 'startDate'>

// 一言メモのお題
export const MEMO_TOPICS = {
  review: '今日の復習を一言メモしよう',
  preview: '明日の予習を一言メモしよう',
} as const

export type MemoTopic = keyof typeof MEMO_TOPICS

// ある日の目標 3 つ分。一度決めたら、設定を変えても変わらない
export type DailyGoal = {
  totalMinutes: number // 1 番: 合計でこの分
  subject: SubjectId // 2 番: この教科を
  subjectMinutes: number // 2 番: この分
  memoTopic: MemoTopic // 3 番: 一言メモのお題
  skipped?: number[] // 飛ばした目標の番号（0〜2）を、飛ばした順に
}

// スキップできるのは、1 日にこの回数まで
export const MAX_SKIPS = 2

// 日付（例: 2026-01-31）ごとの目標
export type DailyGoals = Record<string, DailyGoal>

// 今日の目標の教科は、表示している項目から選ぶ。
// チェックした教科が全部非表示なら、表示している項目の全部から選ぶ。
export function settingsFor(settings: GoalSettings, visible: SubjectId[]): GoalSettings {
  const subjects = settings.subjects.filter((id) => visible.includes(id))
  return { ...settings, subjects: subjects.length > 0 ? subjects : visible }
}

// 並びから 1 つ選ぶ。random は 0 以上 1 未満の数を返す（テストでは決まった数にする）
function pick<T>(list: readonly T[], random: () => number): T {
  return list[Math.floor(random() * list.length)]
}

export function createDailyGoal(settings: GoalSettings, random = Math.random): DailyGoal {
  return {
    totalMinutes: pick(settings.minutes, random),
    subject: pick(settings.subjects, random),
    subjectMinutes: pick(settings.minutes, random),
    memoTopic: pick(Object.keys(MEMO_TOPICS) as MemoTopic[], random),
  }
}

// 目標の文と、達成したかを 3 つ分。records には、その日の記録だけを渡す
export function judgeGoals(goal: DailyGoal, records: StudyRecord[], mathName: MathName = '算数') {
  const ofSubject = records.filter((r) => r.subject === goal.subject)
  return [
    {
      text: `今日、合計で${goal.totalMinutes}分勉強する`,
      done: totalMinutes(records) >= goal.totalMinutes,
    },
    {
      text: `${subjectName(goal.subject, mathName)}を${goal.subjectMinutes}分勉強する`,
      done: totalMinutes(ofSubject) >= goal.subjectMinutes,
    },
    {
      text: MEMO_TOPICS[goal.memoTopic],
      done: records.some((r) => r.memo !== undefined && r.memo !== ''),
    },
  ]
}

// 目標を出す順番。番号の順で、飛ばしたものは後ろに回す
export function goalOrder(skipped: number[]): number[] {
  return skipped.reduce((order, i) => [...order.filter((n) => n !== i), i], [0, 1, 2])
}

// 記録を足して、新しくできた目標の文。before と after は、その日の記録
export function newlyDone(
  goal: DailyGoal,
  before: StudyRecord[],
  after: StudyRecord[],
  mathName: MathName = '算数',
) {
  const old = judgeGoals(goal, before)
  return judgeGoals(goal, after, mathName)
    .filter((g, i) => g.done && !old[i].done)
    .map((g) => g.text)
}
