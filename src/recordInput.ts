// 記録の入力欄で使う決まり（分の選び方と、Enter の扱い）。部品は RecordFields.tsx。
import type { KeyboardEvent } from 'react'
import { parseDuration } from './records.ts'

export const MINUTE_CHOICES = [5, 10, 15, 30, 60]

export type TimeValue = {
  choice: number | 'other' | null
  hourText: string // 「他」の入力欄
  minuteText: string
}

export const EMPTY_TIME: TimeValue = { choice: null, hourText: '', minuteText: '' }

// 分の数から、選んだ状態を作る（はかった時間を、最初から選んでおく）
export function timeValueOf(minutes: number): TimeValue {
  if (MINUTE_CHOICES.includes(minutes)) return { ...EMPTY_TIME, choice: minutes }
  const hours = Math.floor(minutes / 60)
  return { choice: 'other', hourText: hours > 0 ? String(hours) : '', minuteText: String(minutes % 60) }
}

// 選んでいる分。まだ選んでいないか、使えない値なら null
export function minutesOf({ choice, hourText, minuteText }: TimeValue): number | null {
  return choice === 'other' ? parseDuration(hourText, minuteText) : choice
}

// 書いている途中や、確定のつもりの Enter で、記録されないようにする
export function ignoreEnter(event: KeyboardEvent) {
  if (event.key === 'Enter') event.preventDefault()
}
