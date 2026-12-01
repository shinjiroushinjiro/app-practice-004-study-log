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

// 画面の一番上に出す見出し。アプリの名前は「今日」だけ
export const TITLES: Record<Screen, string> = {
  today: '勉強きろく',
  add: 'あとから入力',
  week: '1週間の記録',
  report: 'まとめの紙',
  garden: '花畑',
  goal: '目標を決める',
  'goal-settings': '今日の目標の設定',
  parents: '保護者の方へ',
}
