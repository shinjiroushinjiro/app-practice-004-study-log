// その場の計測の形と決まり。画面や保存のことは書かない。
// 秒を数え続けるのではなく、始めた時刻を覚える（画面を閉じても分かるように）。
import type { SubjectId } from './records.ts'

export type TimerState = {
  subject: SubjectId
  startedAt: string // 始めた日時
  stoppedAt?: string // 止めた日時。はかっている間は無い
}

// はかった秒数。端末の時計が戻されても、0 より小さくしない
export function elapsedSeconds(timer: TimerState, now: number): number {
  const end = timer.stoppedAt ? Date.parse(timer.stoppedAt) : now
  return Math.max(0, Math.floor((end - Date.parse(timer.startedAt)) / 1000))
}

// 画面に出す形（例: 05:09、1:02:03）
export function formatElapsed(seconds: number): string {
  const two = (n: number) => String(n).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  const rest = `${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`
  return hours > 0 ? `${hours}:${rest}` : rest
}
