// 画面の名前の一覧。
export type Screen =
  | 'today'
  | 'add'
  | 'week'
  | 'report'
  | 'garden'
  | 'goal'
  | 'goal-settings'
  | 'parents'

// 下のタブ。「花畑」は一番右
export const TABS: { screen: Screen; label: string }[] = [
  { screen: 'today', label: '今日' },
  { screen: 'week', label: '1週間' },
  { screen: 'report', label: 'まとめの紙' },
  { screen: 'garden', label: '花畑' },
]
