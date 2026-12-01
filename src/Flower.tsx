// 花の仮の絵。色だけで区別しないように、種類ごとに形も変える。
// 見た目の仕上げは、あとでまとめて行う。
import { flowerName } from './flowers.ts'
import type { FlowerKind } from './flowers.ts'
import { subjectOf } from './records.ts'
import { useSubjects } from './useSubjects.ts'

// 花びら 1 枚の形（中心が 0,0 で、上向き）
const ROUND = 'M0,0 C-18,-10 -18,-44 0,-44 C18,-44 18,-10 0,0Z'
const POINTED = 'M0,0 L-13,-24 L0,-47 L13,-24Z'
const THIN = 'M0,0 C-8,-14 -8,-42 0,-46 C8,-42 8,-14 0,0Z'
const HEART = 'M0,0 L-18,-30 C-20,-48 -4,-48 0,-36 C4,-48 20,-48 18,-30Z'
const TULIP = 'M-30,-30 L-15,-8 L0,-36 L15,-8 L30,-30 C34,40 -34,40 -30,-30Z'

const STAR = 'M0,-46 L11,-15 L44,-14 L18,6 L27,38 L0,19 L-27,38 L-18,6 L-44,-14 L-11,-15Z'
const DOT = 'M-13,-31 a13,13 0 1,0 26,0 a13,13 0 1,0 -26,0Z'
const MEMO_COLOR = '#56b4e9'
const SPECIAL_COLOR = '#f0e442'

function petals(shape: string, count: number, color: string, scale = 1) {
  return Array.from({ length: count }, (_, i) => (
    <path
      key={i}
      d={shape}
      transform={`rotate(${(360 / count) * i}) scale(${scale})`}
      fill={color}
      stroke="#333"
      strokeWidth={2 / scale}
    />
  ))
}

function Shape({ kind }: { kind: FlowerKind }) {
  if (kind === 'special') {
    return (
      <>
        {petals(POINTED, 8, SPECIAL_COLOR)}
        <g transform="rotate(22.5)">{petals(ROUND, 8, '#fff', 0.6)}</g>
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
      return <path d={TULIP} fill={color} stroke="#333" strokeWidth={2} />
    case 'shakai':
      return petals(THIN, 10, color)
    case 'test':
      return <path d={STAR} fill={color} stroke="#333" strokeWidth={2} />
    case 'other':
      return petals(DOT, 6, color)
  }
}

// 中心が 0,0、幅と高さが 100 の花。大きな絵の中に置くときにも使う
export function FlowerArt({ kind }: { kind: FlowerKind }) {
  return (
    <>
      <Shape kind={kind} />
      {kind !== 'rika' && <circle r={9} fill="#fff3b0" stroke="#333" strokeWidth={2} />}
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
