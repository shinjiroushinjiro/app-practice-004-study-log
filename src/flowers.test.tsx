import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { flowersOf } from './flowers.ts'
import type { DailyGoal } from './goals.ts'
import type { StudyRecord, SubjectId } from './records.ts'
import { saveGoal, saveGoalSettings } from './storage.ts'

beforeEach(() => {
  // 時計を固定する（架空の日付。2026-01-15 は木曜日）
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 15, 18, 0))
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const GOAL: DailyGoal = {
  totalMinutes: 10,
  subject: 'sansu',
  subjectMinutes: 10,
  memoTopic: 'review',
}

// order は入力した順
function record(order: number, subject: SubjectId, minutes: number, memo?: string): StudyRecord {
  return {
    id: String(order),
    subject,
    minutes,
    date: '2026-01-15',
    createdAt: `2026-01-15T0${order}:00:00.000Z`,
    ...(memo && { memo }),
  }
}

test('目標を達成させた記録の教科の花が咲く', () => {
  // 国語で合計の目標、その後の算数で算数の目標
  const records = [record(2, 'sansu', 10), record(1, 'kokugo', 10)]
  expect(flowersOf(GOAL, records)).toEqual(['kokugo', 'sansu'])
})

test('3 つそろうと、特別な花がもう 1 輪（1 日 4 輪まで）', () => {
  const records = [record(1, 'sansu', 10, 'メモ'), record(2, 'sansu', 10, 'もう一度')]
  expect(flowersOf(GOAL, records)).toEqual(['sansu', 'sansu', 'memo', 'special'])
})

test('目標が無い日や、できていないときは咲かない', () => {
  expect(flowersOf(undefined, [record(1, 'sansu', 10)])).toEqual([])
  expect(flowersOf(GOAL, [record(1, 'sansu', 5)])).toEqual([])
})

test('記録すると、ポップアップ、今日、1週間に花が出る。消すと減る', () => {
  saveGoalSettings({ subjects: ['sansu'], minutes: [10] })
  saveGoal({ title: '大きい目標' })
  render(<App />)
  const press = (name: string | RegExp) =>
    fireEvent.click(screen.getByRole('button', { name }))

  press('あとから入力')
  press('算数')
  press('10分')
  press('記録する')
  expect(within(screen.getByRole('dialog')).getAllByRole('img')).toHaveLength(2)
  press('とじる')

  press('もどる')
  const today = screen.getByRole('region', { name: '今日さいた花' })
  expect(within(today).getAllByRole('img', { name: '算数の花' })).toHaveLength(2)

  press('1週間')
  const thursday = screen.getByRole('listitem', { name: '木曜日の花' })
  expect(within(thursday).getAllByRole('img')).toHaveLength(2)

  press('今日')
  press('あとから入力')
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  press(/消す/)
  press('もどる')
  expect(screen.queryByRole('region', { name: '今日さいた花' })).not.toBeInTheDocument()
})
