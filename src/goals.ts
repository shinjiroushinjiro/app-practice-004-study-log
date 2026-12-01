// 目標の形と、目標についての決まりごと。画面や保存のことは書かない。
import { SUBJECTS } from './records.ts'
import type { SubjectId } from './records.ts'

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
  subjects: SUBJECTS.map((s) => s.id),
  minutes: [5, 10],
}

export type Goal = {
  title: string // 大きい目標の文章
  startDate: string // 最初に目標を決めた日。これより前の日には、今日の目標を作らない
}

// 画面で入力するもの（startDate は保存するときに決まる）
export type GoalInput = Omit<Goal, 'startDate'>
