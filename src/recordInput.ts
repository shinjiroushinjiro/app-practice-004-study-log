// 記録の入力欄で使う決まり（分の選び方と、Enter の扱い）。部品は RecordFields.tsx。
import type { KeyboardEvent } from 'react'
import { oldestDate, parseDate, parseDuration } from './records.ts'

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

type DateErrorInput = {
  isOther: boolean // 「ほかの日」を選んでいるか
  yearText: string
  monthText: string
  dayText: string
  today: string
  dateIsValid: boolean // 選んだ日付が、使える日付か
}

// 「ほかの日」で、月と日を入れたのに使えないときの知らせ。使えるとき、まだ入れていないときは空
export function dateErrorOf(input: DateErrorInput): string {
  const { isOther, yearText, monthText, dayText, today, dateIsValid } = input
  if (!isOther || monthText === '' || dayText === '' || dateIsValid) return ''
  const typedDate = parseDate(yearText, monthText, dayText)
  // 同じ月日が、前の年なら記録できるか（1 月に 12 月の分を入れる場合）
  const lastYear = parseDate(String(Number(today.slice(0, 4)) - 1), monthText, dayText)
  const lastYearIsValid = lastYear !== null && lastYear >= oldestDate(today)

  if (!/^\d{4}$/.test(yearText.normalize('NFKC').trim())) return '年は 4 けたの数字で入れてね。'
  if (typedDate === null) return 'その日はありません。数字をたしかめてね。'
  if (typedDate > today) {
    return lastYearIsValid
      ? 'まだ来ていない日です。年の欄をたしかめてね。'
      : 'まだ来ていない日は、記録できません。'
  }
  return '1 年より前の日は、記録できません。'
}

// 書いている途中や、確定のつもりの Enter で、記録されないようにする
export function ignoreEnter(event: KeyboardEvent) {
  if (event.key === 'Enter') event.preventDefault()
}
