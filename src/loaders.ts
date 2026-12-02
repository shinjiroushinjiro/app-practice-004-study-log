// 保存先を読んで、「画面で使う形」にする。読めないときは、知らせの文を一緒に返す。
// 読めないものがあっても、ほかの画面は使えるように、1 つずつ分けて読む。
import { DEFAULT_DISPLAY } from './display.ts'
import type { DisplaySettings } from './display.ts'
import type { Goal, GoalSettings } from './goals.ts'
import type { StudyRecord } from './records.ts'
import {
  loadDisplay,
  loadGoal,
  loadGoalSettings,
  loadRecords,
  loadTimer,
} from './storage.ts'
import type { TimerState } from './timer.ts'

export const SAVE_ERROR = '保存できませんでした。画面を開き直して、もう一度ためしてね。'
const LOAD_ERROR = '記録を読みこめませんでした。おうちの人か先生に知らせてね。'
const GOAL_LOAD_ERROR = '目標を読みこめませんでした。おうちの人か先生に知らせてね。'
const SETTINGS_LOAD_ERROR =
  '今日の目標の設定を読みこめませんでした。おうちの人か先生に知らせてね。'
const DISPLAY_LOAD_ERROR = '表示の設定を読みこめませんでした。おうちの人か先生に知らせてね。'
const TIMER_LOAD_ERROR = 'はかっている時間を読みこめませんでした。おうちの人か先生に知らせてね。'

// 「保存できませんでした」だけを消す。読み込みの知らせ（読めなかった）は残す。
export function clearSaveError<T extends { error: string }>(current: T): T {
  return current.error === SAVE_ERROR ? { ...current, error: '' } : current
}

// broken は「読めなかった」。error は画面の上に出す知らせ（空なら出さない）
export type RecordsData = { records: StudyRecord[]; broken: boolean; error: string }
export type GoalData = { goal: Goal | null; broken: boolean; error: string }
export type TimerData = { timer: TimerState | null; broken: boolean; error: string }
export type DisplayData = { display: DisplaySettings; broken: boolean; error: string }
export type SettingsData = { settings: GoalSettings | null; error: string }

export function readRecords(): RecordsData {
  try {
    return { records: loadRecords(), broken: false, error: '' }
  } catch {
    return { records: [], broken: true, error: LOAD_ERROR }
  }
}

export function readGoal(): GoalData {
  try {
    return { goal: loadGoal(), broken: false, error: '' }
  } catch {
    return { goal: null, broken: true, error: GOAL_LOAD_ERROR }
  }
}

export function readTimer(): TimerData {
  try {
    return { timer: loadTimer(), broken: false, error: '' }
  } catch {
    return { timer: null, broken: true, error: TIMER_LOAD_ERROR }
  }
}

// 読めないときは、最初の内容で表示する（保存はしない）
export function readDisplay(): DisplayData {
  try {
    return { display: loadDisplay(), broken: false, error: '' }
  } catch {
    return { display: DEFAULT_DISPLAY, broken: true, error: DISPLAY_LOAD_ERROR }
  }
}

// 読めないときは settings を null にして、設定の画面を出さない
export function readSettings(): SettingsData {
  try {
    return { settings: loadGoalSettings(), error: '' }
  } catch {
    return { settings: null, error: SETTINGS_LOAD_ERROR }
  }
}
