import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('アプリの名前が見出しに出る', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: '勉強きろく' })).toBeInTheDocument()
})
