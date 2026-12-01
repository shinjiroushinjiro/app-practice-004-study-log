import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { createDailyGoal, judgeGoals } from './goals.ts'
import type { DailyGoal, GoalSettings } from './goals.ts'
import type { StudyRecord, SubjectId } from './records.ts'
import {
  DAILY_KEY,
  addRecord,
  loadDailyGoals,
  saveGoal,
  saveGoalSettings,
} from './storage.ts'

// 時計を固定する（架空の日付）
const TODAY = new Date(2026, 0, 15, 18, 0)

// 選びようが 1 つだけの設定（お題だけがランダム）
const SETTINGS: GoalSettings = { subjects: ['sansu'], minutes: [10] }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(TODAY)
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function record(subject: SubjectId, minutes: number, date: string, memo?: string): StudyRecord {
  return {
    id: crypto.randomUUID(),
    subject,
    minutes,
    date,
    createdAt: new Date().toISOString(),
    ...(memo && { memo }),
  }
}

function card() {
  return screen.getByRole('region', { name: '今日の目標' })
}

function start() {
  saveGoalSettings(SETTINGS)
  saveGoal({ title: '大きい目標' })
}

test('設定にある教科と時間から、目標を作る', () => {
  const settings: GoalSettings = { subjects: ['rika', 'shakai'], minutes: [15, 30] }
  expect(createDailyGoal(settings, () => 0)).toEqual({
    totalMinutes: 15,
    subject: 'rika',
    subjectMinutes: 15,
    memoTopic: 'review',
  })
  expect(createDailyGoal(settings, () => 0.99)).toEqual({
    totalMinutes: 30,
    subject: 'shakai',
    subjectMinutes: 30,
    memoTopic: 'preview',
  })
})

test('分は、その日の記録を足して判定する', () => {
  const goal: DailyGoal = {
    totalMinutes: 15,
    subject: 'sansu',
    subjectMinutes: 10,
    memoTopic: 'review',
  }
  const done = (records: StudyRecord[]) => judgeGoals(goal, records).map((g) => g.done)
  const date = '2026-01-15'

  expect(done([])).toEqual([false, false, false])
  expect(done([record('sansu', 5, date), record('kokugo', 10, date)])).toEqual([true, false, false])
  expect(done([record('sansu', 5, date), record('sansu', 5, date, 'メモ')])).toEqual([
    false,
    true,
    true,
  ])
})

test('大きい目標を決めるまで、今日の目標は出さない', () => {
  render(<App />)
  expect(screen.queryByRole('region', { name: '今日の目標' })).not.toBeInTheDocument()
  expect(localStorage.getItem(DAILY_KEY)).toBeNull()
})

test('大きい目標を決めると、今日の目標が出る', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: /目標を決める/ }))
  fireEvent.change(screen.getByLabelText(/大きい目標/), { target: { value: '漢字' } })
  fireEvent.click(screen.getByRole('button', { name: '決める' }))
  expect(card()).toHaveTextContent('残り3/3')
  expect(card()).toHaveTextContent('合計で5分勉強する')
})

test('記録すると自動で達成になり、次の目標を出す', () => {
  start()
  addRecord(record('kokugo', 10, '2026-01-15'))
  const { unmount } = render(<App />)
  expect(card()).toHaveTextContent('残り2/3')
  expect(card()).toHaveTextContent('算数を10分勉強する')
  unmount()

  addRecord(record('sansu', 10, '2026-01-15', 'できた'))
  render(<App />)
  expect(card()).toHaveTextContent('残り0/3')
  expect(card()).toHaveTextContent('3つともできた')
})

test('設定を変えても、保存した日の目標は変わらない', () => {
  start()
  render(<App />).unmount()
  const first = loadDailyGoals()['2026-01-15']

  saveGoalSettings({ subjects: ['eigo'], minutes: [30] })
  render(<App />)
  expect(loadDailyGoals()['2026-01-15']).toEqual(first)
  expect(card()).toHaveTextContent('合計で10分')
})

test('あとから入力した日の目標も作る。大きい目標を決めた日より前は作らない', () => {
  vi.setSystemTime(new Date(2026, 0, 10, 18, 0))
  start()
  vi.setSystemTime(TODAY)
  addRecord(record('sansu', 10, '2026-01-12'))
  addRecord(record('sansu', 10, '2026-01-09'))
  render(<App />)
  expect(Object.keys(loadDailyGoals()).sort()).toEqual(['2026-01-12', '2026-01-15'])
})

test('開いたまま日が変わると、次の日の目標になる', () => {
  start()
  addRecord(record('sansu', 10, '2026-01-15'))
  render(<App />)
  expect(card()).toHaveTextContent('残り1/3')

  act(() => {
    vi.setSystemTime(new Date(2026, 0, 16, 0, 0))
    vi.advanceTimersByTime(60_000)
  })
  expect(card()).toHaveTextContent('残り3/3')
  expect(loadDailyGoals()['2026-01-16']).toBeDefined()
})

test.each(['こわれた中身', '[]', '{"2026-01-15":{"totalMinutes":7}}'])(
  '日ごとの目標が壊れていたら（%s）、知らせて上書きしない',
  (broken) => {
    start()
    localStorage.setItem(DAILY_KEY, broken)
    render(<App />)
    expect(screen.getByRole('alert')).toHaveTextContent('今日の目標を読みこめませんでした')
    expect(screen.queryByRole('region', { name: '今日の目標' })).not.toBeInTheDocument()
    expect(localStorage.getItem(DAILY_KEY)).toBe(broken)
  },
)

function decideOnly(subject: string) {
  fireEvent.click(screen.getByRole('button', { name: '大きい目標' }))
  fireEvent.click(screen.getByRole('button', { name: /今日の目標の設定/ }))
  for (const name of ['算数', subject]) {
    fireEvent.click(screen.getByRole('checkbox', { name }))
  }
}

test('初日で何も達成していなければ、設定の変更で今日の目標を作り直す', () => {
  start()
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: /スキップ/ }))
  decideOnly('英語')
  expect(screen.getByText(/今日の目標から変わります/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '決める' }))
  expect(loadDailyGoals()['2026-01-15']).toMatchObject({ subject: 'eigo', skipped: [0] })
})

test('1 つでも達成していたら、今日の目標は変えない', () => {
  start()
  addRecord(record('kokugo', 10, '2026-01-15'))
  render(<App />)
  decideOnly('英語')
  expect(screen.getByText(/まだ目標が決まっていない日から/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '決める' }))
  expect(loadDailyGoals()['2026-01-15'].subject).toBe('sansu')
})

test('2 日目からは、今日の目標は変えない', () => {
  start()
  vi.setSystemTime(new Date(2026, 0, 16, 18, 0))
  render(<App />)
  decideOnly('英語')
  fireEvent.click(screen.getByRole('button', { name: '決める' }))
  expect(loadDailyGoals()['2026-01-16'].subject).toBe('sansu')
})
