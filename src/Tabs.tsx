// 下のタブ。タブのある画面と、「あとから入力」の画面で出す。
// 「あとから入力」では、開いたボタンと同じ場所を「もどる」にする（目線を動かさずに戻れる）。
import { TABS } from './screens.ts'
import type { Screen } from './screens.ts'

type Props = {
  current: Screen
  onSelect: (screen: Screen) => void
  onBack: () => void // 「あとから入力」の「もどる」
}

export default function Tabs({ current, onSelect, onBack }: Props) {
  const adding = current === 'add'
  if (!adding && !TABS.some((tab) => tab.screen === current)) return null
  return (
    <nav className="tabs">
      {TABS.map((tab) => (
        <button
          key={tab.screen}
          type="button"
          aria-current={current === tab.screen ? 'page' : undefined}
          onClick={() => onSelect(tab.screen)}
        >
          {tab.label}
        </button>
      ))}
      {/* 画面を切り替えるタブではなく、入力を始めるボタン。見た目を変える */}
      {adding ? (
        <button type="button" className="tab-add" onClick={onBack}>
          もどる
        </button>
      ) : (
        <button
          type="button"
          className="tab-add"
          aria-label="あとから入力"
          onClick={() => onSelect('add')}
        >
          あとから
          <br />
          入力
        </button>
      )}
    </nav>
  )
}
