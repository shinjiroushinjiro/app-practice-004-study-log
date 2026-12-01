// ブラウザの保存場所（localStorage）への読み書き。ここ以外では localStorage を触らない。
import { SUBJECTS } from './records.ts'
import type { StudyRecord } from './records.ts'

export const STORAGE_KEY = 'study-log.records'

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
