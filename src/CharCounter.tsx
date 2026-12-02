// 入力欄の下に出す、残りの文字数。「あと 50 文字」から減っていき、0 になったら赤くする。
// 数え方は、欄の maxLength と同じ（文字の長さ）。絵文字などは 2 文字と数えることがある。
type Props = {
  id: string // 欄の aria-describedby から指す（欄に入ったとき読み上げられる）
  length: number // 今の文字数
  max: number // 上限
}

export default function CharCounter({ id, length, max }: Props) {
  const remaining = Math.max(max - length, 0)
  const full = remaining === 0
  return (
    <p id={id} className={full ? 'counter full' : 'counter'}>
      あと {remaining} 文字{full && '。これ以上は書けないよ'}
    </p>
  )
}
