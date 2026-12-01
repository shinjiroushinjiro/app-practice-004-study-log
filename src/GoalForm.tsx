// 「目標を決める」画面の入力欄。大きい目標の文章 → 決める。
import { useState } from 'react'
import type { FormEvent } from 'react'
import { MAX_GOAL_LENGTH } from './goals.ts'
import type { Goal, GoalInput } from './goals.ts'

type Props = {
  goal: Goal | null // 今の目標。まだ無ければ null
  onSave: (input: GoalInput) => void
}

export default function GoalForm({ goal, onSave }: Props) {
  // 開いたときは、今の目標を入れておく
  const [title, setTitle] = useState(goal?.title ?? '')

  const ready = title.trim() !== ''

  function handleSubmit(event: FormEvent) {
    event.preventDefault() // ページの読み直しを止める
    if (!ready) return
    onSave({ title: title.trim() })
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

      {!ready && <p className="summary">大きい目標を書いてね。</p>}
      <button type="submit" className="primary" disabled={!ready}>
        決める
      </button>
    </form>
  )
}
