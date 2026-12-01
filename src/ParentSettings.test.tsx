import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { settingsFor } from './goals.ts'
import {
  DISPLAY_KEY,
  addRecord,
  loadDailyGoals,
  loadDisplay,
  loadRecords,
  saveDisplay,
  saveGoal,
} from './storage.ts'

// 時計を固定する（架空の日付）
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 15, 18, 0))
})

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function press(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function check(name: string) {
  fireEvent.click(screen.getByRole('checkbox', { name }))
}

function openParents() {
  press('まとめの紙')
  press('保護者の方へ')
}

function addSansu() {
  addRecord({
    id: 'a',
    subject: 'sansu',
    minutes: 10,
    date: '2026-01-15',
    createdAt: new Date().toISOString(),
    memo: '架空のメモ',
  })
}

test('最初は 5 教科だけで、注意書きを出す', () => {
  render(<App />)
  openParents()
  expect(screen.getByText('保護者の方と一緒に操作してください。')).toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: '算数' })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'テスト' })).not.toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'その他' })).not.toBeChecked()
})

test('表示を切り替えると、入力のボタンに出る。開き直しても残る', () => {
  const { unmount } = render(<App />)
  openParents()
  check('テスト')
  check('社会')
  unmount()

  render(<App />)
  press('あとから入力')
  expect(screen.getByRole('button', { name: 'テスト' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '社会' })).not.toBeInTheDocument()
})

test('最後の 1 つは外せない', () => {
  saveDisplay({ visible: ['kokugo'], mathName: '算数' })
  render(<App />)
  openParents()
  expect(screen.getByRole('checkbox', { name: '国語' })).toBeDisabled()
})

test('非表示にしても記録は消えず、集計とまとめの紙に入る', () => {
  addSansu()
  saveDisplay({ visible: ['kokugo'], mathName: '算数' })
  render(<App />)
  press('まとめの紙')
  const bars = within(screen.getByRole('list', { name: '教科ごとの時間' }))
  expect(bars.getByText('算数')).toBeInTheDocument()
  expect(bars.getByText('10分')).toBeInTheDocument()
  expect(bars.queryByText('社会')).not.toBeInTheDocument()
  expect(loadRecords()).toHaveLength(1)
})

test('「数学」に切り替えると、名前だけが変わる', () => {
  addSansu()
  render(<App />)
  openParents()
  press('数学')
  expect(loadDisplay().mathName).toBe('数学')
  press('もどる')
  expect(screen.getByText(/1月15日 数学: 架空のメモ/)).toBeInTheDocument()
  expect(screen.queryByText('算数')).not.toBeInTheDocument()
  expect(loadRecords()[0].subject).toBe('sansu')
})

test('今日の目標の教科は、表示している項目から選ぶ', () => {
  const settings = { subjects: ['sansu', 'eigo'] as const, minutes: [5] }
  expect(settingsFor({ ...settings, subjects: [...settings.subjects] }, ['eigo']).subjects).toEqual([
    'eigo',
  ])
  expect(settingsFor({ ...settings, subjects: ['sansu'] }, ['test']).subjects).toEqual(['test'])

  saveDisplay({ visible: ['other'], mathName: '算数' })
  saveGoal({ title: '架空の目標' })
  render(<App />)
  expect(loadDailyGoals()['2026-01-15'].subject).toBe('other')
  expect(screen.getByRole('region', { name: '今日の目標' })).toBeInTheDocument()
})

test('表示の設定が壊れていたら、5 教科で表示し、上書きしない', () => {
  localStorage.setItem(DISPLAY_KEY, '{"visible":[],"mathName":"算数"}')
  saveGoal({ title: '架空の目標' })
  render(<App />)
  expect(screen.getByRole('alert')).toHaveTextContent('表示の設定を読みこめませんでした')
  expect(loadDailyGoals()).toEqual({})
  openParents()
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  expect(localStorage.getItem(DISPLAY_KEY)).toBe('{"visible":[],"mathName":"算数"}')
})

test('別のタブで表示の設定が変わったら、画面もそろう', () => {
  render(<App />)
  press('あとから入力')
  saveDisplay({ visible: ['test'], mathName: '算数' })
  act(() => {
    window.dispatchEvent(new Event('storage'))
  })
  expect(screen.getByRole('button', { name: 'テスト' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '国語' })).not.toBeInTheDocument()
})
