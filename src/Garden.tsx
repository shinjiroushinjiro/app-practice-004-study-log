// 「花畑」の画面。見るだけで、押す操作は無い。絵は仮のもの。
import { FlowerArt } from './Flower.tsx'
import { MAX_TREE_STAGE, allFlowers, flowerSpots, recordedDates, scenery, treeStage } from './garden.ts'
import type { DailyGoals } from './goals.ts'
import type { StudyRecord } from './records.ts'

const HORIZON = 120 // 空と地面の境目（高さ 480 の上から 4 分の 1）

// 花畑の色。ほかの画面の背景（水彩の丘）と同じ、やわらかい系統にそろえる。ここを変えると、絵の色が変わる
// 花が主役なので、芝や空は花より落ち着いた色にして、花が目立つようにする（花の色は FlowerArt 側。ここでは変えない）
const COLORS = {
  soil: '#c9a888', // 花が 0 輪の土
  grass: '#98c68a',
  sky: '#b9dff0',
  skyOvercast: '#c9d4d9', // うす曇り（花 10〜19 輪）。灰色でも、重くならないように
  cloud: '#ffffff',
  cloudOvercast: '#a9bac1',
  sun: '#f2c94c',
  trunk: '#8f6d4e',
  leaf: '#5f9669',
  leafLine: '#467552',
  pine: '#4d8a60', // ツリーの形の木
  pineLine: '#386b4a',
  fruit: '#e58a7a',
}

// 奥の木の大きさ。手前の木は、近くに見えるように大きく描く
const TREE_SCALE = [0.45, 0.55, 0.65, 0.75]
const FRONT_RATIO = 1.5
const FRUITS = [0, 2, 5, 9]
// 実を付ける場所（木の葉の中）
const FRUIT_SPOTS = [
  [-10, -42],
  [12, -52],
  [0, -62],
  [-16, -56],
  [16, -38],
  [2, -34],
  [-6, -52],
  [8, -66],
  [-18, -34],
]

// 木の種類: 丸い木（実なし）、ツリーの形、実のなる丸い木。実のなる木は少なめにして、赤い点が増えすぎないようにする
type TreeKind = 'round' | 'pine' | 'fruit'
const TREE_KINDS: TreeKind[] = ['round', 'pine', 'fruit', 'round', 'pine']

// 種類は、木の列と並び順で決める（開き直しても同じ。保存しない）
function treeKind(row: number, index: number): TreeKind {
  return TREE_KINDS[(index + row * 2) % TREE_KINDS.length]
}

// x, y は幹の根元
function Tree({
  x,
  y,
  stage,
  kind,
  ratio = 1,
}: {
  x: number
  y: number
  stage: number
  kind: TreeKind
  ratio?: number
}) {
  return (
    <g className="tree" transform={`translate(${x} ${y}) scale(${TREE_SCALE[stage] * ratio})`}>
      {kind === 'pine' ? (
        <>
          <rect x={-4} y={-22} width={8} height={22} fill={COLORS.trunk} />
          {/* 三角を 3 枚、下から重ねる */}
          {[
            '-26,-18 26,-18 0,-52',
            '-21,-38 21,-38 0,-68',
            '-15,-56 15,-56 0,-86',
          ].map((points) => (
            <polygon key={points} points={points} fill={COLORS.pine} stroke={COLORS.pineLine} strokeWidth={2} strokeLinejoin="round" />
          ))}
        </>
      ) : (
        <>
          <rect x={-5} y={-28} width={10} height={28} fill={COLORS.trunk} />
          <circle cx={0} cy={-48} r={28} fill={COLORS.leaf} stroke={COLORS.leafLine} strokeWidth={2} />
          {kind === 'fruit' &&
            FRUIT_SPOTS.slice(0, FRUITS[stage]).map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={3.5} fill={COLORS.fruit} />
            ))}
        </>
      )}
    </g>
  )
}

// 雲を置く場所
const CLOUD_SPOTS = [
  [50, 30],
  [260, 45],
  [150, 22],
  [320, 20],
  [100, 62],
  [205, 70],
]

function Cloud({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g className="cloud" fill={color}>
      <ellipse cx={x} cy={y} rx={34} ry={13} />
      <ellipse cx={x - 12} cy={y - 8} rx={18} ry={12} />
      <ellipse cx={x + 10} cy={y - 10} rx={20} ry={14} />
    </g>
  )
}

type Props = {
  records: StudyRecord[]
  goals: DailyGoals
  today: string
}

export default function Garden({ records, goals, today }: Props) {
  const flowers = allFlowers(goals, records)
  const view = scenery(flowers.length)
  const stage = treeStage(records, today)
  // 目標ができた回数（特別な花は、回数に入れない）
  const achieved = flowers.filter((kind) => kind !== 'special').length
  const label =
    view.backTrees > 0
      ? `花畑。花が${flowers.length}輪。木の大きさは${MAX_TREE_STAGE + 1}段階の${stage + 1}`
      : `花畑。花が${flowers.length}輪`

  return (
    <section>
      <svg className="garden" viewBox="0 0 360 480" role="img" aria-label={label}>
        <rect width={360} height={480} fill={view.grass === 'all' ? COLORS.grass : COLORS.soil} />
        {view.grass === 'patch' && <ellipse cx={180} cy={300} rx={110} ry={85} fill={COLORS.grass} />}

        {view.sky !== 'none' && (
          <rect width={360} height={HORIZON} fill={view.sky === 'overcast' ? COLORS.skyOvercast : COLORS.sky} />
        )}
        {view.sun && <circle cx={308} cy={30} r={20} fill={COLORS.sun} />}
        {CLOUD_SPOTS.slice(0, view.clouds).map(([x, y], i) => (
          <Cloud key={i} x={x} y={y} color={view.sky === 'overcast' ? COLORS.cloudOvercast : COLORS.cloud} />
        ))}

        {/* 奥の木。2 列目は手前に、半分ずらして並べる */}
        {Array.from({ length: view.backTrees }, (_, i) => (
          <Tree
            key={i}
            x={view.backTrees === 4 ? 45 + i * 90 : 20 + i * 40}
            y={HORIZON + 8}
            stage={stage}
            kind={treeKind(0, i)}
          />
        ))}
        {view.secondRow &&
          Array.from({ length: 8 }, (_, i) => (
            <Tree key={i} x={40 + i * 40} y={HORIZON + 44} stage={stage} kind={treeKind(1, i)} />
          ))}

        {/* 手前の花が奥の花に重なるように、上から順に描く */}
        {flowerSpots(flowers.length)
          .sort((a, b) => a.y - b.y)
          .map(({ index, x, y, size }) => (
            <g key={index} className="garden-flower" transform={`translate(${x} ${y}) scale(${size / 100})`}>
              <FlowerArt kind={flowers[index]} />
            </g>
          ))}

        {view.frontTrees &&
          [20, 340].map((x, i) => (
            <Tree key={x} x={x} y={476} stage={stage} kind={treeKind(2, i)} ratio={FRONT_RATIO} />
          ))}
      </svg>

      <p className="summary">
        {flowers.length === 0 ? '目標ができると、花が咲くよ。' : `花 ${flowers.length}輪`}
      </p>
      <p className="garden-note">
        目標ができた回数 {achieved}回・記録した日 {recordedDates(records).length}日
      </p>
    </section>
  )
}
