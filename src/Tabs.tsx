// 下のタブ。タブのある画面でだけ出す。
// 入力中の画面では出さない（日付の「今日」ボタンと、タブの「今日」を押しまちがえないため）。
import { TABS } from './screens.ts'
import type { Screen } from './screens.ts'

type Props = {
  current: Screen
  onSelect: (screen: Screen) => void
}

export default function Tabs({ current, onSelect }: Props) {
  if (!TABS.some((tab) => tab.screen === current)) return null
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
    </nav>
  )
}
