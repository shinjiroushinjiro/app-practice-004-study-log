// 「今日」の画面の計測。はかる前 → はかっている（一時停止もできる）→ 直して記録する。
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { DailyGoals } from './goals.ts'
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
  goals,
  onSave,
  onDiscard,
}: {
  timer: TimerState
  goals: DailyGoals | null
  onSave: (record: StudyRecord) => void
  onDiscard: () => void
}) {
  const { nameOf } = useSubjects()
  // 止めた後なので、今の時刻は使われない
  const measured = Math.floor(elapsedSeconds(timer, 0) / 60)
  const tooLong = measured > MAX_MINUTES // 止め忘れかもしれない
  // 押しまちがいに気づけるように、教科は最初から選んでおかない
  const [subject, setSubject] = useState<SubjectId | null>(null)
  // 使えない時間のときは、空にして入れ直してもらう
  const [minuteText, setMinuteText] = useState(measured >= 1 && !tooLong ? String(measured) : '')
  const [memoText, setMemoText] = useState('')
  const minutes = parseMinutes(minuteText)
  const date = toDateString(new Date(timer.startedAt))

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (subject === null || minutes === null) return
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
      {/* はかり始めた日の目標の教科は、非表示でも選べる */}
      <SubjectButtons value={subject} keep={[goals?.[date]?.subject]} onChange={setSubject} />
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
          : subject === null
            ? '教科をえらんでね。'
            : `${nameOf(subject)} ${minutes}分`}
      </p>
      <button type="submit" className="primary" disabled={subject === null || minutes === null}>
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
  goals: DailyGoals | null // 日ごとの目標
  onStart: () => void
  onPause: (startedAt: string) => void
  onResume: (startedAt: string) => void
  onStop: (startedAt: string) => void
  onSave: (record: StudyRecord) => void
  onDiscard: (startedAt: string) => void
}

export default function Timer({
  timer,
  goals,
  onStart,
  onPause,
  onResume,
  onStop,
  onSave,
  onDiscard,
}: Props) {
  const [now, setNow] = useState(() => Date.now())
  // 最後に、はかる・一時停止・つづきを押した時刻。二度押しを見分けるのに使う
  const pressedAt = useRef(0)
  const paused = timer?.pausedAt !== undefined
  const running = timer !== null && !timer.stoppedAt && !paused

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
          goals={goals}
          onSave={onSave}
          onDiscard={() => onDiscard(timer.startedAt)}
        />
      ) : timer ? (
        <>
          <p className="summary">{paused ? '一時停止中' : 'はかっています'}</p>
          <p className="timer-time" role="timer">
            {formatElapsed(seconds)}
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => {
              // 直前の操作から 0.5 秒以内は、二度押しとみなして何もしない
              if (Date.now() - pressedAt.current < 500) return
              pressedAt.current = Date.now()
              if (paused) {
                setNow(Date.now())
                onResume(timer.startedAt)
              } else {
                onPause(timer.startedAt)
              }
            }}
          >
            {paused ? 'つづきをはかる' : '一時停止'}
          </button>
          <button type="button" className="primary timer-stop" onClick={() => onStop(timer.startedAt)}>
            おわる
          </button>
        </>
      ) : (
        <>
          <p className="timer-time">00:00</p>
          <button
            type="button"
            className="primary"
            onClick={() => {
              pressedAt.current = Date.now()
              setNow(Date.now())
              onStart()
            }}
          >
            はかる
          </button>
        </>
      )}
    </section>
  )
}
