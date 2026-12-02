import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { weekDates } from './records.ts'
import type { SubjectId } from './records.ts'
import { STORAGE_KEY, addRecord } from './storage.ts'

beforeEach(() => {
  // 時計を固定する（架空の日付。2026-01-15 は木曜日）
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 15, 18, 0))
})

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
})

function add(date: string, subject: SubjectId, minutes: number) {
  addRecord({ id: `${date}-${subject}`, subject, minutes, date, createdAt: new Date().toISOString() })
}

function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function openWeek() {
  render(<App />)
  press('1週間')
}

// 教科ごとの時間の行の文字（例: 算数30分）
function subjectRows() {
  const list = screen.getByRole('list', { name: '教科ごとの時間' })
  return within(list).getAllByRole('listitem').map((li) => li.textContent)
}

test('週は月曜から日曜まで。日曜はその前の月曜からの週に入る', () => {
  expect(weekDates('2026-01-12')[0]).toBe('2026-01-12')
  expect(weekDates('2026-01-18')[0]).toBe('2026-01-12')
  // 年をまたぐ週
  expect(weekDates('2026-01-01')).toEqual([
    '2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04',
  ])
})

test('今週の合計と教科別、前の週の合計が出る', () => {
  add('2026-01-04', 'kokugo', 99) // 前の前の週（日曜）
  add('2026-01-05', 'kokugo', 10) // 前の週の月曜
  add('2026-01-11', 'sansu', 15) // 前の週の日曜
  add('2026-01-12', 'sansu', 20) // 今週の月曜
  add('2026-01-15', 'sansu', 10)
  add('2026-01-15', 'rika', 5)
  openWeek()

  expect(screen.getByText(/今週/)).toHaveTextContent('今週 35分前の週 25分')
  expect(subjectRows()).toEqual(['国語0分', '算数30分', '英語0分', '理科5分', '社会0分'])
  expect(screen.getByRole('listitem', { name: '木曜日 15分' })).toBeInTheDocument()
})

test('教科のボタンには、教科の色（下の線・枠・塗り）が渡る。渡し忘れると、選んでも白いまま', () => {
  add('2026-01-12', 'sansu', 20)
  openWeek()
  const button = screen.getByRole('button', { name: '理科' })
  expect(button.style.getPropertyValue('--color')).toBe('#009e73')
  expect(button.style.getPropertyValue('--tint')).toBe('#e5f5f1')
  expect(button.style.borderBottomColor).not.toBe('')
})

test('教科を切り替えると、曜日ごとのグラフだけが変わる', () => {
  add('2026-01-12', 'sansu', 20)
  add('2026-01-15', 'rika', 5)
  openWeek()
  press('理科')

  expect(screen.getByRole('heading', { name: '曜日ごと（理科）' })).toBeInTheDocument()
  expect(screen.getByRole('listitem', { name: '月曜日 0分' })).toBeInTheDocument()
  expect(screen.getByRole('listitem', { name: '木曜日 5分' })).toBeInTheDocument()
  expect(subjectRows()[1]).toBe('算数20分')
})

test('開いたまま週が変わって画面に戻ると、新しい週になる', () => {
  add('2026-01-15', 'sansu', 20)
  openWeek()
  vi.setSystemTime(new Date(2026, 0, 19, 7, 0)) // 次の月曜
  act(() => {
    window.dispatchEvent(new Event('focus'))
  })
  expect(screen.getByText(/今週/)).toHaveTextContent('今週 0分前の週 20分')
})

test('画面に戻る操作が無くても、週が変わったあとの読み直しで新しい週になる', () => {
  openWeek()
  vi.setSystemTime(new Date(2026, 0, 19, 7, 0)) // 次の月曜
  add('2026-01-19', 'eigo', 30) // 別のタブで足した
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
  })
  expect(screen.getByText(/今週/)).toHaveTextContent('今週 30分')
})

test('別のタブで足した記録が、合計に入る', () => {
  openWeek()
  add('2026-01-15', 'eigo', 30)
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
  })
  expect(subjectRows()[2]).toBe('英語30分')
})

test('保存の中身が壊れているときは、0分と見せない', () => {
  localStorage.setItem(STORAGE_KEY, 'こわれた文字')
  openWeek()
  expect(screen.getByRole('alert')).toHaveTextContent('読みこめません')
  expect(screen.queryByText(/今週/)).not.toBeInTheDocument()
})
