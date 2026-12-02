import { expect, test } from 'vitest'
import { dateErrorOf } from './recordInput.ts'

// 日付はすべて架空。「今日」は 2026-01-15
const base = { isOther: true, yearText: '2026', monthText: '1', dayText: '10', today: '2026-01-15', dateIsValid: false }

test('使える日付のとき、「ほかの日」でないとき、月や日が空のときは、知らせない', () => {
  expect(dateErrorOf({ ...base, dateIsValid: true })).toBe('')
  expect(dateErrorOf({ ...base, isOther: false })).toBe('')
  expect(dateErrorOf({ ...base, monthText: '' })).toBe('')
  expect(dateErrorOf({ ...base, dayText: '' })).toBe('')
})

test('年が 4 けたでない、無い日、1 年より前は、それぞれの知らせを出す', () => {
  expect(dateErrorOf({ ...base, yearText: '26' })).toBe('年は 4 けたの数字で入れてね。')
  expect(dateErrorOf({ ...base, monthText: '2', dayText: '30' })).toBe('その日はありません。数字をたしかめてね。')
  expect(dateErrorOf({ ...base, yearText: '2024' })).toBe('1 年より前の日は、記録できません。')
})

test('まだ来ていない日は、年の欄をたしかめるよう促す（前の年なら 1 年以内に収まるため）', () => {
  expect(dateErrorOf({ ...base, monthText: '1', dayText: '20' })).toBe('まだ来ていない日です。年の欄をたしかめてね。')
  expect(dateErrorOf({ ...base, monthText: '12', dayText: '20' })).toBe('まだ来ていない日です。年の欄をたしかめてね。')
})
