// アプリが持つデータと、それを変える操作をまとめる。
// 画面の切り替えと見た目は、ここには書かない（App.tsx と各画面の部品が持つ）。
import { useEffect, useMemo, useState } from 'react'
import type { Cleared } from './ClearedPopup.tsx'
import { prepareDaily } from './daily.ts'
import type { DisplaySettings } from './display.ts'
import { flowersOf } from './flowers.ts'
import { createDailyGoal, judgeGoals, newlyDone, settingsFor } from './goals.ts'
import type { GoalInput, GoalSettings } from './goals.ts'
import {
  SAVE_ERROR,
  readDisplay,
  readGoal,
  readRecords,
  readSettings,
  readTimer,
} from './loaders.ts'
import { formatDate, recordsIn, subjectName } from './records.ts'
import type { StudyRecord } from './records.ts'
import {
  addRecord,
  clearTimer,
  continueTimer,
  deleteRecord,
  pauseTimer,
  replaceDailyGoal,
  resumeTimer,
  saveDisplay,
  saveGoal,
  saveGoalSettings,
  skipGoal,
  startTimer,
  stopTimer,
} from './storage.ts'
import type { TimerState } from './timer.ts'
import { useToday } from './useToday.ts'

const TIMER_DONE_ELSEWHERE = 'この計測は、別の画面で記録か取り消しが済んでいます。'
const TIMER_CHANGED_ELSEWHERE = 'この計測は、別の画面で続きをはかりました。時間をたしかめてね。'
const TIMER_ALREADY_SAVED = 'この時間は、もう記録できています。'
const TIMER_NOT_CLEARED =
  '記録はできました。片付けができなかったので、もう一度「記録する」を押してね。'

export function useStudyData() {
  const [data, setData] = useState(readRecords)
  const [goalData, setGoalData] = useState(readGoal)
  const [settingsData, setSettingsData] = useState(readSettings)
  const [timerData, setTimerData] = useState(readTimer)
  const [displayData, setDisplayData] = useState(readDisplay)
  // 目標ができたときのポップアップの中身
  const [cleared, setCleared] = useState<Cleared | null>(null)
  const { display } = displayData
  const today = useToday()

  // 目標を作るのに使う設定。どちらかが読めないときは null（目標を作らない）
  const goalChoices = useMemo(
    () =>
      settingsData.settings && !displayData.broken
        ? settingsFor(settingsData.settings, displayData.display.visible)
        : null,
    [settingsData, displayData],
  )
  // 注意: 描く途中で、無い日の目標を作って保存している（React の標準から外れる）。
  // 目標は Math.random で決まるので、描くたびに作ると画面と保存がずれる。
  // 「一度作ったら保存して、保存した日は変えない」ことで、何回描いても同じ結果にしている。
  // useEffect に移すと、最初の描画で目標が無い状態になり、直す範囲が広い。理由は docs/quality-review/03-complete.md。
  const dailyData = useMemo(
    () => prepareDaily(today, data, goalData.goal, goalChoices),
    [today, data, goalData, goalChoices],
  )
  const todayGoal = dailyData.goals?.[today]
  const todayFlowers = data.broken ? [] : flowersOf(todayGoal, recordsIn(data.records, [today]))

  // 初日（大きい目標を決めた日）で、まだ 1 つも達成していなければ、
  // 設定の変更を今日の目標にも使う
  const canRemake =
    !displayData.broken &&
    goalData.goal?.startDate === today &&
    todayGoal !== undefined &&
    !data.broken &&
    judgeGoals(todayGoal, recordsIn(data.records, [today])).every((g) => !g.done)

  // 別のタブで記録や目標が変わったら、読み直す
  useEffect(() => {
    const reload = () => {
      setData(readRecords())
      setGoalData(readGoal())
      setSettingsData(readSettings())
      setTimerData(readTimer())
      setDisplayData(readDisplay())
    }
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [])

  // 「保存できませんでした」を消す（読み込みの知らせは残す）
  function clearSaveErrors() {
    const clear = <T extends { error: string }>(current: T): T =>
      current.error === SAVE_ERROR ? { ...current, error: '' } : current
    setData(clear)
    setGoalData(clear)
    setSettingsData(clear)
    setDisplayData(clear)
  }

  // ---- 記録 ----

  // 保存先を書きかえて、画面の一覧もそろえる。失敗したら false。
  function change(write: () => StudyRecord[]): boolean {
    try {
      setData({ records: write(), broken: false, error: '' })
      return true
    } catch {
      // 読めなくなっていたら、読み込みの知らせを優先する
      const now = readRecords()
      setData(now.broken ? now : { ...now, error: SAVE_ERROR })
      return false
    }
  }

  // 記録を足して、できた目標があればポップアップを出す
  function add(record: StudyRecord): boolean {
    let records: StudyRecord[] = []
    const saved = change(() => (records = addRecord(record)))
    if (!saved) return false

    // あとから入力した日は、まだ目標が無いことがあるので、ここで用意する
    const next = { records, broken: false, error: '' }
    const { goals } = prepareDaily(today, next, goalData.goal, goalChoices)
    const goal = goals?.[record.date]
    if (!goal) return true

    const after = recordsIn(records, [record.date])
    const before = after.filter((r) => r.id !== record.id)
    const texts = newlyDone(goal, before, after, display.mathName)
    if (texts.length > 0) {
      const allDone = judgeGoals(goal, after).every((g) => g.done)
      // 前からあった花を除いた残りが、今回咲いた花
      const flowers = flowersOf(goal, after).slice(flowersOf(goal, before).length)
      setCleared({ date: record.date, texts, allDone, flowers })
    }
    return true
  }

  function remove(id: string) {
    change(() => deleteRecord(id))
  }

  // ---- 計測 ----

  // 計測の保存先を書きかえて、画面もそろえる。失敗したら false。
  function changeTimer(write: () => TimerState | null): boolean {
    try {
      setTimerData({ timer: write(), broken: false, error: '' })
      setData((current) => ({ ...current, error: '' }))
      return true
    } catch {
      setTimerData(readTimer())
      setData((current) => ({ ...current, error: SAVE_ERROR }))
      return false
    }
  }

  const start = () => changeTimer(startTimer)
  const pause = (startedAt: string) => changeTimer(() => pauseTimer(startedAt))
  const resume = (startedAt: string) => changeTimer(() => resumeTimer(startedAt))
  const stop = (startedAt: string) => changeTimer(() => stopTimer(startedAt))
  const discard = (startedAt: string, stoppedAt: string) =>
    changeTimer(() => clearTimer(startedAt, stoppedAt))

  // 「おわる」の後で、続きからはかる。画面に出す知らせを返す（失敗したら null）
  function keepMeasuring(startedAt: string, stoppedAt: string): string | null {
    // 記録できて計測だけ残っていた場合は、続けずに片付ける（続きが記録されないため）
    if (readRecords().records.some((r) => r.id === `timer-${startedAt}`)) {
      return discard(startedAt, stoppedAt) ? TIMER_ALREADY_SAVED : null
    }
    return changeTimer(() => continueTimer(startedAt)) ? '' : null
  }

  // はかった時間を記録して、計測を終わる。画面に出す知らせを返す（無ければ null）
  function saveMeasured(record: StudyRecord, stoppedAt: string): string | null {
    const startedAt = record.id.slice('timer-'.length)
    const now = readTimer()
    // 別のタブで記録か取り消しが済んでいたら、画面を合わせて知らせる
    if (now.broken || now.timer?.startedAt !== startedAt || now.timer.stoppedAt !== stoppedAt) {
      setTimerData(now)
      setData(readRecords())
      // 読めないときは、読み込みの知らせだけを出す
      if (now.broken) return null
      return now.timer?.startedAt === startedAt ? TIMER_CHANGED_ELSEWHERE : TIMER_DONE_ELSEWHERE
    }
    // 前に記録できて計測が残っていた場合は、足さずに片付ける
    const saved = readRecords().records.some((r) => r.id === record.id)
    if (!saved && !add(record)) return null
    if (!discard(startedAt, stoppedAt)) {
      // 記録はできているので、「保存できませんでした」は出さない
      setData((current) => ({ ...current, error: '' }))
      return TIMER_NOT_CLEARED
    }
    if (saved) return TIMER_DONE_ELSEWHERE
    const name = subjectName(record.subject, display.mathName)
    return `記録しました（${formatDate(record.date)} ${name} ${record.minutes}分）`
  }

  // ---- 目標と設定 ----

  function skip(index: number) {
    try {
      skipGoal(today, index)
      // 一覧を作り直すと、画面が保存先を読み直す
      setData((current) => ({ ...current, error: '' }))
    } catch {
      setData((current) => ({ ...current, error: SAVE_ERROR }))
    }
  }

  // 大きい目標を保存する。失敗したら false。
  function decideGoal(input: GoalInput): boolean {
    try {
      setGoalData({ goal: saveGoal(input), broken: false, error: '' })
      return true
    } catch {
      const now = readGoal()
      setGoalData(now.broken ? now : { ...now, error: SAVE_ERROR })
      return false
    }
  }

  // 今日の目標の設定を保存する。画面に出す知らせを返す（失敗したら null）
  function decideSettings(settings: GoalSettings): string | null {
    try {
      const saved = saveGoalSettings(settings)
      setSettingsData({ settings: saved, error: '' })
      if (canRemake) {
        try {
          replaceDailyGoal(today, createDailyGoal(settingsFor(saved, display.visible)))
        } catch {
          return '設定は決めました。今日の目標は、変えられませんでした。'
        }
      }
      return '今日の目標の設定を決めました。'
    } catch {
      const now = readSettings()
      setSettingsData(now.settings === null ? now : { ...now, error: SAVE_ERROR })
      return null
    }
  }

  function changeDisplay(next: DisplaySettings) {
    try {
      setDisplayData({ display: saveDisplay(next), broken: false, error: '' })
    } catch {
      const now = readDisplay()
      setDisplayData(now.broken ? now : { ...now, error: SAVE_ERROR })
    }
  }

  return {
    // データ
    today,
    data,
    goalData,
    settingsData,
    timerData,
    displayData,
    dailyData,
    todayGoal,
    todayFlowers,
    canRemake,
    cleared,
    // 操作
    closeCleared: () => setCleared(null),
    clearSaveErrors,
    add,
    remove,
    start,
    pause,
    resume,
    stop,
    discard,
    keepMeasuring,
    saveMeasured,
    skip,
    decideGoal,
    decideSettings,
    changeDisplay,
  }
}

export type StudyData = ReturnType<typeof useStudyData>
