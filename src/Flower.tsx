// 花の絵（絵本風: 丸みのある形に、同じ系統の濃い色の線）。
// 白黒の印刷でも見分けられるように、種類ごとに形を変える。
import { flowerName } from './flowers.ts'
import type { FlowerKind } from './flowers.ts'
import { subjectOf } from './records.ts'
import { useSubjects } from './useSubjects.ts'

// 花びら 1 枚の形（中心が 0,0 で、上向き）
const ROUND = 'M0,0 C-18,-10 -18,-44 0,-44 C18,-44 18,-10 0,0Z'
const POINTED = 'M0,0 C-12,-10 -20,-26 0,-47 C20,-26 12,-10 0,0Z'
const THIN = 'M0,0 C-8,-14 -8,-42 0,-46 C8,-42 8,-14 0,0Z'
const HEART = 'M0,0 L-18,-30 C-20,-48 -4,-48 0,-36 C4,-48 20,-48 18,-30Z'
const TULIP = 'M-30,-30 L-15,-8 L0,-36 L15,-8 L30,-30 C34,40 -34,40 -30,-30Z'

const STAR = 'M0,-46 L11,-15 L44,-14 L18,6 L27,38 L0,19 L-27,38 L-18,6 L-44,-14 L-11,-15Z'
const DOT = 'M-13,-31 a13,13 0 1,0 26,0 a13,13 0 1,0 -26,0Z'
const MEMO_COLOR = '#56b4e9'
const SPECIAL_COLOR = '#f0e442'
const LINE_WIDTH = 3.5

// 線の色: 花びらの色を暗くしたもの（#rrggbb を 6 割の明るさに）
function darker(color: string) {
  const parts = [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.6))
  return `#${parts.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

// 花びらや形に共通の線の引き方
function line(color: string, scale = 1) {
  return { stroke: darker(color), strokeWidth: LINE_WIDTH / scale, strokeLinejoin: 'round' as const }
}

function petals(shape: string, count: number, color: string, scale = 1, edge = color) {
  return Array.from({ length: count }, (_, i) => (
    <path
      key={i}
      d={shape}
      transform={`rotate(${(360 / count) * i}) scale(${scale})`}
      fill={color}
      {...line(edge, scale)}
    />
  ))
}

function Shape({ kind }: { kind: FlowerKind }) {
  if (kind === 'special') {
    return (
      <>
        {petals(POINTED, 8, SPECIAL_COLOR)}
        <g transform="rotate(22.5)">{petals(ROUND, 8, '#ffffff', 0.6, SPECIAL_COLOR)}</g>
      </>
    )
  }
  if (kind === 'memo') return petals(ROUND, 3, MEMO_COLOR)

  const { color } = subjectOf(kind)
  switch (kind) {
    case 'kokugo':
      return petals(ROUND, 5, color)
    case 'sansu':
      return petals(HEART, 4, color)
    case 'eigo':
      return petals(POINTED, 6, color)
    case 'rika':
      return <path d={TULIP} fill={color} {...line(color)} />
    case 'shakai':
      return petals(THIN, 10, color)
    case 'test':
      return <path d={STAR} fill={color} {...line(color)} />
    case 'other':
      return petals(DOT, 6, color)
  }
}

// 中心が 0,0、幅と高さが 100 の花。大きな絵の中に置くときにも使う
export function FlowerArt({ kind }: { kind: FlowerKind }) {
  return (
    <>
      <Shape kind={kind} />
      {kind !== 'rika' && <circle r={11} fill="#ffe27a" {...line('#e8a93a')} />}
    </>
  )
}

type Props = {
  kind: FlowerKind
  size?: number
}

export default function Flower({ kind, size = 40 }: Props) {
  const { mathName } = useSubjects()
  return (
    <svg
      className="flower"
      viewBox="-50 -50 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={flowerName(kind, mathName)}
    >
      <FlowerArt kind={kind} />
    </svg>
  )
}
