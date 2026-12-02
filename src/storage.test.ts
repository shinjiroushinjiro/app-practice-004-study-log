import { beforeEach, expect, test } from 'vitest'
import { isDateString } from './records.ts'
import { STORAGE_KEY, loadRecords } from './storage.ts'

beforeEach(() => localStorage.clear())

const good = { id: 'a', subject: 'sansu', minutes: 30, date: '2026-01-15', createdAt: '2026-01-15T01:00:00.000Z' }

function store(...records: object[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
}

test('正しい記録は読める', () => {
  store(good)
  expect(loadRecords()).toHaveLength(1)
})

test.each([
  ['0 分', { minutes: 0 }],
  ['マイナス', { minutes: -5 }],
  ['小数', { minutes: 0.5 }],
  ['180 分より長い', { minutes: 181 }],
  ['日付の形がちがう', { date: 'constructor' }],
  ['無い日', { date: '2026-02-30' }],
  ['0 をつけていない日', { date: '2026-1-5' }],
])('手で書き換えた記録（%s）は、読めないものとして扱う', (_name, change) => {
  store({ ...good, ...change })
  expect(() => loadRecords()).toThrow()
})

test('同じ id の記録が 2 件あると、読めないものとして扱う', () => {
  store(good, { ...good, minutes: 10 })
  expect(() => loadRecords()).toThrow()
})

test('isDateString: 実在する日だけ true', () => {
  expect(isDateString('2024-02-29')).toBe(true)
  expect(isDateString('2026-02-29')).toBe(false)
  expect(isDateString('2026-13-01')).toBe(false)
})
