import { afterEach, expect, test, vi } from 'vitest'
import { dayLabel, newId } from './records.ts'

afterEach(() => vi.unstubAllGlobals())

test('randomUUID が使えない（http）ときも、別の ID が作れる', () => {
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
  const a = newId()
  expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  expect(newId()).not.toBe(a)
})

// 日付はすべて架空
test('月曜は「月/日」、ほかの日は日だけ', () => {
  expect(dayLabel('2026-01-12', true)).toBe('1/12')
  expect(dayLabel('2026-01-13', false)).toBe('13')
})

test('毎月 1 日は、月曜でなくても「月/日」', () => {
  expect(dayLabel('2026-12-01', false)).toBe('12/1')
  expect(dayLabel('2026-02-01', false)).toBe('2/1')
})
