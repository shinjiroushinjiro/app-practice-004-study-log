import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { elapsedSeconds, formatElapsed } from './timer.ts'
import { TIMER_KEY, loadRecords, loadTimer } from './storage.ts'

// 時計を固定する（架空の日付）
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(new Date(2026, 0, 15, 18, 0))
})

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function area() {
  return within(screen.getByRole('region', { name: '時間をはかる' }))
}

function press(name: string | RegExp) {
  fireEvent.click(area().getByRole('button', { name }))
}

function pass(minutes: number) {
  act(() => {
    vi.advanceTimersByTime(minutes * 60_000)
  })
}

function minuteInput() {
  return screen.getByLabelText(/勉強した分/)
}

function start(subject = '算数') {
  press(subject)
  press('はかる')
}

test('秒数と表示の形', () => {
  const timer = { subject: 'sansu', startedAt: '2026-01-15T09:00:00.000Z' } as const
  expect(elapsedSeconds(timer, Date.parse('2026-01-15T09:01:30.900Z'))).toBe(90)
  expect(elapsedSeconds(timer, Date.parse('2026-01-15T08:00:00.000Z'))).toBe(0)
  expect(formatElapsed(309)).toBe('05:09')
  expect(formatElapsed(3723)).toBe('1:02:03')
})

test('教科を選ぶまで、はかれない', () => {
  render(<App />)
  expect(area().getByRole('button', { name: '教科をえらぶと、はかれるよ' })).toBeDisabled()
})

test('はかって、止めて、直してから記録する', () => {
  render(<App />)
  start()
  pass(12)
  expect(screen.getByRole('timer')).toHaveTextContent('12:00')
  press('とめる')
  pass(30) // 止めた後の時間は、数えない
  expect(minuteInput()).toHaveValue('12')

  press('国語')
  fireEvent.change(minuteInput(), { target: { value: '10' } })
  fireEvent.change(screen.getByLabelText(/一言メモ/), { target: { value: ' できた ' } })
  press('記録する')

  expect(loadRecords()).toMatchObject([
    { subject: 'kokugo', minutes: 10, date: '2026-01-15', memo: 'できた' },
  ])
  expect(loadTimer()).toBeNull()
  expect(screen.getByRole('status')).toHaveTextContent('記録しました（1月15日 国語 10分）')
  expect(area().getByRole('button', { name: /はかれるよ/ })).toBeInTheDocument()
})

test('画面を閉じても、時間が分かる', () => {
  const { unmount } = render(<App />)
  start()
  unmount()
  vi.setSystemTime(new Date(2026, 0, 15, 18, 25))
  render(<App />)
  expect(screen.getByRole('timer')).toHaveTextContent('25:00')
})

test('止め忘れて長くなったら、知らせて分を入れ直してもらう', () => {
  const { unmount } = render(<App />)
  start()
  unmount()
  vi.setSystemTime(new Date(2026, 0, 16, 7, 0))
  render(<App />)
  press('とめる')
  expect(screen.getByText(/止め忘れていたら/)).toBeInTheDocument()
  expect(minuteInput()).toHaveValue('')
  expect(area().getByRole('button', { name: '記録する' })).toBeDisabled()

  fireEvent.change(minuteInput(), { target: { value: '２０' } })
  press('記録する')
  // はかり始めた日の記録になる
  expect(loadRecords()).toMatchObject([{ minutes: 20, date: '2026-01-15' }])
})

test('1分より短いときは、そのままでは記録できない', () => {
  render(<App />)
  start()
  press('とめる')
  expect(screen.getByText('1分より短い時間でした。')).toBeInTheDocument()
  expect(area().getByRole('button', { name: '記録する' })).toBeDisabled()
})

test('「記録しないで消す」は、確認してから消す', () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  render(<App />)
  start()
  press('とめる')
  press('記録しないで消す')
  expect(loadTimer()).not.toBeNull()

  confirm.mockReturnValue(true)
  press('記録しないで消す')
  expect(loadTimer()).toBeNull()
  expect(loadRecords()).toEqual([])
})

test('別のタブで先に記録していたら、2 回は記録しない', () => {
  render(<App />)
  start()
  pass(5)
  press('とめる')
  localStorage.removeItem(TIMER_KEY) // 別のタブで片付けた（知らせは届いていない）
  press('記録する')
  expect(loadRecords()).toEqual([])
  expect(screen.getByRole('status')).toHaveTextContent('別の画面で')
  expect(area().getByRole('button', { name: /はかれるよ/ })).toBeInTheDocument()
})

test('保存できなかったら、直した内容を残す', () => {
  render(<App />)
  start()
  pass(5)
  press('とめる')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('いっぱい')
  })
  press('記録する')
  expect(screen.getByRole('alert')).toHaveTextContent('保存できませんでした')
  expect(minuteInput()).toHaveValue('5')
  expect(loadTimer()).not.toBeNull()
})

test('計測の保存が壊れていたら、知らせて上書きしない', () => {
  localStorage.setItem(TIMER_KEY, 'こわれた中身')
  render(<App />)
  expect(screen.getByRole('alert')).toHaveTextContent('はかっている時間を読みこめませんでした')
  expect(screen.queryByRole('region', { name: '時間をはかる' })).not.toBeInTheDocument()
  expect(localStorage.getItem(TIMER_KEY)).toBe('こわれた中身')
})

test('分の欄で Enter を押しても、記録しない', () => {
  render(<App />)
  start()
  pass(5)
  press('とめる')
  // preventDefault されると、fireEvent は false を返す
  expect(fireEvent.keyDown(minuteInput(), { key: 'Enter' })).toBe(false)
})

test('古い画面の「とめる」と「消す」は、別の計測に触れない', () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(<App />)
  start()
  press('とめる')
  // 別のタブで、次の計測が始まった（知らせは届いていない）
  const other = '{"subject":"rika","startedAt":"2026-01-15T09:30:00.000Z"}'
  localStorage.setItem(TIMER_KEY, other)
  press('記録しないで消す')
  expect(localStorage.getItem(TIMER_KEY)).toBe(other)
  expect(screen.getByText('理科をはかっています')).toBeInTheDocument()
})

test('記録できて片付けに失敗したら、そう知らせて、もう一度押すと片付く', () => {
  render(<App />)
  start()
  pass(5)
  press('とめる')
  const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
    throw new Error('消せない')
  })
  press('記録する')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('記録はできました')

  remove.mockRestore()
  press('記録する')
  expect(loadRecords()).toHaveLength(1)
  expect(loadTimer()).toBeNull()
})
