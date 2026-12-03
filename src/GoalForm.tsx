// 「目標を決める」画面の入力欄。大きい目標の文章 → 決める。
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import CharCounter from './CharCounter.tsx'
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
  const counterId = useId()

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
        {/* 長い目標も全文が読めるように、数行の欄にする。改行は入れない */}
        <textarea
          rows={3}
          maxLength={MAX_GOAL_LENGTH}
          value={title}
          onChange={(e) => setTitle(e.target.value.replace(/[\r\n]/g, ''))}
          // 複数行を貼ると、改行も文字数に数えられて上限より短くなる。先に改行を取ってから入れる
          onPaste={(e) => {
            e.preventDefault()
            const el = e.currentTarget
            const pasted = e.clipboardData.getData('text').replace(/[\r\n]/g, '')
            const next =
              el.value.slice(0, el.selectionStart) + pasted + el.value.slice(el.selectionEnd)
            setTitle(next.slice(0, MAX_GOAL_LENGTH))
          }}
          // 書いている途中で Enter を押しても、決まらないようにする
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault()
          }}
          aria-describedby={counterId}
        />
      </label>
      <CharCounter id={counterId} length={title.length} max={MAX_GOAL_LENGTH} />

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
      {unsaved && <p>設定を開くには、先に「決める」をおしてね。</p>}
    </form>
  )
}
