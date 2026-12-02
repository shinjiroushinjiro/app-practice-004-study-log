import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import CharCounter from './CharCounter.tsx'
import { MAX_GOAL_LENGTH } from './goals.ts'
import { MAX_MEMO_LENGTH } from './records.ts'

test('何も書いていないときは、上限の数から始まる', () => {
  render(<CharCounter id="c" length={0} max={60} />)
  expect(screen.getByText('あと 60 文字')).toBeInTheDocument()
})

test('書いた分だけ減る', () => {
  render(<CharCounter id="c" length={18} max={60} />)
  expect(screen.getByText('あと 42 文字')).toBeInTheDocument()
})

test('0 になったら赤くして、理由を文字でも出す', () => {
  render(<CharCounter id="c" length={60} max={60} />)
  const counter = screen.getByText('あと 0 文字。これ以上は書けないよ')
  expect(counter).toHaveClass('full')
})

test('上限を超えた数が来ても、マイナスにならない', () => {
  render(<CharCounter id="c" length={65} max={60} />)
  expect(screen.getByText(/あと 0 文字/)).toBeInTheDocument()
})

test('上限は、一言メモが 60 文字、大きい目標が 50 文字', () => {
  expect(MAX_MEMO_LENGTH).toBe(60)
  expect(MAX_GOAL_LENGTH).toBe(50)
})
