// 教科のボタンの見た目に渡す値。「あとから入力」「はかった後」「1週間」の教科ボタンが、同じ色になるように 1 か所にまとめる。
// 下の太い線は教科の色。選んだときの枠と塗りは、index.css が --color と --tint から決める。
import type { CSSProperties } from 'react'

export function subjectButtonStyle(subject: { color: string; tint: string }): CSSProperties {
  return {
    borderBottomColor: subject.color,
    '--color': subject.color,
    '--tint': subject.tint,
  } as CSSProperties
}
