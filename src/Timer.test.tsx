import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { elapsedSeconds, formatElapsed } from './timer.ts'
import { TIMER_KEY, loadRecords, loadTimer, saveDisplay, saveGoal } from './storage.ts'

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
  return screen.getByLabelText('分')
}

function start() {
  press('はかる')
}

// 止めた後の確認の欄で、教科を選ぶ
function choose(subject = '算数') {
  press(subject)
}

test('秒数と表示の形', () => {
  const timer = { startedAt: '2026-01-15T09:00:00.000Z' }
  expect(elapsedSeconds(timer, Date.parse('2026-01-15T09:01:30.900Z'))).toBe(90)
  expect(elapsedSeconds(timer, Date.parse('2026-01-15T08:00:00.000Z'))).toBe(0)
  expect(formatElapsed(309)).toBe('05:09')
  expect(formatElapsed(3723)).toBe('1:02:03')
})

test('教科を選ばずにはかり始め、止めた後に選ぶまで記録できない', () => {
  render(<App />)
  expect(area().queryByRole('button', { name: '算数' })).not.toBeInTheDocument()
  start()
  pass(5)
  press('おわる')
  expect(screen.getByText('教科をえらんでね。')).toBeInTheDocument()
  expect(area().getByRole('button', { name: '記録する' })).toBeDisabled()
  choose()
  expect(area().getByRole('button', { name: '記録する' })).toBeEnabled()
})

test('「おわる」を押すと見出しにフォーカスが移り、「はかるのを続ける」でも移る', () => {
  render(<App />)
  start()
  pass(5)
  expect(document.body).toHaveFocus()
  press('おわる')
  expect(screen.getByRole('heading', { name: 'はかった時間を記録' })).toHaveFocus()
  press('はかるのを続ける')
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
})

test('はかって、止めて、直してから記録する', () => {
  render(<App />)
  start()
  pass(12)
  expect(screen.getByRole('timer')).toHaveTextContent('12:00')
  press('おわる')
  pass(30) // 止めた後の時間は、数えない
  expect(minuteInput()).toHaveValue('12')

  choose('国語')
  fireEvent.change(minuteInput(), { target: { value: '10' } })
  fireEvent.change(screen.getByLabelText(/一言メモ/), { target: { value: ' できた ' } })
  press('記録する')

  expect(loadRecords()).toMatchObject([
    { subject: 'kokugo', minutes: 10, date: '2026-01-15', memo: 'できた' },
  ])
  expect(loadTimer()).toBeNull()
  expect(screen.getByRole('status')).toHaveTextContent('記録しました（1月15日 国語 10分）')
  expect(area().getByRole('button', { name: 'はかる' })).toBeInTheDocument()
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
  press('おわる')
  expect(screen.getByText(/止め忘れていたら/)).toBeInTheDocument()
  expect(minuteInput()).toHaveValue('')
  expect(area().getByRole('button', { name: '記録する' })).toBeDisabled()

  choose()
  fireEvent.change(minuteInput(), { target: { value: '２０' } })
  press('記録する')
  // はかり始めた日の記録になる
  expect(loadRecords()).toMatchObject([{ minutes: 20, date: '2026-01-15' }])
})

test('1分より短いときは、そのままでは記録できない', () => {
  render(<App />)
  start()
  press('おわる')
  expect(screen.getByText('1分より短い時間でした。')).toBeInTheDocument()
  expect(area().getByRole('button', { name: '記録する' })).toBeDisabled()
})

test('「記録しないで消す」は、確認してから消す', () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  render(<App />)
  start()
  press('おわる')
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
  press('おわる')
  choose()
  localStorage.removeItem(TIMER_KEY) // 別のタブで片付けた（知らせは届いていない）
  press('記録する')
  expect(loadRecords()).toEqual([])
  expect(screen.getByRole('status')).toHaveTextContent('別の画面で')
  expect(area().getByRole('button', { name: 'はかる' })).toBeInTheDocument()
})

test('保存できなかったら、直した内容を残す', () => {
  render(<App />)
  start()
  pass(5)
  press('おわる')
  choose()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('いっぱい')
  })
  press('記録する')
  expect(screen.getByRole('alert')).toHaveTextContent('保存できませんでした')
  expect(area().getByRole('button', { name: '5分' })).toHaveAttribute('aria-pressed', 'true')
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
  press('おわる')
  press('他')
  // preventDefault されると、fireEvent は false を返す
  expect(fireEvent.keyDown(minuteInput(), { key: 'Enter' })).toBe(false)
})

test('古い画面の「おわる」と「消す」は、別の計測に触れない', () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(<App />)
  start()
  press('おわる')
  // 別のタブで、次の計測が始まった（知らせは届いていない）
  const other = '{"startedAt":"2026-01-15T09:30:00.000Z"}'
  localStorage.setItem(TIMER_KEY, other)
  press('記録しないで消す')
  expect(localStorage.getItem(TIMER_KEY)).toBe(other)
  expect(screen.getByText('はかっています')).toBeInTheDocument()
})

test('記録できて片付けに失敗したら、そう知らせて、もう一度押すと片付く', () => {
  render(<App />)
  start()
  pass(5)
  press('おわる')
  choose()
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

test('一時停止の間は数えない。つづきをはかると、続きから', () => {
  const { unmount } = render(<App />)
  start()
  pass(5)
  press('一時停止')
  pass(10)
  expect(screen.getByRole('timer')).toHaveTextContent('05:00')

  // 閉じて開き直しても、一時停止のまま
  unmount()
  render(<App />)
  expect(screen.getByText('一時停止中')).toBeInTheDocument()
  press('つづきをはかる')
  pass(3)
  expect(screen.getByRole('timer')).toHaveTextContent('08:00')
  press('おわる')
  expect(minuteInput()).toHaveValue('8')
})

test('一時停止中におわると、止めた時点までの時間になる', () => {
  render(<App />)
  start()
  pass(5)
  press('一時停止')
  pass(60)
  press('おわる')
  expect(area().getByRole('button', { name: '5分' })).toHaveAttribute('aria-pressed', 'true')
})

test('二度押しでは、一時停止や再開にならない', () => {
  render(<App />)
  start()
  press('一時停止') // 「はかる」の 2 回目が当たった場合
  expect(screen.getByText('はかっています')).toBeInTheDocument()

  pass(1)
  press('一時停止')
  press('つづきをはかる')
  expect(screen.getByText('一時停止中')).toBeInTheDocument()
})

test('日をまたいだ計測は、はかり始めた日の目標の教科を選べる', () => {
  saveDisplay({ visible: ['shakai'], mathName: '算数' })
  saveGoal({ title: '架空の目標' })
  render(<App />).unmount() // 1 日目の目標が「社会」になる
  saveDisplay({ visible: ['kokugo'], mathName: '算数' })
  const { unmount } = render(<App />)
  start()
  unmount()
  vi.setSystemTime(new Date(2026, 0, 16, 0, 10))
  render(<App />)
  press('おわる')
  expect(area().getByRole('button', { name: '社会' })).toBeInTheDocument()
})

test('「あとから入力」の「もどる」は、開く前の画面へ', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: '花畑' }))
  fireEvent.click(screen.getByRole('button', { name: 'あとから入力' }))
  fireEvent.click(screen.getByRole('button', { name: 'もどる' }))
  expect(screen.getByRole('heading', { name: '花畑' })).toBeInTheDocument()
})

test('「はかるのを続ける」は、時間を消さずに戻る。止めていた間は数えない', () => {
  render(<App />)
  start()
  pass(5)
  press('おわる')
  pass(10)
  press('はかるのを続ける')
  expect(screen.getByRole('timer')).toHaveTextContent('05:00')
  pass(3)
  press('おわる')
  expect(minuteInput()).toHaveValue('8')
  expect(loadRecords()).toEqual([])
})

test('別のタブで続けた計測は、古い画面の「記録する」「消す」で消えない', () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(<App />)
  start()
  pass(5)
  press('おわる')
  choose()
  // 別のタブで「はかるのを続ける」を押した（知らせは届いていない）
  const { startedAt } = loadTimer()!
  const running = JSON.stringify({ startedAt })
  localStorage.setItem(TIMER_KEY, running)
  press('記録する')
  expect(loadRecords()).toEqual([])
  expect(localStorage.getItem(TIMER_KEY)).toBe(running)
  expect(screen.getByRole('status')).toHaveTextContent('続きをはかりました')

  press('おわる')
  localStorage.setItem(TIMER_KEY, running)
  press('記録しないで消す')
  expect(localStorage.getItem(TIMER_KEY)).toBe(running)
})

test('記録済みの時間を「続ける」と、知らせて片付ける', () => {
  render(<App />)
  start()
  pass(5)
  press('おわる')
  choose()
  const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
    throw new Error('消せない')
  })
  press('記録する')
  remove.mockRestore()
  press('はかるのを続ける')
  expect(screen.getByRole('status')).toHaveTextContent('もう記録できています')
  expect(loadTimer()).toBeNull()
  expect(loadRecords()).toHaveLength(1)
})

test('「あとから入力」を二度押ししても、すぐには戻らない', () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'あとから入力' }), { detail: 1 })
  fireEvent.click(screen.getByRole('button', { name: 'もどる' }), { detail: 2 })
  expect(screen.getByRole('heading', { name: 'あとから入力' })).toBeInTheDocument()
})
