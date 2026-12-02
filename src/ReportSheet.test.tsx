import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import type { StudyRecord, SubjectId } from './records.ts'
import { DAILY_KEY, GOAL_KEY, STORAGE_KEY, addRecord, saveGoal } from './storage.ts'

// 時計を固定する（架空の日付。2026-01-15 は木曜日で、週は 12 日〜18 日）
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 15, 18, 0))
})

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

let nextId = 0
// entered は入力した日。書かなければ、勉強した日
function add(subject: SubjectId, minutes: number, date: string, memo?: string, entered = date) {
  const record: StudyRecord = {
    id: String(nextId++),
    subject,
    minutes,
    date,
    createdAt: new Date(`${entered}T12:00:00`).toISOString(),
    ...(memo && { memo }),
  }
  addRecord(record)
}

function open() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'まとめの紙' }))
}

test('今週の合計、教科ごとの時間、一言メモ、確認欄が出る', () => {
  saveGoal({ title: '架空の大きい目標' })
  add('sansu', 10, '2026-01-13', '分数ができた')
  add('kokugo', 15, '2026-01-12', 'あとから書いた', '2026-01-14')
  add('rika', 30, '2026-01-11', '前の週のメモ')
  open()

  expect(screen.getByText('1月12日〜1月18日')).toBeInTheDocument()
  expect(screen.getByText('架空の大きい目標')).toBeInTheDocument()
  expect(screen.getByText('25分')).toBeInTheDocument()
  expect(screen.getByText('うち、あとで記録 1件・15分')).toBeInTheDocument()

  const memos = within(screen.getByRole('list', { name: '一言メモ' })).getAllByRole('listitem')
  expect(memos.map((m) => m.textContent)).toEqual([
    '1月12日 国語: あとから書いた（あとで記録）',
    '1月13日 算数: 分数ができた',
  ])
  expect(screen.getByRole('heading', { name: '確認欄' })).toBeInTheDocument()
})

test('メモが多いときは、新しい 10 件と、残りの件数を出す', () => {
  for (let i = 0; i < 14; i++) add('sansu', 5, '2026-01-12', `メモ${i}`)
  open()
  const memos = within(screen.getByRole('list', { name: '一言メモ' })).getAllByRole('listitem')
  expect(memos).toHaveLength(10)
  expect(memos[9]).toHaveTextContent('メモ13')
  expect(screen.getByText('ほかに 4件あります。')).toBeInTheDocument()
})

test('確認欄の下に、手書きのメモ欄が出る（入力欄ではない）', () => {
  add('sansu', 10, '2026-01-13', '分数ができた')
  open()

  expect(screen.getByRole('heading', { name: '先生・おうちの人のメモ（手書き）' })).toBeInTheDocument()
  // 紙に書く欄なので、画面の入力欄は増えない
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
})

test('一言メモが少ない週は手書き欄が大きく、多い週は小さくなる', () => {
  add('sansu', 10, '2026-01-13', 'メモ0')
  const { container, unmount } = render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'まとめの紙' }))
  expect(container.querySelector('.report-lines')).not.toHaveClass('small')
  unmount()

  for (let i = 1; i < 6; i++) add('sansu', 5, '2026-01-12', `メモ${i}`)
  const second = render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'まとめの紙' }))
  expect(second.container.querySelector('.report-lines')).toHaveClass('small')
})

test('「印刷する」で印刷の画面を開く', () => {
  const print = vi.fn()
  vi.stubGlobal('print', print)
  open()
  fireEvent.click(screen.getByRole('button', { name: '印刷する' }))
  expect(print).toHaveBeenCalledOnce()
})

test('記録が読めないときは、紙を出さない', () => {
  localStorage.setItem(STORAGE_KEY, 'こわれた中身')
  open()
  expect(screen.queryByRole('button', { name: '印刷する' })).not.toBeInTheDocument()
  expect(screen.getByRole('alert')).toBeInTheDocument()
})

test('目標や花が読めないときは、紙にそう書く', () => {
  localStorage.setItem(GOAL_KEY, 'こわれた中身')
  localStorage.setItem(DAILY_KEY, 'こわれた中身')
  open()
  expect(screen.getByText('（読みこめませんでした）')).toBeInTheDocument()
  expect(screen.queryByText('（まだ決めていません）')).not.toBeInTheDocument()
  expect(screen.getByText('この週の花は、読みこめませんでした。')).toBeInTheDocument()
})

test('前の週に切り替えて、印刷できる', () => {
  add('sansu', 10, '2026-01-13', '今週のメモ')
  add('rika', 30, '2026-01-11', '前の週のメモ')
  open()
  fireEvent.click(screen.getByRole('button', { name: '前の週' }))

  expect(screen.getByText('1月5日〜1月11日')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '前の週の勉強' })).toBeInTheDocument()
  expect(screen.getByRole('list', { name: '一言メモ' })).toHaveTextContent('前の週のメモ')
  expect(screen.queryByText(/今週のメモ/)).not.toBeInTheDocument()
})
