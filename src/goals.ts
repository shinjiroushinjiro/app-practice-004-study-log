// 目標の形と、目標についての決まりごと。画面や保存のことは書かない。

export const MAX_GOAL_LENGTH = 50

export type Goal = {
  title: string // 大きい目標の文章
  startDate: string // 最初に目標を決めた日。これより前の日には、今日の目標を作らない
}

// 画面で入力するもの（startDate は保存するときに決まる）
export type GoalInput = Omit<Goal, 'startDate'>
