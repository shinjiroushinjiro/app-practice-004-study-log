// 「あとから入力」の画面の入力欄。教科 → 分 → 日付 → 記録する。
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  MAX_MINUTES,
  SUBJECTS,
  formatDate,
  oldestDate,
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
  const oldest = oldestDate(today)
  const dateIsValid = date >= oldest && date <= today
  const ready = subject !== null && minutes !== null && dateIsValid

  // 画面を開いたまま日が変わっていたら「今日」を取り直す。変わっていたら true。
  function refreshToday(): boolean {
    const realToday = toDateString(new Date())
    if (realToday === today) return false
    setToday(realToday)
    if (pickedDate === null) {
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
    if (subject === null || minutes === null || !dateIsValid) return

    // 日が変わっていて日付を選んでいないなら、保存せずに見直してもらう
    if (refreshToday() && pickedDate === null) return

    const now = new Date()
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
    // 次の記録が、気づかないうちに前の日にならないように、今日に戻す
    setPickedDate(null)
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
          min={oldest}
          max={today}
          onFocus={refreshToday}
          // 選んだ日付はそのまま持つ（日が変わっても、勝手に置きかえない）
          onChange={(e) => setPickedDate(e.target.value)}
        />
      </label>
      {!dateIsValid && <p className="error">今日までの 1 年の中で、日付をえらんでね。</p>}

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
