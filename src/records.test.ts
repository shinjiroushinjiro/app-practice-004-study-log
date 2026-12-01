import { expect, test } from 'vitest'
import { dayLabel } from './records.ts'

// 日付はすべて架空
test('月曜は「月/日」、ほかの日は日だけ', () => {
  expect(dayLabel('2026-01-12', true)).toBe('1/12')
  expect(dayLabel('2026-01-13', false)).toBe('13')
})

test('毎月 1 日は、月曜でなくても「月/日」', () => {
  expect(dayLabel('2026-12-01', false)).toBe('12/1')
  expect(dayLabel('2026-02-01', false)).toBe('2/1')
})
