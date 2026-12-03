import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { goalOrder } from './goals.ts'
import { loadDailyGoals, saveGoal, saveGoalSettings } from './storage.ts'

beforeEach(() => {
  // 時計を固定する（架空の日付）
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 10, 18, 0))
  // お題は「復習」になる
  vi.spyOn(Math, 'random').mockReturnValue(0)
  // 目標は「合計10分」「算数を10分」「復習のメモ」。1 月 10 日に決めて、今日は 15 日
  saveGoalSettings({ subjects: ['sansu'], minutes: [10] })
  saveGoal({ title: '大きい目標' })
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

function card() {
  return screen.getByRole('region', { name: '今日の目標' })
}

function addRecord(subject: string, minutes: string, memo = '', day?: string) {
  press(subject)
  press(minutes)
  if (day) press(day)
  fireEvent.change(screen.getByLabelText(/一言メモ/), { target: { value: memo } })
  press('記録する')
}

test('飛ばした目標は後ろに回る', () => {
  expect(goalOrder([])).toEqual([0, 1, 2])
  expect(goalOrder([0])).toEqual([1, 2, 0])
  expect(goalOrder([0, 1])).toEqual([2, 0, 1])
  expect(goalOrder([0, 0])).toEqual([1, 2, 0])
})

test('スキップは 2 回までで、開き直しても残る', () => {
  const { unmount } = render(<App />)
  expect(card()).toHaveTextContent('合計で10分')
  press('スキップ（残り2回）')
  expect(card()).toHaveTextContent('算数を10分')
  press('スキップ（残り1回）')
  expect(card()).toHaveTextContent('復習を一言メモ')
  expect(screen.getByRole('button', { name: 'スキップ（残り0回）' })).toBeDisabled()

  unmount()
  render(<App />)
  expect(card()).toHaveTextContent('復習を一言メモ')
  expect(loadDailyGoals()['2026-01-15'].skipped).toEqual([0, 1])
})

test('残りの目標が 1 つなら、スキップできない', () => {
  render(<App />)
  press('あとから入力')
  addRecord('算数', '10分')
  press('とじる')
  press('もどる')
  expect(screen.getByRole('button', { name: /スキップ/ })).toBeDisabled()
  expect(card()).toHaveTextContent('飛ばせないよ')
})

test('1 回の記録でできた目標を、まとめて 1 つのポップアップに出す', () => {
  render(<App />)
  press('あとから入力')
  addRecord('算数', '10分')

  const popup = screen.getByRole('dialog', { name: '目標ができた！' })
  expect(within(popup).getAllByRole('listitem')).toHaveLength(2)
  expect(popup).not.toHaveTextContent('3つともできた')
  press('とじる')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  // できている目標は、もう一度は知らせない
  addRecord('算数', '10分')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  addRecord('国語', '5分', 'ふりかえり')
  expect(screen.getByRole('dialog')).toHaveTextContent('3つともできた')
})

test('前の日の記録でできたら、日付を添えて知らせる', () => {
  render(<App />)
  press('あとから入力')
  addRecord('算数', '10分', '', 'きのう')
  expect(screen.getByRole('dialog')).toHaveTextContent('1月14日の目標')
})

test('目標を決める前の日の記録では、知らせない', () => {
  render(<App />)
  press('あとから入力')
  press('算数')
  press('10分')
  press('ほかの日')
  fireEvent.change(screen.getByLabelText('月'), { target: { value: '1' } })
  fireEvent.change(screen.getByLabelText('日'), { target: { value: '9' } })
  press('記録する')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('二度押ししても、スキップは 1 回分だけ使う', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'スキップ（残り2回）' }), { detail: 1 })
  fireEvent.click(screen.getByRole('button', { name: 'スキップ（残り1回）' }), { detail: 2 })
  expect(loadDailyGoals()['2026-01-15'].skipped).toEqual([0])
})

test('日ごとの目標が読めないときは、花が無いように見せない', () => {
  localStorage.setItem('study-log.daily-goals', 'こわれた中身')
  render(<App />)
  press('1週間')
  expect(screen.queryByText('この週にさいた花')).not.toBeInTheDocument()
  press('花畑')
  expect(screen.getByText('今は花畑を出せません。')).toBeInTheDocument()
})
