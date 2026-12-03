// 「今日」の画面の計測。はかる前 → はかっている（一時停止もできる）→ 直して記録する。
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { DailyGoals } from './goals.ts'
import { MAX_MINUTES, formatDate, toDateString } from './records.ts'
import type { StudyRecord, SubjectId } from './records.ts'
import { elapsedSeconds, formatElapsed } from './timer.ts'
import type { TimerState } from './timer.ts'
import { useSubjects } from './useSubjects.ts'
import { MemoField, SubjectPicker, TimePicker } from './RecordFields.tsx'
import { EMPTY_TIME, minutesOf, timeValueOf } from './recordInput.ts'

// 止めた後、記録する前に直す欄。「あとから入力」と同じ形にする
function Confirm({
  timer,
  goals,
  onSave,
  onContinue,
  onDiscard,
}: {
  timer: TimerState
  goals: DailyGoals | null
  onSave: (record: StudyRecord) => void
  onContinue: () => void
  onDiscard: () => void
}) {
  const { nameOf } = useSubjects()
  // 止めた後なので、今の時刻は使われない
  const measured = Math.floor(elapsedSeconds(timer, 0) / 60)
  const tooLong = measured > MAX_MINUTES // 止め忘れかもしれない
  // 押しまちがいに気づけるように、教科は最初から選んでおかない
  const [subject, setSubject] = useState<SubjectId | null>(null)
  // はかった時間を最初から選んでおく。使えない時間のときは、空の欄で入れ直してもらう
  const [time, setTime] = useState(() =>
    measured >= 1 && !tooLong ? timeValueOf(measured) : { ...EMPTY_TIME, choice: 'other' as const },
  )
  const [memoText, setMemoText] = useState('')
  const minutes = minutesOf(time)
  const date = toDateString(new Date(timer.startedAt))
  const goalSubject = goals?.[date]?.subject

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
      {tooLong && (
        <p className="error">
          {MAX_MINUTES}分より長くなっています。止めわすれていたら、勉強した分を入れてね。
        </p>
      )}
      {/* はかり始めた日の目標の教科は、非表示でも選べる */}
      <SubjectPicker value={subject} keep={goalSubject ? [goalSubject] : []} onChange={setSubject} />
      <TimePicker value={time} onChange={setTime} />
      <fieldset>
        <legend>日付</legend>
        {formatDate(date)}（はかり始めた日）
      </fieldset>
      <MemoField value={memoText} onChange={setMemoText} />
      <p className="summary">
        {/* 短すぎて時間が空のときは、理由と、することを並べて出す */}
        {minutes === null && measured < 1 && <span className="error line">1分より短い時間でした。</span>}
        {minutes === null
          ? '時間を入れてね。'
          : subject === null
            ? '教科をえらんでね。'
            : `${formatDate(date)}の ${nameOf(subject)} ${minutes}分`}
      </p>
      <button type="submit" className="primary" disabled={subject === null || minutes === null}>
        記録する
      </button>
      {/* 「おわる」を押しまちがえたときに、時間を消さずに戻る */}
      <button type="button" className="primary resume" onClick={onContinue}>
        はかるのを続ける
      </button>
      <button type="button" className="sub-screen danger" onClick={onDiscard}>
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
  onContinue: (startedAt: string, stoppedAt: string) => void
  onSave: (record: StudyRecord, stoppedAt: string) => void
  onDiscard: (startedAt: string, stoppedAt: string) => void
}

export default function Timer({
  timer,
  goals,
  onStart,
  onPause,
  onResume,
  onStop,
  onContinue,
  onSave,
  onDiscard,
}: Props) {
  const [now, setNow] = useState(() => Date.now())
  // 最後に、はかる・一時停止・つづきを押した時刻。二度押しを見分けるのに使う。
  // 同じ場所のボタンが「はかる」→「一時停止」→「つづきをはかる」と入れ替わるので、
  // 続けて 2 回押すと、2 回目が別の操作になってしまう。それを防ぐため、
  // 押してから 0.5 秒の間は、次の押しを無効にする（その間は画面に何も出ない）。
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
    // 止めた後は入力の欄なので、タイマーの置き方（余った高さの真ん中）にしない
    <section className={timer?.stoppedAt ? undefined : 'timer'} aria-label="時間をはかる">
      {timer?.stoppedAt ? (
        <Confirm
          // 別のタブで続けて止め直したら、欄を作り直す
          key={`${timer.startedAt}-${timer.stoppedAt}`}
          timer={timer}
          goals={goals}
          onSave={(record) => onSave(record, timer.stoppedAt!)}
          onContinue={() => {
            // 二度押しの 2 回目が「一時停止」にならないようにする
            pressedAt.current = Date.now()
            setNow(Date.now())
            onContinue(timer.startedAt, timer.stoppedAt!)
          }}
          onDiscard={() => onDiscard(timer.startedAt, timer.stoppedAt!)}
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
            {paused ? '続きをはかる' : '一時停止'}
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
