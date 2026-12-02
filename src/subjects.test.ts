import { expect, test } from 'vitest'
import { SUBJECTS } from './records.ts'

// 明るさ（WCAG の相対輝度）
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ratio(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

test('教科のボタンを選んだときの塗り（tint）は、どの教科も白との差がそろっている（1.16:1 前後）', () => {
  for (const { label, tint } of SUBJECTS) {
    const r = ratio(tint, '#ffffff')
    expect(r, `${label}の薄さ`).toBeGreaterThan(1.13)
    expect(r, `${label}の薄さ`).toBeLessThan(1.19)
  }
})

test('選んだときの塗り（tint）に、濃い字（#1f3a4d）が読める（4.5:1 以上）', () => {
  for (const { label, tint } of SUBJECTS) {
    expect(ratio('#1f3a4d', tint), `${label}の字`).toBeGreaterThan(4.5)
  }
})
