// 「今日」の画面の計測。はかる前 → はかっている → 直して記録する、の順に変わる。
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  MAX_MEMO_LENGTH,
  MAX_MINUTES,
  formatDate,
  parseMinutes,
  toDateString,
} from './records.ts'
import type { StudyRecord, SubjectId } from './records.ts'
import { elapsedSeconds, formatElapsed } from './timer.ts'
import type { TimerState } from './timer.ts'
import { useSubjects } from './useSubjects.ts'

function SubjectButtons(props: {
  value: SubjectId | null
  keep: (SubjectId | undefined)[] // 非表示でも出す教科
  onChange: (id: SubjectId) => void
}) {
  const { shown } = useSubjects()
  return (
    <fieldset>
      <legend>教科</legend>
      <div className="choices">
        {shown([props.value, ...props.keep].filter((id): id is SubjectId => !!id)).map((s) => (
          <button
            key={s.id}
            type="button"
            className="choice subject"
            style={{ borderBottomColor: s.color }}
            aria-pressed={props.value === s.id}
            onClick={() => props.onChange(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

// 止めた後、記録する前に直す欄
function Confirm({
  timer,
  goalSubject,
  onSave,
  onDiscard,
}: {
  timer: TimerState
  goalSubject?: SubjectId
  onSave: (record: StudyRecord) => void
  onDiscard: () => void
}) {
  // 止めた後なので、今の時刻は使われない
  const { nameOf } = useSubjects()
  const measured = Math.floor(elapsedSeconds(timer, 0) / 60)
  const tooLong = measured > MAX_MINUTES // 止め忘れかもしれない
  const [subject, setSubject] = useState(timer.subject)
  // 使えない時間のときは、空にして入れ直してもらう
  const [minuteText, setMinuteText] = useState(measured >= 1 && !tooLong ? String(measured) : '')
  const [memoText, setMemoText] = useState('')
  const minutes = parseMinutes(minuteText)
  const date = toDateString(new Date(timer.startedAt))

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (minutes === null) return
    const memo = memoText.trim()
    onSave({
      // 始めた時刻を番号にして、同じ計測を 2 回記録しないようにする
      id: `timer-${timer.startedAt}`,
      subject,
      minutes,
      date,
      createdAt: new Date().toISOString(),
      ...(memo !== '' && { memo }),
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <p className="summary">{formatDate(date)}にはかった時間をたしかめてね。</p>
      {tooLong && (
        <p className="error">
          {MAX_MINUTES}分より長くなっています。止め忘れていたら、勉強した分を入れてね。
        </p>
      )}
      {measured < 1 && <p className="error">1分より短い時間でした。</p>}
      <SubjectButtons value={subject} keep={[timer.subject, goalSubject]} onChange={setSubject} />
      <label>
        勉強した分（1〜{MAX_MINUTES}）
        <input
          type="text"
          inputMode="numeric"
          value={minuteText}
          onChange={(e) => setMinuteText(e.target.value)}
          // 確定のつもりの Enter で、記録されないようにする
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault()
          }}
        />
      </label>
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
        {minutes === null
          ? `分を 1〜${MAX_MINUTES} で入れてね。`
          : `${nameOf(subject)} ${minutes}分`}
      </p>
      <button type="submit" className="primary" disabled={minutes === null}>
        記録する
      </button>
      <button type="button" className="sub-screen" onClick={onDiscard}>
        記録しないで消す
      </button>
    </form>
  )
}

type Props = {
  timer: TimerState | null
  goalSubject?: SubjectId // 今日の目標の教科。非表示でもはかれるようにする
  onStart: (subject: SubjectId) => void
  onStop: (startedAt: string) => void
  onSave: (record: StudyRecord) => void
  onDiscard: (startedAt: string) => void
}

export default function Timer({ timer, goalSubject, onStart, onStop, onSave, onDiscard }: Props) {
  const { nameOf } = useSubjects()
  const [subject, setSubject] = useState<SubjectId | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const running = timer !== null && !timer.stoppedAt

  // はかっている間だけ、画面の数字を動かす
  useEffect(() => {
    if (!running) return
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0) // 別のタブで始まった場合も、すぐ正しい時間を出す
    const id = setInterval(tick, 500)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [running])

  const seconds = timer ? elapsedSeconds(timer, now) : 0

  return (
    <section className="timer" aria-label="時間をはかる">
      {timer?.stoppedAt ? (
        <Confirm
          key={timer.startedAt}
          timer={timer}
          goalSubject={goalSubject}
          onSave={onSave}
          onDiscard={() => onDiscard(timer.startedAt)}
        />
      ) : timer ? (
        <>
          <p className="summary">{nameOf(timer.subject)}をはかっています</p>
          <p className="timer-time" role="timer">
            {formatElapsed(seconds)}
          </p>
          <button type="button" className="primary" onClick={() => onStop(timer.startedAt)}>
            とめる
          </button>
        </>
      ) : (
        <>
          <SubjectButtons value={subject} keep={[goalSubject]} onChange={setSubject} />
          <p className="timer-time">00:00</p>
          <button
            type="button"
            className="primary"
            disabled={subject === null}
            onClick={() => {
              if (subject === null) return
              setNow(Date.now())
              onStart(subject)
              setSubject(null)
            }}
          >
            {subject === null ? '教科をえらぶと、はかれるよ' : 'はかる'}
          </button>
        </>
      )}
    </section>
  )
}
