import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import ErrorBoundary from './ErrorBoundary.tsx'

function Broken(): never {
  throw new Error('テスト用のエラー')
}

test('描く途中で例外が出ても、知らせと読み込み直すボタンを出す', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>,
  )
  expect(screen.getByRole('alert')).toHaveTextContent('記録は消えていないよ')
  expect(screen.getByRole('button', { name: '読み込み直す' })).toBeInTheDocument()
})

test('例外が無いときは、そのまま中身を出す', () => {
  render(
    <ErrorBoundary>
      <p>ふつうの画面</p>
    </ErrorBoundary>,
  )
  expect(screen.getByText('ふつうの画面')).toBeInTheDocument()
})
