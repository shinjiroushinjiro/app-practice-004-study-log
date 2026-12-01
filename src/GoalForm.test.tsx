import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { GOAL_KEY, loadGoal, saveGoal } from './storage.ts'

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

function press(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function typeTitle(value: string) {
  fireEvent.change(screen.getByLabelText(/大きい目標/), { target: { value } })
}

test('目標を決めると「今日」に出て、開き直しても残る', () => {
  const { unmount } = render(<App />)
  press(/目標を決める。ここを押してね/)
  expect(screen.getByRole('button', { name: '決める' })).toBeDisabled()

  typeTitle('  漢字をがんばる  ')
  press('5分ふやす')
  press('決める')

  expect(loadGoal()).toEqual({
    title: '漢字をがんばる',
    minutes: 10,
    subjects: ['kokugo', 'sansu', 'eigo', 'rika', 'shakai'],
    startDate: '2026-01-15',
  })
  unmount()
  render(<App />)
  expect(screen.getByRole('button', { name: '漢字をがんばる' })).toBeInTheDocument()
})

test('決め直しても、最初に決めた日は変わらない', () => {
  saveGoal({ title: '前の目標', minutes: 5, subjects: ['sansu'] })
  vi.setSystemTime(new Date(2026, 0, 20, 18, 0))
  render(<App />)
  press('前の目標')
  typeTitle('次の目標')
  press('決める')
  expect(loadGoal()).toMatchObject({ title: '次の目標', startDate: '2026-01-15' })
})

test('分は 5〜60 分の外に出ず、教科は 1 つ残る', () => {
  saveGoal({ title: '目標', minutes: 60, subjects: ['sansu'] })
  render(<App />)
  press('目標')
  expect(screen.getByRole('button', { name: '5分ふやす' })).toBeDisabled()
  expect(screen.getByRole('checkbox', { name: '算数' })).toBeDisabled()
})

test('「もどる」では保存しない', () => {
  render(<App />)
  press(/目標を決める/)
  typeTitle('書きかけ')
  press('もどる')
  expect(loadGoal()).toBeNull()
})

test('保存できなかったら、入力した画面のまま知らせる', () => {
  render(<App />)
  press(/目標を決める/)
  typeTitle('目標')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('いっぱい')
  })
  press('決める')
  expect(screen.getByRole('alert')).toHaveTextContent('保存できませんでした')
  expect(screen.getByLabelText(/大きい目標/)).toHaveValue('目標')
})

test('目標が壊れていても上書きせず、記録の入力は使える', () => {
  localStorage.setItem(GOAL_KEY, 'こわれた中身')
  render(<App />)
  expect(screen.getByRole('alert')).toHaveTextContent('目標を読みこめませんでした')
  expect(screen.queryByRole('button', { name: /目標を決める/ })).not.toBeInTheDocument()
  press('あとから入力')
  expect(screen.getByRole('button', { name: '記録する' })).toBeInTheDocument()
  expect(localStorage.getItem(GOAL_KEY)).toBe('こわれた中身')
})
