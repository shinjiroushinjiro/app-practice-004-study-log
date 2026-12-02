// ブラウザの保存場所（localStorage）への読み書き。ここ以外では localStorage を触らない。
import { DEFAULT_DISPLAY } from './display.ts'
import type { DisplaySettings } from './display.ts'
import { DEFAULT_GOAL_SETTINGS, GOAL_MINUTES, MAX_SKIPS, MEMO_TOPICS } from './goals.ts'
import type { DailyGoal, DailyGoals, Goal, GoalInput, GoalSettings } from './goals.ts'
import { MAX_MINUTES, SUBJECTS, isDateString, toDateString } from './records.ts'
import type { StudyRecord } from './records.ts'
import type { TimerState } from './timer.ts'

export const STORAGE_KEY = 'study-log.records'
export const GOAL_KEY = 'study-log.goal'
export const SETTINGS_KEY = 'study-log.goal-settings'
export const DAILY_KEY = 'study-log.daily-goals'
export const TIMER_KEY = 'study-log.timer'
export const DISPLAY_KEY = 'study-log.display'

function isRecord(value: unknown): value is StudyRecord {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Partial<StudyRecord>
  return (
    typeof r.id === 'string' &&
    SUBJECTS.some((s) => s.id === r.subject) &&
    Number.isInteger(r.minutes) &&
    r.minutes! >= 1 &&
    r.minutes! <= MAX_MINUTES &&
    typeof r.date === 'string' &&
    isDateString(r.date) &&
    typeof r.createdAt === 'string' &&
    (r.memo === undefined || typeof r.memo === 'string')
  )
}

// 保存されている記録を読む。中身が壊れていたら、空にせずエラーにする
// （空として扱うと、次の保存で古い記録を上書きして消してしまう）。
export function loadRecords(): StudyRecord[] {
  const text = localStorage.getItem(STORAGE_KEY)
  if (text === null) return []
  const data: unknown = JSON.parse(text)
  if (!Array.isArray(data) || !data.every(isRecord)) {
    throw new Error('保存されている記録の形がちがいます')
  }
  // 同じ id が 2 件あると、一覧の目印が重なり、「消す」で 2 件とも消える
  if (new Set(data.map((r) => r.id)).size !== data.length) {
    throw new Error('保存されている記録の id が重なっています')
  }
  return data
}

function saveRecords(records: StudyRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
}

// 足すときも消すときも、直前に読み直す。
// 別のタブで増えた記録を、古い一覧で上書きしないため。
export function addRecord(record: StudyRecord): StudyRecord[] {
  const records = [...loadRecords(), record]
  saveRecords(records)
  return records
}

export function deleteRecord(id: string): StudyRecord[] {
  const records = loadRecords().filter((r) => r.id !== id)
  saveRecords(records)
  return records
}

function isGoal(value: unknown): value is Goal {
  if (typeof value !== 'object' || value === null) return false
  const g = value as Partial<Goal>
  return typeof g.title === 'string' && typeof g.startDate === 'string'
}

// 保存されている目標を読む。まだ無ければ null。壊れていたらエラーにする。
export function loadGoal(): Goal | null {
  const text = localStorage.getItem(GOAL_KEY)
  if (text === null) return null
  const data: unknown = JSON.parse(text)
  if (!isGoal(data)) throw new Error('保存されている目標の形がちがいます')
  return data
}

export function saveGoal(input: GoalInput): Goal {
  // 決め直しても、最初に決めた日は変えない
  const startDate = loadGoal()?.startDate ?? toDateString(new Date())
  const goal = { ...input, startDate }
  localStorage.setItem(GOAL_KEY, JSON.stringify(goal))
  return goal
}

// 教科も時間も 1 つ以上あり、知っている値だけなら正しい
function isGoalSettings(value: unknown): value is GoalSettings {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Partial<GoalSettings>
  return (
    Array.isArray(s.subjects) &&
    s.subjects.length > 0 &&
    s.subjects.every((id) => SUBJECTS.some((subject) => subject.id === id)) &&
    Array.isArray(s.minutes) &&
    s.minutes.length > 0 &&
    s.minutes.every((m) => GOAL_MINUTES.includes(m))
  )
}

// 今日の目標の設定を読む。まだ決めていなければ最初の内容。壊れていたらエラーにする。
export function loadGoalSettings(): GoalSettings {
  const text = localStorage.getItem(SETTINGS_KEY)
  if (text === null) return DEFAULT_GOAL_SETTINGS
  const data: unknown = JSON.parse(text)
  if (!isGoalSettings(data)) throw new Error('保存されている設定の形がちがいます')
  return data
}

export function saveGoalSettings(settings: GoalSettings): GoalSettings {
  loadGoalSettings() // 壊れた中身を、上書きして消さない
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  return settings
}

function isDailyGoal(value: unknown): value is DailyGoal {
  if (typeof value !== 'object' || value === null) return false
  const g = value as Partial<DailyGoal>
  return (
    GOAL_MINUTES.includes(g.totalMinutes as number) &&
    SUBJECTS.some((s) => s.id === g.subject) &&
    GOAL_MINUTES.includes(g.subjectMinutes as number) &&
    typeof g.memoTopic === 'string' &&
    Object.hasOwn(MEMO_TOPICS, g.memoTopic) &&
    (g.skipped === undefined ||
      (Array.isArray(g.skipped) && g.skipped.every((i) => [0, 1, 2].includes(i))))
  )
}

// 日ごとの目標を読む。まだ無ければ空。壊れていたらエラーにする。
export function loadDailyGoals(): DailyGoals {
  const text = localStorage.getItem(DAILY_KEY)
  if (text === null) return {}
  const data: unknown = JSON.parse(text)
  if (
    typeof data !== 'object' ||
    data === null ||
    Array.isArray(data) ||
    !Object.values(data).every(isDailyGoal)
  ) {
    throw new Error('保存されている日ごとの目標の形がちがいます')
  }
  return data as DailyGoals
}

// 目標がまだ無い日の分だけ作って足す。保存してある日は、変えない。
export function ensureDailyGoals(dates: string[], create: () => DailyGoal): DailyGoals {
  const goals = loadDailyGoals() // 直前に読み直す（別のタブで作った分を残す）
  const missing = [...new Set(dates)].filter((date) => goals[date] === undefined)
  if (missing.length === 0) return goals
  const next = { ...goals }
  for (const date of missing) next[date] = create()
  localStorage.setItem(DAILY_KEY, JSON.stringify(next))
  return next
}

// その日の目標を 1 つ飛ばす。回数を使い切っていたら、何もしない。
export function skipGoal(date: string, index: number) {
  const goals = loadDailyGoals() // 直前に読み直す
  const goal = goals[date]
  const skipped = goal?.skipped ?? []
  if (!goal || skipped.length >= MAX_SKIPS) return
  const next = { ...goals, [date]: { ...goal, skipped: [...skipped, index] } }
  localStorage.setItem(DAILY_KEY, JSON.stringify(next))
}

// その日の目標を作り直す。使ったスキップの回数が戻らないように、skipped は残す。
export function replaceDailyGoal(date: string, goal: DailyGoal) {
  const goals = loadDailyGoals() // 直前に読み直す
  const skipped = goals[date]?.skipped
  const next = { ...goals, [date]: { ...goal, ...(skipped && { skipped }) } }
  localStorage.setItem(DAILY_KEY, JSON.stringify(next))
}

function isTimer(value: unknown): value is TimerState {
  if (typeof value !== 'object' || value === null) return false
  const t = value as Partial<TimerState>
  const isTime = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v))
  return (
    isTime(t.startedAt) &&
    (t.stoppedAt === undefined || isTime(t.stoppedAt)) &&
    (t.pausedAt === undefined || isTime(t.pausedAt)) &&
    (t.pausedMs === undefined || (typeof t.pausedMs === 'number' && t.pausedMs >= 0))
  )
}

// 計測中の内容を読む。はかっていなければ null。壊れていたらエラーにする。
export function loadTimer(): TimerState | null {
  const text = localStorage.getItem(TIMER_KEY)
  if (text === null) return null
  const data: unknown = JSON.parse(text)
  if (!isTimer(data)) throw new Error('保存されている計測の形がちがいます')
  return data
}

function saveTimer(timer: TimerState): TimerState {
  localStorage.setItem(TIMER_KEY, JSON.stringify(timer))
  return timer
}

// 別のタブではかり始めていたら、そちらを残す
export function startTimer(): TimerState {
  return loadTimer() ?? saveTimer({ startedAt: new Date().toISOString() })
}

// ここから下は、画面に出ていた計測（startedAt）だけを変える。

export function pauseTimer(startedAt: string): TimerState | null {
  const timer = loadTimer()
  if (!timer || timer.startedAt !== startedAt || timer.stoppedAt || timer.pausedAt) return timer
  return saveTimer({ ...timer, pausedAt: new Date().toISOString() })
}

export function resumeTimer(startedAt: string): TimerState | null {
  const timer = loadTimer()
  if (!timer || timer.startedAt !== startedAt || !timer.pausedAt) return timer
  const { pausedAt, ...rest } = timer
  const paused = Math.max(0, Date.now() - Date.parse(pausedAt))
  return saveTimer({ ...rest, pausedMs: (timer.pausedMs ?? 0) + paused })
}

// 終えた時刻は、最初に終えたときのまま。一時停止中なら、止めた時点で終わる
export function stopTimer(startedAt: string): TimerState | null {
  const timer = loadTimer()
  if (!timer || timer.startedAt !== startedAt || timer.stoppedAt) return timer
  const { pausedAt, ...rest } = timer
  return saveTimer({ ...rest, stoppedAt: pausedAt ?? new Date().toISOString() })
}

// 「おわる」を取り消して、続きからはかる。止めていた間は数えない
export function continueTimer(startedAt: string): TimerState | null {
  const timer = loadTimer()
  if (!timer || timer.startedAt !== startedAt || !timer.stoppedAt) return timer
  const { stoppedAt, ...rest } = timer
  const stopped = Math.max(0, Date.now() - Date.parse(stoppedAt))
  return saveTimer({ ...rest, pausedMs: (timer.pausedMs ?? 0) + stopped })
}

// 画面に出ていた、止めた計測だけを消す。
// 別の計測に変わっていたり、別のタブで続きをはかっていたりしたら、残して返す
export function clearTimer(startedAt: string, stoppedAt: string): TimerState | null {
  const timer = loadTimer()
  if (timer && (timer.startedAt !== startedAt || timer.stoppedAt !== stoppedAt)) return timer
  localStorage.removeItem(TIMER_KEY)
  return null
}

function isDisplay(value: unknown): value is DisplaySettings {
  if (typeof value !== 'object' || value === null) return false
  const d = value as Partial<DisplaySettings>
  return (
    Array.isArray(d.visible) &&
    d.visible.length > 0 &&
    d.visible.every((id) => SUBJECTS.some((s) => s.id === id)) &&
    (d.mathName === '算数' || d.mathName === '数学')
  )
}

// 表示の設定を読む。まだ変えていなければ最初の内容。壊れていたらエラーにする。
export function loadDisplay(): DisplaySettings {
  const text = localStorage.getItem(DISPLAY_KEY)
  if (text === null) return DEFAULT_DISPLAY
  const data: unknown = JSON.parse(text)
  if (!isDisplay(data)) throw new Error('保存されている表示の設定の形がちがいます')
  return data
}

export function saveDisplay(display: DisplaySettings): DisplaySettings {
  loadDisplay() // 壊れた中身を、上書きして消さない
  localStorage.setItem(DISPLAY_KEY, JSON.stringify(display))
  return display
}

// ここから下は、開発中のテスト用の記録（demo.ts）だけが使う。
export const DEMO_BACKUP_KEY = 'study-log.demo-backup'
const DATA_KEYS = [STORAGE_KEY, GOAL_KEY, SETTINGS_KEY, DAILY_KEY, TIMER_KEY, DISPLAY_KEY]

// 今の中身を文字のまま控えてから、テスト用の内容にする
export function replaceWithDemo(records: StudyRecord[], goal: Goal, goals: DailyGoals) {
  // 2 回入れても、控えは最初の（本来の）内容のままにする
  if (localStorage.getItem(DEMO_BACKUP_KEY) === null) {
    const backup = DATA_KEYS.map((key) => [key, localStorage.getItem(key)])
    localStorage.setItem(DEMO_BACKUP_KEY, JSON.stringify(backup))
  }
  for (const key of DATA_KEYS) localStorage.removeItem(key)
  saveRecords(records)
  localStorage.setItem(GOAL_KEY, JSON.stringify(goal))
  localStorage.setItem(DAILY_KEY, JSON.stringify(goals))
}

// 控えた内容に戻す。控えが無ければ、何もせず false
export function restoreFromDemo(): boolean {
  const text = localStorage.getItem(DEMO_BACKUP_KEY)
  if (text === null) return false
  for (const [key, value] of JSON.parse(text) as [string, string | null][]) {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  }
  localStorage.removeItem(DEMO_BACKUP_KEY)
  return true
}
