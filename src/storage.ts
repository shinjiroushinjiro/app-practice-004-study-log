// ブラウザの保存場所（localStorage）への読み書き。ここ以外では localStorage を触らない。
import { GOAL_STEP, MAX_GOAL_MINUTES, MIN_GOAL_MINUTES } from './goals.ts'
import type { Goal, GoalInput } from './goals.ts'
import { SUBJECTS, toDateString } from './records.ts'
import type { StudyRecord } from './records.ts'

export const STORAGE_KEY = 'study-log.records'
export const GOAL_KEY = 'study-log.goal'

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
  return (
    typeof g.title === 'string' &&
    typeof g.minutes === 'number' &&
    g.minutes >= MIN_GOAL_MINUTES &&
    g.minutes <= MAX_GOAL_MINUTES &&
    g.minutes % GOAL_STEP === 0 &&
    Array.isArray(g.subjects) &&
    g.subjects.length > 0 &&
    g.subjects.every((id) => SUBJECTS.some((s) => s.id === id)) &&
    typeof g.startDate === 'string'
  )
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
