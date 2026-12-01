// ブラウザの保存場所（localStorage）への読み書き。ここ以外では localStorage を触らない。
import { DEFAULT_GOAL_SETTINGS, GOAL_MINUTES } from './goals.ts'
import type { Goal, GoalInput, GoalSettings } from './goals.ts'
import { SUBJECTS, toDateString } from './records.ts'
import type { StudyRecord } from './records.ts'

export const STORAGE_KEY = 'study-log.records'
export const GOAL_KEY = 'study-log.goal'
export const SETTINGS_KEY = 'study-log.goal-settings'

function isRecord(value: unknown): value is StudyRecord {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Partial<StudyRecord>
  return (
    typeof r.id === 'string' &&
    SUBJECTS.some((s) => s.id === r.subject) &&
    typeof r.minutes === 'number' &&
    typeof r.date === 'string' &&
    typeof r.createdAt === 'string' &&
    (r.memo === undefined || typeof r.memo === 'string')
  )
}

// 保存されている記録を読む。中身が壊れていたら、空にせずエラーにする
// （空として扱うと、次の保存で古い記録を上書きして消してしまう）。
export function loadRecords(): StudyRecord[] {
  const text = localStorage.getItem(STORAGE_KEY)
  if (text === null) return []
  const data: unknown = JSON.parse(text)
  if (!Array.isArray(data) || !data.every(isRecord)) {
    throw new Error('保存されている記録の形がちがいます')
  }
  return data
}

function saveRecords(records: StudyRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
}

// 足すときも消すときも、直前に読み直す。
// 別のタブで増えた記録を、古い一覧で上書きしないため。
export function addRecord(record: StudyRecord): StudyRecord[] {
  const records = [...loadRecords(), record]
  saveRecords(records)
  return records
}

export function deleteRecord(id: string): StudyRecord[] {
  const records = loadRecords().filter((r) => r.id !== id)
  saveRecords(records)
  return records
}

function isGoal(value: unknown): value is Goal {
  if (typeof value !== 'object' || value === null) return false
  const g = value as Partial<Goal>
  return typeof g.title === 'string' && typeof g.startDate === 'string'
}

// 保存されている目標を読む。まだ無ければ null。壊れていたらエラーにする。
export function loadGoal(): Goal | null {
  const text = localStorage.getItem(GOAL_KEY)
  if (text === null) return null
  const data: unknown = JSON.parse(text)
  if (!isGoal(data)) throw new Error('保存されている目標の形がちがいます')
  return data
}

export function saveGoal(input: GoalInput): Goal {
  // 決め直しても、最初に決めた日は変えない
  const startDate = loadGoal()?.startDate ?? toDateString(new Date())
  const goal = { ...input, startDate }
  localStorage.setItem(GOAL_KEY, JSON.stringify(goal))
  return goal
}

// 教科も時間も 1 つ以上あり、知っている値だけなら正しい
function isGoalSettings(value: unknown): value is GoalSettings {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Partial<GoalSettings>
  return (
    Array.isArray(s.subjects) &&
    s.subjects.length > 0 &&
    s.subjects.every((id) => SUBJECTS.some((subject) => subject.id === id)) &&
    Array.isArray(s.minutes) &&
    s.minutes.length > 0 &&
    s.minutes.every((m) => GOAL_MINUTES.includes(m))
  )
}

// 今日の目標の設定を読む。まだ決めていなければ最初の内容。壊れていたらエラーにする。
export function loadGoalSettings(): GoalSettings {
  const text = localStorage.getItem(SETTINGS_KEY)
  if (text === null) return DEFAULT_GOAL_SETTINGS
  const data: unknown = JSON.parse(text)
  if (!isGoalSettings(data)) throw new Error('保存されている設定の形がちがいます')
  return data
}

export function saveGoalSettings(settings: GoalSettings): GoalSettings {
  loadGoalSettings() // 壊れた中身を、上書きして消さない
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  return settings
}
