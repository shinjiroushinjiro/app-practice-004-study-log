// 「目標を決める」画面の入力欄。大きい目標の文章 → 決める。
import { useState } from 'react'
import type { FormEvent } from 'react'
import { MAX_GOAL_LENGTH } from './goals.ts'
import type { Goal, GoalInput } from './goals.ts'

type Props = {
  goal: Goal | null // 今の目標。まだ無ければ null
  onSave: (input: GoalInput) => void
  onOpenSettings: () => void
}

export default function GoalForm({ goal, onSave, onOpenSettings }: Props) {
  // 開いたときは、今の目標を入れておく
  const [title, setTitle] = useState(goal?.title ?? '')

  const ready = title.trim() !== ''
  // 書きかけのまま別の画面に移ると消えるので、移れないようにする
  const unsaved = title.trim() !== (goal?.title ?? '')

  function handleSubmit(event: FormEvent) {
    event.preventDefault() // ページの読み直しを止める
    if (!ready) return
    onSave({ title: title.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label>
        大きい目標
        <span className="hint">（{MAX_GOAL_LENGTH}文字まで）</span>
        {/* 長い目標も全文が読めるように、数行の欄にする。改行は入れない */}
        <textarea
          rows={3}
          maxLength={MAX_GOAL_LENGTH}
          value={title}
          onChange={(e) => setTitle(e.target.value.replace(/[\r\n]/g, ''))}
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

      <button
        type="button"
        className="sub-screen"
        disabled={unsaved}
        onClick={onOpenSettings}
      >
        今日の目標の設定 &gt;
      </button>
      {unsaved && <p>設定を開くには、先に「決める」を押してね。</p>}
    </form>
  )
}
