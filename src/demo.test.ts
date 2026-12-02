import { afterEach, expect, test } from 'vitest'
import { demoData, pastDaysFor } from './demo.ts'
import { flowersOf } from './flowers.ts'
import { allFlowers } from './garden.ts'
import { recordsIn } from './records.ts'
import {
  STORAGE_KEY,
  loadDailyGoals,
  loadRecords,
  replaceWithDemo,
  restoreFromDemo,
} from './storage.ts'

afterEach(() => localStorage.clear())

// 架空の日時
const NOW = new Date(2026, 0, 15, 18, 0)

test('テスト用の記録は、花が 150 輪で、今日は 2 輪', () => {
  const { records, goals } = demoData(NOW)
  expect(allFlowers(goals, records)).toHaveLength(150)
  expect(flowersOf(goals['2026-01-15'], recordsIn(records, ['2026-01-15']))).toHaveLength(2)
})

test('花の数を決めると、景色の区切りの数になる（2・6・10・…はちょうど。ほかは、以上で一番近い数）', () => {
  for (const [wanted, actual] of [
    [2, 2],
    [10, 10],
    [50, 50],
    [150, 150],
    [20, 22],
    [100, 102],
    [5, 6],
  ]) {
    const { records, goals } = demoData(NOW, pastDaysFor(wanted))
    expect(allFlowers(goals, records), `${wanted} 輪を頼んだとき`).toHaveLength(actual)
  }
})

test('テスト用の記録は、アプリが読める形で入り、元に戻せる', () => {
  localStorage.setItem(STORAGE_KEY, '元の中身')
  const { records, goal, goals } = demoData(NOW)
  replaceWithDemo(records, goal, goals)
  replaceWithDemo(records, goal, goals) // 2 回入れても、控えは元のまま
  expect(loadRecords()).toHaveLength(records.length)
  expect(Object.keys(loadDailyGoals())).toHaveLength(38)

  expect(restoreFromDemo()).toBe(true)
  expect(localStorage.getItem(STORAGE_KEY)).toBe('元の中身')
  expect(localStorage.length).toBe(1)
  expect(restoreFromDemo()).toBe(false)
})
