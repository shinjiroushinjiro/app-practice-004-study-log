import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import Garden from './Garden.tsx'
import { allFlowers, flowerSpots, scenery, treeStage } from './garden.ts'
import type { DailyGoal, DailyGoals } from './goals.ts'
import type { StudyRecord } from './records.ts'

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
})

const GOAL: DailyGoal = {
  totalMinutes: 10,
  subject: 'sansu',
  subjectMinutes: 10,
  memoTopic: 'review',
}

// 架空の記録
function record(date: string): StudyRecord {
  return { id: date, subject: 'sansu', minutes: 10, date, createdAt: `${date}T09:00:00.000Z` }
}

// その日付の記録と目標を count 日分
function days(count: number) {
  const dates = Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
  )
  const goals: DailyGoals = Object.fromEntries(dates.map((d) => [d, GOAL]))
  return { goals, records: dates.map(record) }
}

test('通算の花は、古い日から順に並ぶ', () => {
  const goals = { '2026-01-02': GOAL, '2026-01-01': GOAL }
  const records = [record('2026-01-02'), { ...record('2026-01-01'), memo: 'メモ' }]
  expect(allFlowers(goals, records)).toEqual(['sansu', 'sansu', 'memo', 'special', 'sansu', 'sansu'])
})

// 2026-01-05 は月曜日
test('3 日以上記録した週が終わると、木が大きくなる', () => {
  const week = ['2026-01-05', '2026-01-06', '2026-01-07'].map(record)
  expect(treeStage(week, '2026-01-11')).toBe(0) // まだ同じ週
  expect(treeStage(week, '2026-01-12')).toBe(1)
  expect(treeStage(week.slice(0, 2), '2026-01-12')).toBe(0)
  // 同じ日に何回記録しても、1 日
  expect(treeStage([week[0], week[0], week[0]], '2026-01-12')).toBe(0)
})

test('木は 4 段階より大きくならない', () => {
  expect(treeStage(days(60).records, '2026-04-01')).toBe(3)
})

test('花の数で景色が変わる', () => {
  expect(scenery(0)).toMatchObject({ grass: 'none', sky: 'none', backTrees: 0 })
  expect(scenery(9)).toMatchObject({ grass: 'patch', sky: 'none' })
  expect(scenery(10)).toMatchObject({ grass: 'all', sky: 'overcast', backTrees: 4 })
  expect(scenery(20)).toMatchObject({ sky: 'blue', backTrees: 9, sun: false })
  expect(scenery(50)).toMatchObject({ sun: true, secondRow: true, frontTrees: false })
  expect(scenery(100)).toMatchObject({ clouds: 1, frontTrees: true })
})

test('花の場所は中心から外へ広がり、絵の中に収まる', () => {
  expect(flowerSpots(0)).toEqual([])
  const spots = flowerSpots(300)
  expect(spots[0]).toMatchObject({ x: 180, y: 300 })
  for (const { x, y } of spots) {
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x).toBeLessThanOrEqual(360)
    expect(y).toBeGreaterThan(120)
    expect(y).toBeLessThanOrEqual(480)
  }
})

test('花の数だけ花を描き、回数と日数を出す', () => {
  const { goals, records } = days(6)
  const { container } = render(<Garden goals={goals} records={records} today="2026-01-20" />)
  expect(container.querySelectorAll('.garden-flower')).toHaveLength(12)
  expect(screen.getByRole('img')).toHaveAccessibleName(/花が12輪/)
  expect(screen.getByText('目標ができた回数 12回・記録した日 6日')).toBeInTheDocument()
})

test('木は、丸い木・ツリーの形・実のなる木が混ざり、実のない木もある', () => {
  const { goals, records } = days(60) // 花が多く、木が大きく育つ（段階 3）
  const { container } = render(<Garden goals={goals} records={records} today="2026-04-01" />)
  const trees = [...container.querySelectorAll('.tree')]
  expect(trees.length).toBeGreaterThan(10)

  const pine = trees.filter((t) => t.querySelector('polygon'))
  const fruit = trees.filter((t) => t.querySelector('circle[r="3.5"]'))
  expect(pine.length).toBeGreaterThan(0) // ツリーの形がある
  expect(fruit.length).toBeGreaterThan(0) // 実のなる木がある
  expect(trees.length - fruit.length).toBeGreaterThan(fruit.length) // 実のない木のほうが多い
})

test('下のタブから花畑を開ける。花が無いときは、そう伝える', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: '花畑' }))
  expect(screen.getByRole('img', { name: '花畑。花が0輪' })).toBeInTheDocument()
  expect(screen.getByText('目標ができると、花がさくよ。')).toBeInTheDocument()
})
