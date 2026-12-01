// 「目標を決める」画面の入力欄。大きい目標 → 1 番の分 → 出す教科 → 決める。
import { useState } from 'react'
import type { FormEvent } from 'react'
import { GOAL_STEP, MAX_GOAL_LENGTH, MAX_GOAL_MINUTES, MIN_GOAL_MINUTES } from './goals.ts'
import type { Goal, GoalInput } from './goals.ts'
import { SUBJECTS } from './records.ts'
import type { SubjectId } from './records.ts'

type Props = {
  goal: Goal | null // 今の目標。まだ無ければ null
  onSave: (input: GoalInput) => void
}

export default function GoalForm({ goal, onSave }: Props) {
  // 開いたときは、今の目標を入れておく。まだ無ければ、空の文章・5 分・全部の教科
  const [title, setTitle] = useState(goal?.title ?? '')
  const [minutes, setMinutes] = useState(goal?.minutes ?? MIN_GOAL_MINUTES)
  const [subjects, setSubjects] = useState<SubjectId[]>(
    goal?.subjects ?? SUBJECTS.map((s) => s.id),
  )

  const ready = title.trim() !== ''

  function toggle(id: SubjectId) {
    setSubjects(subjects.includes(id) ? subjects.filter((s) => s !== id) : [...subjects, id])
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault() // ページの読み直しを止める
    if (!ready) return
    onSave({ title: title.trim(), minutes, subjects })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label>
        大きい目標（{MAX_GOAL_LENGTH}文字まで）
        <input
          type="text"
          maxLength={MAX_GOAL_LENGTH}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          // 書いている途中で Enter を押しても、決まらないようにする
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault()
          }}
        />
      </label>

      <fieldset>
        <legend>1日に勉強する時間</legend>
        <div className="stepper">
          <button
            type="button"
            aria-label="5分へらす"
            disabled={minutes <= MIN_GOAL_MINUTES}
            onClick={() => setMinutes(minutes - GOAL_STEP)}
          >
            －
          </button>
          <strong>{minutes}分</strong>
          <button
            type="button"
            aria-label="5分ふやす"
            disabled={minutes >= MAX_GOAL_MINUTES}
            onClick={() => setMinutes(minutes + GOAL_STEP)}
          >
            ＋
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend>目標に出す教科（1つは残してね）</legend>
        {SUBJECTS.map((s) => (
          <label key={s.id} className="check">
            <input
              type="checkbox"
              checked={subjects.includes(s.id)}
              // 最後の 1 つは外せない
              disabled={subjects.length === 1 && subjects[0] === s.id}
              onChange={() => toggle(s.id)}
            />
            {s.label}
          </label>
        ))}
      </fieldset>

      <p>時間と教科を変えても、もう出ている日の目標は変わりません。</p>
      {!ready && <p className="summary">大きい目標を書いてね。</p>}
      <button type="submit" className="primary" disabled={!ready}>
        決める
      </button>
    </form>
  )
}
