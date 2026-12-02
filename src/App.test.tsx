import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { STORAGE_KEY, addRecord, loadRecords } from './storage.ts'

beforeEach(() => {
  // 時計を固定する（架空の日付）
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 15, 18, 0))
})

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function openForm() {
  render(<App />)
  press('あとから入力')
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

// 「ほかの日」で年月日を打つ
function setDate(year: string, month: string, day: string) {
  press('ほかの日')
  type('年', year)
  type('月', month)
  type('日', day)
}

const OLD = {
  id: 'old',
  subject: 'rika',
  minutes: 20,
  date: '2026-01-15',
  createdAt: new Date(2026, 0, 15, 17, 0).toISOString(),
} as const

test('アプリの名前が見出しに出る', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: '勉強きろく' })).toBeInTheDocument()
})

test('教科と分を選ぶと記録でき、開き直しても残る', () => {
  openForm()
  expect(screen.getByRole('button', { name: '記録する' })).toBeDisabled()
  press('算数')
  press('10分')
  press('記録する')

  expect(loadRecords()).toMatchObject([{ subject: 'sansu', minutes: 10, date: '2026-01-15' }])
  expect(screen.getByRole('button', { name: '記録する' })).toBeDisabled()
  expect(screen.queryByText(/あとで記録/)).not.toBeInTheDocument()
})

test('「きのう」の記録には「あとで記録」と入力した日が付く', () => {
  openForm()
  press('国語')
  press('5分')
  press('きのう')
  press('記録する')
  expect(loadRecords()[0].date).toBe('2026-01-14')
  expect(screen.getByText('あとで記録（1月15日に入力）')).toBeInTheDocument()
})

test('無い日、未来の日、1 年より前の日は記録できない', () => {
  openForm()
  press('国語')
  press('5分')
  for (const [year, month, day, text] of [
    ['2025', '2', '30', 'その日はありません'],
    ['2026', '1', '16', 'まだ来ていない日'],
    ['2025', '1', '14', '1 年より前'],
  ]) {
    setDate(year, month, day)
    expect(screen.getByText(text, { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '記録する' })).toBeDisabled()
  }
})

test('「ほかの日」は今年が入っていて、全角でも打てる', () => {
  openForm()
  press('国語')
  press('5分')
  press('ほかの日')
  expect(screen.getByLabelText('年')).toHaveValue('2026')
  type('月', '１')
  type('日', '１０')
  press('記録する')
  expect(loadRecords()[0].date).toBe('2026-01-10')
})

test('「他」は時間と分を打ち、合わせて 1〜180 分', () => {
  openForm()
  press('英語')
  press('他')
  for (const [hours, minutes] of [['0', '0'], ['3', '1'], ['', '60'], ['1.5', ''], ['', 'あ'], ['', '']]) {
    type('時間', hours)
    type('分', minutes)
    expect(screen.getByRole('button', { name: '記録する' })).toBeDisabled()
  }
  type('時間', '１')
  type('分', '20')
  press('記録する')
  expect(loadRecords()[0].minutes).toBe(80)
})

test('確認で「はい」なら消え、「いいえ」なら残る', () => {
  addRecord(OLD)
  openForm()
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  press('1月15日 理科 20分を消す')
  expect(loadRecords()).toHaveLength(1)
  confirm.mockReturnValue(true)
  press('1月15日 理科 20分を消す')
  expect(loadRecords()).toHaveLength(0)
})

test('別のタブで足した記録を、上書きで消さない', () => {
  openForm()
  addRecord(OLD) // この画面が知らないうちに増える
  press('社会')
  press('15分')
  press('記録する')
  expect(loadRecords()).toHaveLength(2)
})

test('別のタブの変更が一覧に出る', () => {
  openForm()
  addRecord(OLD)
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
  })
  expect(screen.getByRole('button', { name: '1月15日 理科 20分を消す' })).toBeInTheDocument()
})

test('開いたまま日が変わったら、一度止めて日付を見直してもらう', () => {
  openForm()
  press('算数')
  press('10分')
  vi.setSystemTime(new Date(2026, 0, 16, 0, 1))
  press('記録する')
  expect(loadRecords()).toHaveLength(0)
  expect(screen.getByRole('status')).toHaveTextContent('日付が変わりました')
  press('記録する')
  expect(loadRecords()[0].date).toBe('2026-01-16')
})

test('日が変わった画面に戻ると、知らせて新しい今日になる', () => {
  openForm()
  press('算数')
  press('10分')
  vi.setSystemTime(new Date(2026, 0, 16, 7, 0))
  act(() => {
    window.dispatchEvent(new Event('focus'))
  })
  expect(screen.getByRole('status')).toHaveTextContent('日付が変わりました')
  expect(screen.getByText('1月16日の 算数 10分')).toBeInTheDocument()
})

test('「ほかの日」で打った日付は、日が変わっても置きかえない', () => {
  openForm()
  press('算数')
  press('10分')
  setDate('2026', '1', '15')
  vi.setSystemTime(new Date(2026, 0, 16, 7, 0))
  press('記録する')
  expect(loadRecords()[0].date).toBe('2026-01-15')
})

test('「きのう」のまま日が変わったら一度止めて、次は新しいきのうで保存する', () => {
  openForm()
  press('算数')
  press('10分')
  press('きのう')
  vi.setSystemTime(new Date(2026, 0, 16, 0, 1))
  press('記録する')
  expect(loadRecords()).toHaveLength(0)
  press('記録する')
  expect(loadRecords()[0].date).toBe('2026-01-15')
})

test('日が変わったあと、欄を選ぶと新しい今日を打てる', () => {
  openForm()
  press('算数')
  press('10分')
  press('ほかの日')
  vi.setSystemTime(new Date(2026, 0, 16, 0, 1))
  fireEvent.focus(screen.getByLabelText('月'))
  type('月', '1')
  type('日', '16')
  press('記録する')
  expect(loadRecords()[0].date).toBe('2026-01-16')
})

test('年がおかしいときは、年の欄を確かめるように知らせる', () => {
  vi.setSystemTime(new Date(2027, 0, 5, 18, 0))
  openForm()
  press('国語')
  press('5分')
  setDate('2027', '12', '28')
  expect(screen.getByText(/年の欄をたしかめてね/)).toBeInTheDocument()
  expect(screen.getByText('日付をたしかめてね。')).toBeInTheDocument()
  setDate('26', '1', '4')
  expect(screen.getByText(/年は 4 けた/)).toBeInTheDocument()
})

test('記録したあとは、日付が今日に戻る', () => {
  openForm()
  press('国語')
  press('5分')
  press('きのう')
  press('記録する')
  // 下のタブにも「今日」があるので、日付の欄の中を見る
  const dates = within(screen.getByRole('group', { name: '日付' }))
  expect(dates.getByRole('button', { name: '今日' })).toHaveAttribute('aria-pressed', 'true')
})

test('今年でない日付は年も出る', () => {
  openForm()
  press('国語')
  press('5分')
  setDate('2025', '12', '31')
  press('記録する')
  expect(screen.getByRole('button', { name: '2025年12月31日 国語 5分を消す' })).toBeInTheDocument()
})

test('保存されている中身が壊れていたら、知らせて入力を出さず、上書きしない', () => {
  localStorage.setItem(STORAGE_KEY, 'こわれた文字')
  openForm()
  expect(screen.getByRole('alert')).toHaveTextContent('読みこめません')
  expect(screen.queryByRole('button', { name: '記録する' })).not.toBeInTheDocument()
  expect(screen.queryByText('まだ記録はありません。')).not.toBeInTheDocument()
  expect(localStorage.getItem(STORAGE_KEY)).toBe('こわれた文字')
})

test('一覧は、入力が新しい順に 10 件まで', () => {
  for (let i = 1; i <= 11; i++) {
    addRecord({ ...OLD, id: String(i), minutes: i, createdAt: new Date(2026, 0, 15, 10, i).toISOString() })
  }
  openForm()
  const items = screen.getAllByRole('listitem')
  expect(items).toHaveLength(10)
  expect(items[0]).toHaveTextContent('11分')
  expect(items[9]).toHaveTextContent('理科 2分')
})

test('一言メモは前後の空白を取って保存し、一覧に出して、欄を空にする', () => {
  openForm()
  press('国語')
  press('5分')
  type('一言メモ（まとめの紙にのります）', '　漢字をもう一回 ')
  press('記録する')
  expect(loadRecords()[0].memo).toBe('漢字をもう一回')
  expect(screen.getByText('漢字をもう一回')).toBeInTheDocument()
  expect(screen.getByLabelText('一言メモ（まとめの紙にのります）')).toHaveValue('')
})

test('メモが空白だけなら、memo の項目を作らない', () => {
  openForm()
  press('国語')
  press('5分')
  type('一言メモ（まとめの紙にのります）', ' 　 ')
  press('記録する')
  expect(loadRecords()[0]).not.toHaveProperty('memo')
})

test('保存できなかったときは、打ったメモを残す', () => {
  openForm()
  press('国語')
  press('5分')
  type('一言メモ（まとめの紙にのります）', 'つぎは音読')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('いっぱい')
  })
  press('記録する')
  expect(screen.getByLabelText('一言メモ（まとめの紙にのります）')).toHaveValue('つぎは音読')
})

test('メモの欄で Enter を押しても記録せず、消す確認にはメモも出る', () => {
  openForm()
  press('国語')
  press('5分')
  const field = screen.getByLabelText('一言メモ（まとめの紙にのります）')
  // fireEvent は、preventDefault されると false を返す
  expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false)

  addRecord({ ...OLD, memo: 'てこの実験' })
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
  })
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  press('1月15日 理科 20分を消す')
  expect(confirm).toHaveBeenCalledWith(expect.stringContaining('メモ: てこの実験'))
})

test('下のタブに名前があり、画面を移ると見出しにフォーカスが移る（最初の表示では移らない）', () => {
  render(<App />)
  expect(screen.getByRole('navigation', { name: '画面の切り替え' })).toBeInTheDocument()
  expect(document.body).toHaveFocus()
  press('1週間')
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
})
