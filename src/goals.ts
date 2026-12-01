// 目標の形と、目標についての決まりごと。画面や保存のことは書かない。
import type { SubjectId } from './records.ts'

export const MAX_GOAL_LENGTH = 50
export const MIN_GOAL_MINUTES = 5
export const MAX_GOAL_MINUTES = 60
export const GOAL_STEP = 5

export type Goal = {
  title: string // 大きい目標の文章
  minutes: number // 今日の目標 1 番の分
  subjects: SubjectId[] // 今日の目標 2 番に出す教科
  startDate: string // 最初に目標を決めた日。これより前の日には、今日の目標を作らない
}

// 画面で入力するもの（startDate は保存するときに決まる）
export type GoalInput = Omit<Goal, 'startDate'>
