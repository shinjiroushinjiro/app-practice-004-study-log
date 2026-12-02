import { expect, test } from 'vitest'
import { SAVE_ERROR, clearSaveError } from './loaders.ts'

test('「保存できませんでした」だけを消す', () => {
  expect(clearSaveError({ records: [], error: SAVE_ERROR })).toEqual({ records: [], error: '' })
})

test('読み込みの知らせは消さない（同じ物を返す）', () => {
  const loadError = { records: [], error: '記録を読みこめませんでした。' }
  expect(clearSaveError(loadError)).toBe(loadError)
})

test('知らせが無いときも、同じ物を返す', () => {
  const none = { records: [], error: '' }
  expect(clearSaveError(none)).toBe(none)
})
