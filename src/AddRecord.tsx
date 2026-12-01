// 「あとから入力」の画面の入力欄。教科 → 分 → 日付 → 記録する。
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  MAX_MEMO_LENGTH,
  MAX_MINUTES,
  dayBefore,
  formatDate,
  oldestDate,
  parseDate,
  parseDuration,
  toDateString,
} from './records.ts'
import type { DailyGoals } from './goals.ts'
import type { StudyRecord, SubjectId } from './records.ts'
import { useSubjects } from './useSubjects.ts'

const MINUTE_CHOICES = [5, 10, 15, 30]

type DateMode = 'today' | 'yesterday' | 'other'
const DATE_CHOICES: { mode: DateMode; label: string }[] = [
  { mode: 'today', label: '今日' },
  { mode: 'yesterday', label: 'きのう' },
  { mode: 'other', label: 'ほかの日' },
]

type NumberFieldProps = {
  label: string
  value: string
  onChange: (text: string) => void
  onFocus?: () => void
}

// 数字を打つ欄
function NumberField({ label, value, onChange, onFocus }: NumberFieldProps) {
  return (
    <label>
      {label}
      <input
        type="text"
        inputMode="numeric"
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

type Props = {
  // 保存できたら true を返す
  onAdd: (record: StudyRecord) => boolean
  goals: DailyGoals | null // 日ごとの目標
}

export default function AddRecord({ onAdd, goals }: Props) {
  const { nameOf, shown } = useSubjects()
  const [subject, setSubject] = useState<SubjectId | null>(null)
  const [choice, setChoice] = useState<number | 'other' | null>(null)
  // 「他」の入力欄
  const [hourText, setHourText] = useState('')
  const [minuteText, setMinuteText] = useState('')
  const [today, setToday] = useState(() => toDateString(new Date()))
  const [dateMode, setDateMode] = useState<DateMode>('today')
  // 「ほかの日」の入力欄
  const [yearText, setYearText] = useState('')
  const [monthText, setMonthText] = useState('')
  const [dayText, setDayText] = useState('')
  const [memoText, setMemoText] = useState('')
  const [message, setMessage] = useState('')

  const minutes = choice === 'other' ? parseDuration(hourText, minuteText) : choice
  const typedDate = parseDate(yearText, monthText, dayText)
  const date = dateMode === 'today' ? today : dateMode === 'yesterday' ? dayBefore(today) : typedDate
  const dateIsValid = date !== null && date >= oldestDate(today) && date <= today
  const ready = subject !== null && minutes !== null && dateIsValid
  // 非表示でも、選んでいる教科と、その日の目標の教科は選べるようにする
  const goalSubject = date === null ? undefined : goals?.[date]?.subject
  const keep = [subject, goalSubject].filter((id): id is SubjectId => !!id)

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
  const timeError = choice === 'other' && hourText + minuteText !== '' && minutes === null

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
    setChoice(null)
    setHourText('')
    setMinuteText('')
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
      <fieldset>
        <legend>教科</legend>
        <div className="choices">
          {shown(keep).map((s) => (
            <button
              key={s.id}
              type="button"
              className="choice subject"
              style={{ borderBottomColor: s.color }}
              aria-pressed={subject === s.id}
              onClick={() => setSubject(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>勉強した時間</legend>
        <div className="choices">
          {MINUTE_CHOICES.map((m) => (
            <button
              key={m}
              type="button"
              className="choice"
              aria-pressed={choice === m}
              onClick={() => setChoice(m)}
            >
              {m}分
            </button>
          ))}
          <button
            type="button"
            className="choice"
            aria-pressed={choice === 'other'}
            onClick={() => setChoice('other')}
          >
            他
          </button>
        </div>
        {choice === 'other' && (
          <div className="fields">
            <NumberField label="時間" value={hourText} onChange={setHourText} />
            <NumberField label="分" value={minuteText} onChange={setMinuteText} />
          </div>
        )}
        {timeError && (
          <p className="error">合わせて 1〜{MAX_MINUTES} 分にしてね（分の欄は 0〜59）。</p>
        )}
      </fieldset>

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

      <label>
        一言メモ（まとめの紙にのります。{MAX_MEMO_LENGTH}文字まで）
        <input
          type="text"
          maxLength={MAX_MEMO_LENGTH}
          value={memoText}
          onChange={(e) => setMemoText(e.target.value)}
          // 書いている途中で Enter を押しても、記録されないようにする
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault()
          }}
        />
      </label>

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
