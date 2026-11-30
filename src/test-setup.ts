import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// テストが 1 つ終わるごとに、画面を片付ける
afterEach(() => {
  cleanup()
})
