// 「あとから入力」の画面の入力欄。教科 → 分 → 日付 → 記録する。
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  MAX_MINUTES,
  SUBJECTS,
  formatDate,
  parseMinutes,
  subjectOf,
  toDateString,
} from './records.ts'
import type { StudyRecord, SubjectId } from './records.ts'

const MINUTE_CHOICES = [5, 10, 15, 30]

type Props = {
  // 保存できたら true を返す
  onAdd: (record: StudyRecord) => boolean
}

export default function AddRecord({ onAdd }: Props) {
  const [subject, setSubject] = useState<SubjectId | null>(null)
  const [choice, setChoice] = useState<number | 'other' | null>(null)
  const [otherText, setOtherText] = useState('')
  const [today, setToday] = useState(() => toDateString(new Date()))
  // null は「今日」。日付を選び直したときだけ値が入る。
  const [pickedDate, setPickedDate] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const date = pickedDate ?? today
  const minutes = choice === 'other' ? parseMinutes(otherText) : choice
  const dateIsValid = date !== '' && date <= today
  const ready = subject !== null && minutes !== null && dateIsValid

  function handleSubmit(event: FormEvent) {
    event.preventDefault() // ページの読み直しを止める
    if (subject === null || minutes === null || !dateIsValid) return

    const now = new Date()
    const realToday = toDateString(now)
    // 画面を開いたまま日が変わったら、保存せずに日付を見直してもらう
    if (realToday !== today) {
      setToday(realToday)
      if (pickedDate === null) {
        setMessage('日付が変わりました。日付をたしかめて、もう一度押してね。')
        return
      }
    }

    const saved = onAdd({
      id: crypto.randomUUID(),
      subject,
      minutes,
      date,
      createdAt: now.toISOString(),
    })
    if (!saved) {
      setMessage('')
      return // 失敗したときは、選んだ内容を残す
    }
    setMessage(`記録しました（${formatDate(date)} ${subjectOf(subject).label} ${minutes}分）`)
    // 続けて 2 回押して同じ記録が入らないように、教科と分は選び直し
    setSubject(null)
    setChoice(null)
    setOtherText('')
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset>
        <legend>教科</legend>
        <div className="choices">
          {SUBJECTS.map((s) => (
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
        <legend>分</legend>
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
          <label>
            何分？（1〜{MAX_MINUTES}）
            <input
              type="text"
              inputMode="numeric"
              value={otherText}
              onChange={(e) => setOtherText(e.target.value)}
            />
          </label>
        )}
        {choice === 'other' && otherText !== '' && minutes === null && (
          <p className="error">1〜{MAX_MINUTES} の数字を入れてね。</p>
        )}
      </fieldset>

      <label>
        日付
        <input
          type="date"
          value={date}
          max={today}
          onChange={(e) => setPickedDate(e.target.value === today ? null : e.target.value)}
        />
      </label>
      {!dateIsValid && <p className="error">今日か、前の日付をえらんでね。</p>}

      <p className="summary">
        {ready
          ? `${formatDate(date)}の ${subjectOf(subject).label} ${minutes}分`
          : '教科と分をえらんでね。'}
      </p>
      <button type="submit" className="primary" disabled={!ready}>
        記録する
      </button>
      <output>{message}</output>
    </form>
  )
}
