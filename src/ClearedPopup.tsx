// 目標ができたときのポップアップ。1 回の記録でできた目標を、まとめて出す。
import { useEffect, useRef } from 'react'
import Flower from './Flower.tsx'
import type { FlowerKind } from './flowers.ts'
import { formatDate } from './records.ts'

export type Cleared = {
  date: string // どの日の目標か
  texts: string[] // できた目標の文
  allDone: boolean // 3 つともできたか
  flowers: FlowerKind[] // 今回咲いた花
}

type Props = {
  cleared: Cleared
  today: string
  onClose: () => void
}

export default function ClearedPopup({ cleared, today, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  // showModal() で開くと、後ろの画面が押せなくなり、Esc でも閉じられる
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    // テストの画面（jsdom）には showModal が無い
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
  }, [])

  return (
    <dialog ref={ref} className="popup" aria-labelledby="popup-title" onClose={onClose}>
      <h2 id="popup-title">目標ができた！</h2>
      {cleared.date !== today && <p>{formatDate(cleared.date)}の目標</p>}
      <ul>
        {cleared.texts.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      {cleared.allDone && <p className="summary">3つともできた！</p>}
      <p className="flowers">
        {cleared.flowers.map((kind, i) => (
          <Flower key={i} kind={kind} size={56} />
        ))}
      </p>
      <button type="button" className="primary" onClick={onClose}>
        とじる
      </button>
    </dialog>
  )
}
