import { act, fireEvent, render, screen } from '@testing-library/react'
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

function setDate(value: string) {
  fireEvent.change(screen.getByLabelText('日付'), { target: { value } })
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
  expect(screen.queryByText('あとで記録')).not.toBeInTheDocument()
})

test('前の日付の記録には「あとで記録」が付く', () => {
  openForm()
  press('国語')
  press('5分')
  setDate('2026-01-14')
  press('記録する')
  expect(screen.getByText('あとで記録')).toBeInTheDocument()
})

test('未来の日付は記録できない', () => {
  openForm()
  press('国語')
  press('5分')
  setDate('2026-01-16')
  expect(screen.getByRole('button', { name: '記録する' })).toBeDisabled()
})

test('「他」は 1〜180 の整数だけ（全角も使える）', () => {
  openForm()
  press('英語')
  press('他')
  const input = screen.getByLabelText('何分？（1〜180）')
  for (const bad of ['0', '181', '1.5', 'あ']) {
    fireEvent.change(input, { target: { value: bad } })
    expect(screen.getByRole('button', { name: '記録する' })).toBeDisabled()
  }
  fireEvent.change(input, { target: { value: '４５' } })
  press('記録する')
  expect(loadRecords()[0].minutes).toBe(45)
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

test('日が変わった画面に戻ると、新しい今日を選べる', () => {
  openForm()
  press('算数')
  press('10分')
  vi.setSystemTime(new Date(2026, 0, 16, 7, 0))
  act(() => {
    window.dispatchEvent(new Event('focus'))
  })
  expect(screen.getByLabelText('日付')).toHaveValue('2026-01-16')
  expect(screen.getByLabelText('日付')).toHaveAttribute('max', '2026-01-16')
})

test('日が変わったあとに選んだ「きのう」は、そのまま保存する', () => {
  openForm()
  press('算数')
  press('10分')
  vi.setSystemTime(new Date(2026, 0, 16, 7, 0))
  setDate('2026-01-14')
  setDate('2026-01-15')
  press('記録する')
  expect(loadRecords()[0].date).toBe('2026-01-15')
})

test('記録したあとは、日付が今日に戻る', () => {
  openForm()
  press('国語')
  press('5分')
  setDate('2026-01-14')
  press('記録する')
  expect(screen.getByLabelText('日付')).toHaveValue('2026-01-15')
})

test('1 年より前は記録できず、今年でない日付は年も出る', () => {
  openForm()
  press('国語')
  press('5分')
  setDate('0026-01-15')
  expect(screen.getByRole('button', { name: '記録する' })).toBeDisabled()
  setDate('2025-12-31')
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
