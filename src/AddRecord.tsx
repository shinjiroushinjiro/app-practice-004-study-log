// 「あとから入力」の画面の入力欄。教科 → 分 → 日付 → 記録する。
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  dayBefore,
  formatDate,
  oldestDate,
  parseDate,
  toDateString,
} from './records.ts'
import type { DailyGoals } from './goals.ts'
import type { StudyRecord, SubjectId } from './records.ts'
import { useSubjects } from './useSubjects.ts'
import { MemoField, NumberField, SubjectPicker, TimePicker } from './RecordFields.tsx'
import { EMPTY_TIME, minutesOf } from './recordInput.ts'

type DateMode = 'today' | 'yesterday' | 'other'
const DATE_CHOICES: { mode: DateMode; label: string }[] = [
  { mode: 'today', label: '今日' },
  { mode: 'yesterday', label: 'きのう' },
  { mode: 'other', label: 'ほかの日' },
]

type Props = {
  // 保存できたら true を返す
  onAdd: (record: StudyRecord) => boolean
  goals: DailyGoals | null // 日ごとの目標
}

export default function AddRecord({ onAdd, goals }: Props) {
  const { nameOf } = useSubjects()
  const [subject, setSubject] = useState<SubjectId | null>(null)
  const [time, setTime] = useState(EMPTY_TIME)
  const [today, setToday] = useState(() => toDateString(new Date()))
  const [dateMode, setDateMode] = useState<DateMode>('today')
  // 「ほかの日」の入力欄
  const [yearText, setYearText] = useState('')
  const [monthText, setMonthText] = useState('')
  const [dayText, setDayText] = useState('')
  const [memoText, setMemoText] = useState('')
  const [message, setMessage] = useState('')

  const minutes = minutesOf(time)
  const typedDate = parseDate(yearText, monthText, dayText)
  const date = dateMode === 'today' ? today : dateMode === 'yesterday' ? dayBefore(today) : typedDate
  const dateIsValid = date !== null && date >= oldestDate(today) && date <= today
  const ready = subject !== null && minutes !== null && dateIsValid
  // 非表示でも、選んでいる教科と、その日の目標の教科は選べるようにする
  const goalSubject = date === null ? undefined : goals?.[date]?.subject
  const keep = goalSubject ? [goalSubject] : []

  // 「ほかの日」で、月と日を入れたのに使えないときの知らせ
  let dateError = ''
  if (dateMode === 'other' && monthText !== '' && dayText !== '' && !dateIsValid) {
    // 同じ月日が、前の年なら記録できるか（1 月に 12 月の分を入れる場合）
    const lastYear = parseDate(String(Number(today.slice(0, 4)) - 1), monthText, dayText)
    const lastYearIsValid = lastYear !== null && lastYear >= oldestDate(today)

    if (!/^\d{4}$/.test(yearText.normalize('NFKC').trim())) {
      dateError = '年は 4 けたの数字で入れてね。'
    } else if (typedDate === null) {
      dateError = 'その日はありません。数字をたしかめてね。'
    } else if (typedDate > today) {
      dateError = lastYearIsValid
        ? 'まだ来ていない日です。年の欄をたしかめてね。'
        : 'まだ来ていない日は、記録できません。'
    } else {
      dateError = '1 年より前の日は、記録できません。'
    }
  }
  // 画面を開いたまま日が変わっていたら「今日」を取り直す。変わっていたら true。
  function refreshToday(): boolean {
    const realToday = toDateString(new Date())
    if (realToday === today) return false
    setToday(realToday)
    // 「今日」「きのう」は指す日が変わるので知らせる
    if (dateMode !== 'other') {
      setMessage('日付が変わりました。日付をたしかめてね。')
    }
    return true
  }

  // ほかの画面から戻ってきたときにも、日付を確かめる
  useEffect(() => {
    window.addEventListener('focus', refreshToday)
    document.addEventListener('visibilitychange', refreshToday)
    return () => {
      window.removeEventListener('focus', refreshToday)
      document.removeEventListener('visibilitychange', refreshToday)
    }
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault() // ページの読み直しを止める
    if (subject === null || minutes === null || date === null || !dateIsValid) return

    // 「今日」「きのう」のまま日が変わっていたら、保存せずに見直してもらう
    if (refreshToday() && dateMode !== 'other') return

    const now = new Date()
    const memo = memoText.trim() // 前と後ろの空白を取る。空白だけなら空になる
    const saved = onAdd({
      id: crypto.randomUUID(),
      subject,
      minutes,
      date,
      createdAt: now.toISOString(),
      ...(memo !== '' && { memo }), // 書いたときだけ、memo を足す
    })
    if (!saved) {
      setMessage('')
      return // 失敗したときは、選んだ内容を残す
    }
    setMessage(`記録しました（${formatDate(date)} ${nameOf(subject)} ${minutes}分）`)
    // 続けて 2 回押して同じ記録が入らないように、教科と分は選び直し
    setSubject(null)
    setTime(EMPTY_TIME)
    setMemoText('')
    // 次の記録が、気づかないうちに前の日にならないように、今日に戻す
    setDateMode('today')
  }

  function chooseDate(mode: DateMode) {
    refreshToday()
    // 「ほかの日」を開くときは、今年を入れておく
    if (mode === 'other' && dateMode !== 'other') {
      setYearText(String(new Date().getFullYear()))
      setMonthText('')
      setDayText('')
    }
    setDateMode(mode)
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <SubjectPicker value={subject} keep={keep} onChange={setSubject} />
      <TimePicker value={time} onChange={setTime} />

      <fieldset>
        <legend>日付</legend>
        <div className="choices three">
          {DATE_CHOICES.map(({ mode, label }) => (
            <button
              key={mode}
              type="button"
              className="choice"
              aria-pressed={dateMode === mode}
              onClick={() => chooseDate(mode)}
            >
              {label}
            </button>
          ))}
        </div>
        {dateMode === 'other' && (
          <div className="fields">
            {/* 欄を選んだときにも、日が変わっていないか確かめる */}
            <NumberField label="年" value={yearText} onChange={setYearText} onFocus={refreshToday} />
            <NumberField label="月" value={monthText} onChange={setMonthText} onFocus={refreshToday} />
            <NumberField label="日" value={dayText} onChange={setDayText} onFocus={refreshToday} />
          </div>
        )}
        {dateError && <p className="error">{dateError}</p>}
      </fieldset>

      <MemoField value={memoText} onChange={setMemoText} />

      <p className="summary">
        {ready
          ? `${formatDate(date)}の ${nameOf(subject)} ${minutes}分`
          : subject === null || minutes === null
            ? '教科と時間をえらんでね。'
            : dateError
              ? '日付をたしかめてね。'
              : '日付を入れてね。'}
      </p>
      <button type="submit" className="primary" disabled={!ready}>
        記録する
      </button>
      <output>{message}</output>
    </form>
  )
}
