// 記録 1 件の形と、記録についての決まりごと。画面や保存のことは書かない。

// color: 花・棒・ボタンの下の線の色。tint: 教科のボタンを選んだときの塗り（color を白と混ぜて、どの教科も白との差が 1.12:1 の同じ薄さにそろえた色）
export const SUBJECTS = [
  { id: 'kokugo', label: '国語', color: '#d55e00', tint: '#fbf0e7' },
  { id: 'sansu', label: '算数', color: '#0072b2', tint: '#eaf3f9' },
  { id: 'eigo', label: '英語', color: '#cc79a7', tint: '#f9eff5' },
  { id: 'rika', label: '理科', color: '#009e73', tint: '#e5f5f1' },
  { id: 'shakai', label: '社会', color: '#e69f00', tint: '#fbf1da' },
  { id: 'test', label: 'テスト', color: '#332288', tint: '#f2f1f8' },
  { id: 'other', label: 'その他', color: '#888888', tint: '#f2f2f2' },
] as const

export type SubjectId = (typeof SUBJECTS)[number]['id']

// 最初に表示する 5 教科
export const MAIN_SUBJECTS: SubjectId[] = ['kokugo', 'sansu', 'eigo', 'rika', 'shakai']

export type MathName = '算数' | '数学'

export type StudyRecord = {
  id: string
  subject: SubjectId
  minutes: number
  date: string // 勉強した日（例: 2026-01-31）
  createdAt: string // 入力した日時
  memo?: string // 一言メモ。書かなかった記録には、この項目が無い
}

export const MAX_MINUTES = 180
export const RECENT_COUNT = 10
export const MAX_MEMO_LENGTH = 60

export function subjectOf(id: SubjectId) {
  return SUBJECTS.find((s) => s.id === id)!
}

// 画面に出す名前。算数だけは「数学」に切り替えられる
export function subjectName(id: SubjectId, mathName: MathName = '算数'): string {
  return id === 'sansu' ? mathName : subjectOf(id).label
}

// 記録の ID。crypto.randomUUID は https か localhost でしか使えないので、使えないときは getRandomValues で作る。
export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40 // 版 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

// 端末の時刻で「年-月-日」にする。toISOString() は世界標準時になり、朝は前の日になるので使わない。
export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// 画面に出す形（例: 1月31日）。今年でなければ、打ち間違いに気づけるように年も出す。
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-')
  const text = `${Number(month)}月${Number(day)}日`
  return Number(year) === new Date().getFullYear() ? text : `${Number(year)}年${text}`
}

// 選べる一番古い日付（1 年前の同じ日）
export function oldestDate(today: string): string {
  const [year, month, day] = today.split('-').map(Number)
  return toDateString(new Date(year - 1, month - 1, day))
}

// 1 日前の日付
export function dayBefore(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return toDateString(new Date(year, month - 1, day - 1))
}

// 入力欄の文字を数字にする。全角も受け付ける。数字でなければ null。
function toNumber(text: string): number | null {
  const half = text.normalize('NFKC').trim()
  return /^\d+$/.test(half) ? Number(half) : null
}

// 「時間」と「分」の欄を、合計の分にする。空の欄は 0。1〜180 分でなければ null。
export function parseDuration(hourText: string, minuteText: string): number | null {
  const hours = hourText.trim() === '' ? 0 : toNumber(hourText)
  const minutes = minuteText.trim() === '' ? 0 : toNumber(minuteText)
  if (hours === null || minutes === null || minutes > 59) return null
  const total = hours * 60 + minutes
  return total >= 1 && total <= MAX_MINUTES ? total : null
}

// 「分」だけの欄を数字にする。1〜180 でなければ null。
export function parseMinutes(text: string): number | null {
  const minutes = toNumber(text)
  return minutes !== null && minutes >= 1 && minutes <= MAX_MINUTES ? minutes : null
}

// 保存されている日付の文字が、「2026-01-31」の形で、実在する日か。
export function isDateString(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const [year, month, day] = text.split('-').map(Number)
  return toDateString(new Date(year, month - 1, day)) === text
}

// 「年」「月」「日」の欄を日付にする。2 月 30 日のような無い日は null。
export function parseDate(yearText: string, monthText: string, dayText: string): string | null {
  const year = toNumber(yearText)
  const month = toNumber(monthText)
  const day = toNumber(dayText)
  if (year === null || month === null || day === null || year < 1000 || year > 9999) return null
  const date = new Date(year, month - 1, day)
  // 無い日は次の月などにずれるので、同じかどうかで確かめる
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return toDateString(date)
}

// その日がある週の、月曜から日曜までの 7 日分の日付
export function weekDates(date: string): string[] {
  const [year, month, day] = date.split('-').map(Number)
  // getDay() は日曜が 0。月曜から何日たったかに直す（月曜が 0、日曜が 6）
  const fromMonday = (new Date(year, month - 1, day).getDay() + 6) % 7
  return [0, 1, 2, 3, 4, 5, 6].map((i) =>
    toDateString(new Date(year, month - 1, day - fromMonday + i)),
  )
}

// 曜日の下に出す日付。月曜と毎月 1 日は「12/1」、ほかは日だけ（「2」）
export function dayLabel(date: string, isMonday: boolean): string {
  const [, month, day] = date.split('-').map(Number)
  return isMonday || day === 1 ? `${month}/${day}` : `${day}`
}

// 記録の分を全部足す
export function totalMinutes(records: StudyRecord[]): number {
  return records.reduce((sum, r) => sum + r.minutes, 0)
}

// 日付が、その 7 日分に入っている記録だけを選ぶ
export function recordsIn(records: StudyRecord[], dates: string[]): StudyRecord[] {
  return records.filter((r) => dates.includes(r.date))
}

// 入力した日より前の日付の記録は「あとで記録」
export function isLater(record: StudyRecord): boolean {
  return record.date < toDateString(new Date(record.createdAt))
}

// 入力したのが新しい順に 10 件
export function recentRecords(records: StudyRecord[]): StudyRecord[] {
  return [...records]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, RECENT_COUNT)
}
