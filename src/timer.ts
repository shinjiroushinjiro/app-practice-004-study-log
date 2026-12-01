// その場の計測の形と決まり。画面や保存のことは書かない。
// 秒を数え続けるのではなく、始めた時刻を覚える（画面を閉じても分かるように）。

export type TimerState = {
  startedAt: string // 始めた日時
  pausedAt?: string // 一時停止した日時。一時停止中だけある
  pausedMs?: number // これまでの一時停止の合計（ミリ秒）
  stoppedAt?: string // 終えた日時。はかっている間は無い
}

// はかった秒数（一時停止していた時間は入れない）。端末の時計が戻されても、0 より小さくしない
export function elapsedSeconds(timer: TimerState, now: number): number {
  const until = timer.stoppedAt ?? timer.pausedAt
  const end = until ? Date.parse(until) : now
  const measured = end - Date.parse(timer.startedAt) - (timer.pausedMs ?? 0)
  return Math.max(0, Math.floor(measured / 1000))
}

// 画面に出す形（例: 05:09、1:02:03）
export function formatElapsed(seconds: number): string {
  const two = (n: number) => String(n).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  const rest = `${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`
  return hours > 0 ? `${hours}:${rest}` : rest
}
