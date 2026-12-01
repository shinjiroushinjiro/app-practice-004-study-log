import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { DEFAULT_GOAL_SETTINGS } from './goals.ts'
import { SETTINGS_KEY, loadGoalSettings, saveGoal } from './storage.ts'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

function press(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function check(name: string) {
  fireEvent.click(screen.getByRole('checkbox', { name }))
}

function openSettings() {
  press(/目標を決める/)
  press(/今日の目標の設定/)
}

test('最初は教科が全部と、5分と10分にチェックが付いている', () => {
  render(<App />)
  openSettings()
  for (const name of ['国語', '算数', '英語', '理科', '社会', '5分', '10分']) {
    expect(screen.getByRole('checkbox', { name })).toBeChecked()
  }
  expect(screen.getByRole('checkbox', { name: '15分' })).not.toBeChecked()
  expect(screen.getByRole('checkbox', { name: '30分' })).not.toBeChecked()
})

test('決めると画面の並び順で保存し、開き直しても残る', () => {
  const { unmount } = render(<App />)
  openSettings()
  check('国語')
  check('国語') // 外してから付け直しても、順番は変わらない
  check('社会')
  check('30分')
  press('決める')

  expect(screen.getByRole('status')).toHaveTextContent('設定を決めました')
  expect(loadGoalSettings()).toEqual({
    subjects: ['kokugo', 'sansu', 'eigo', 'rika'],
    minutes: [5, 10, 30],
  })

  unmount()
  render(<App />)
  openSettings()
  expect(screen.getByRole('checkbox', { name: '社会' })).not.toBeChecked()
  expect(screen.getByRole('checkbox', { name: '30分' })).toBeChecked()
})

test('教科か時間が 1 つも無いと、知らせて決められない', () => {
  render(<App />)
  openSettings()
  check('5分')
  check('10分')
  expect(screen.getByText('時間を 1 つ以上えらんでね。')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '決める' })).toBeDisabled()

  for (const name of ['国語', '算数', '英語', '理科', '社会']) check(name)
  expect(screen.getByText('教科と時間を 1 つ以上えらんでね。')).toBeInTheDocument()
})

test('「もどる」では保存しない', () => {
  render(<App />)
  openSettings()
  check('国語')
  press('もどる')
  expect(loadGoalSettings()).toEqual(DEFAULT_GOAL_SETTINGS)
})

test('大きい目標が書きかけの間は、設定を開けない', () => {
  saveGoal({ title: '前の目標' })
  render(<App />)
  press('前の目標')
  const input = screen.getByLabelText(/大きい目標/)

  fireEvent.change(input, { target: { value: '書きかけ' } })
  expect(screen.getByRole('button', { name: /今日の目標の設定/ })).toBeDisabled()
  expect(screen.getByText(/先に「決める」を押してね/)).toBeInTheDocument()

  fireEvent.change(input, { target: { value: '前の目標' } })
  expect(screen.getByRole('button', { name: /今日の目標の設定/ })).toBeEnabled()
})

test('保存できなかったら、選んだ画面のまま知らせる', () => {
  render(<App />)
  openSettings()
  check('国語')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('いっぱい')
  })
  press('決める')
  expect(screen.getByRole('alert')).toHaveTextContent('保存できませんでした')
  expect(screen.getByRole('checkbox', { name: '国語' })).not.toBeChecked()
})

test.each([
  'こわれた中身',
  '{"subjects":[],"minutes":[5]}',
  '{"subjects":["kokugo"],"minutes":[7]}',
])('設定が壊れていたら（%s）、知らせて上書きしない', (broken) => {
  localStorage.setItem(SETTINGS_KEY, broken)
  render(<App />)
  expect(screen.getByRole('alert')).toHaveTextContent('設定を読みこめませんでした')
  openSettings()
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  expect(localStorage.getItem(SETTINGS_KEY)).toBe(broken)
})

test('変えて決めていないと、知らせる', () => {
  render(<App />)
  openSettings()
  expect(screen.queryByText(/押すまで、変わりません/)).not.toBeInTheDocument()
  check('国語')
  expect(screen.getByText(/押すまで、変わりません/)).toBeInTheDocument()
  check('国語')
  expect(screen.queryByText(/押すまで、変わりません/)).not.toBeInTheDocument()
})

test('別のタブで設定が変わったら、画面も新しい内容になる', () => {
  render(<App />)
  openSettings()
  localStorage.setItem(SETTINGS_KEY, '{"subjects":["eigo"],"minutes":[30]}')
  act(() => {
    window.dispatchEvent(new Event('storage'))
  })
  expect(screen.getByRole('checkbox', { name: '国語' })).not.toBeChecked()
  expect(screen.getByRole('checkbox', { name: '30分' })).toBeChecked()
})

test('保存の失敗の知らせは、画面を移ると消える', () => {
  render(<App />)
  openSettings()
  check('国語')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('いっぱい')
  })
  press('決める')
  expect(screen.getByRole('alert')).toBeInTheDocument()
  press('もどる')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
