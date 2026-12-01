// アプリの一番外側。どの画面を出すかと、記録の一覧を持つ。
import { useEffect, useMemo, useState } from 'react'
import AddRecord from './AddRecord.tsx'
import ClearedPopup from './ClearedPopup.tsx'
import Flower from './Flower.tsx'
import Garden from './Garden.tsx'
import type { Cleared } from './ClearedPopup.tsx'
import GoalForm from './GoalForm.tsx'
import GoalSettingsForm from './GoalSettingsForm.tsx'
import ParentSettings from './ParentSettings.tsx'
import RecordList from './RecordList.tsx'
import ReportSheet from './ReportSheet.tsx'
import Timer from './Timer.tsx'
import TodayGoal from './TodayGoal.tsx'
import WeekSummary from './WeekSummary.tsx'
import { DEFAULT_DISPLAY } from './display.ts'
import type { DisplaySettings } from './display.ts'
import { flowersOf } from './flowers.ts'
import { createDailyGoal, judgeGoals, newlyDone, settingsFor } from './goals.ts'
import type { DailyGoals, Goal, GoalInput, GoalSettings } from './goals.ts'
import { formatDate, recordsIn, subjectName, toDateString } from './records.ts'
import type { StudyRecord, SubjectId } from './records.ts'
import type { TimerState } from './timer.ts'
import {
  addRecord,
  clearTimer,
  deleteRecord,
  ensureDailyGoals,
  loadDailyGoals,
  loadDisplay,
  loadGoal,
  loadGoalSettings,
  loadRecords,
  loadTimer,
  replaceDailyGoal,
  saveDisplay,
  saveGoal,
  saveGoalSettings,
  skipGoal,
  startTimer,
  stopTimer,
} from './storage.ts'
import { DisplayContext } from './useSubjects.ts'

const LOAD_ERROR = '記録を読みこめませんでした。おうちの人か先生に知らせてね。'
const SAVE_ERROR = '保存できませんでした。画面を開き直して、もう一度ためしてね。'
const GOAL_LOAD_ERROR = '目標を読みこめませんでした。おうちの人か先生に知らせてね。'
const SETTINGS_LOAD_ERROR =
  '今日の目標の設定を読みこめませんでした。おうちの人か先生に知らせてね。'
const DAILY_LOAD_ERROR = '今日の目標を読みこめませんでした。おうちの人か先生に知らせてね。'

const DISPLAY_LOAD_ERROR = '表示の設定を読みこめませんでした。おうちの人か先生に知らせてね。'
const TIMER_DONE_ELSEWHERE = 'この計測は、別の画面で記録か取り消しが済んでいます。'
const TIMER_LOAD_ERROR = 'はかっている時間を読みこめませんでした。おうちの人か先生に知らせてね。'

type Data = { records: StudyRecord[]; broken: boolean; error: string }

function readAll(): Data {
  try {
    return { records: loadRecords(), broken: false, error: '' }
  } catch {
    return { records: [], broken: true, error: LOAD_ERROR }
  }
}

// 目標は記録と分けて読む。目標が壊れていても、記録は使えるように
type GoalData = { goal: Goal | null; broken: boolean; error: string }

function readGoal(): GoalData {
  try {
    return { goal: loadGoal(), broken: false, error: '' }
  } catch {
    return { goal: null, broken: true, error: GOAL_LOAD_ERROR }
  }
}

type TimerData = { timer: TimerState | null; broken: boolean; error: string }

function readTimer(): TimerData {
  try {
    return { timer: loadTimer(), broken: false, error: '' }
  } catch {
    return { timer: null, broken: true, error: TIMER_LOAD_ERROR }
  }
}

type DisplayData = { display: DisplaySettings; broken: boolean; error: string }

// 読めないときは、最初の内容で表示する（保存はしない）
function readDisplay(): DisplayData {
  try {
    return { display: loadDisplay(), broken: false, error: '' }
  } catch {
    return { display: DEFAULT_DISPLAY, broken: true, error: DISPLAY_LOAD_ERROR }
  }
}

type SettingsData = { settings: GoalSettings | null; error: string }

// 読めないときは settings を null にして、設定の画面を出さない
function readSettings(): SettingsData {
  try {
    return { settings: loadGoalSettings(), error: '' }
  } catch {
    return { settings: null, error: SETTINGS_LOAD_ERROR }
  }
}

type DailyData = { goals: DailyGoals | null; error: string }

// 今日と、記録がある日の目標を読む。まだ無い日の分は、ここで作って保存する
// （保存した日は変えないので、何回呼んでも同じ結果になる）。
// 大きい目標を決めた日より前は作らない。どれかが読めないときも作らない。
function prepareDaily(
  today: string,
  data: Data,
  goal: Goal | null,
  settings: GoalSettings | null,
): DailyData {
  let goals: DailyGoals
  try {
    goals = loadDailyGoals()
  } catch {
    return { goals: null, error: DAILY_LOAD_ERROR }
  }
  if (!goal || !settings || data.broken) return { goals, error: '' }
  const dates = [today, ...data.records.map((r) => r.date)].filter((d) => d >= goal.startDate)
  try {
    return { goals: ensureDailyGoals(dates, () => createDailyGoal(settings)), error: '' }
  } catch {
    return { goals, error: SAVE_ERROR }
  }
}

// 画面を開いたまま日が変わっても、今日の日付になるようにする
function useToday(): string {
  const [today, setToday] = useState(() => toDateString(new Date()))
  useEffect(() => {
    const refresh = () => setToday(toDateString(new Date()))
    const timer = setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}

type Screen = 'today' | 'add' | 'week' | 'report' | 'garden' | 'goal' | 'goal-settings' | 'parents'

// 下のタブ。「花畑」は一番右
const TABS: { screen: Screen; label: string }[] = [
  { screen: 'today', label: '今日' },
  { screen: 'week', label: '1週間' },
  { screen: 'report', label: 'まとめの紙' },
  { screen: 'garden', label: '花畑' },
]

export default function App() {
  const [screen, setScreen] = useState<Screen>('today')
  const [data, setData] = useState(readAll)
  const [goalData, setGoalData] = useState(readGoal)
  const [settingsData, setSettingsData] = useState(readSettings)
  const [timerData, setTimerData] = useState(readTimer)
  const [displayData, setDisplayData] = useState(readDisplay)
  const { display } = displayData
  // 「目標を決める」と「今日」に出す知らせ。画面を移ると消す
  const [notice, setNotice] = useState('')
  const today = useToday()
  // 目標を作るのに使う設定。どちらかが読めないときは null（目標を作らない）
  const goalChoices = useMemo(
    () =>
      settingsData.settings && !displayData.broken
        ? settingsFor(settingsData.settings, displayData.display.visible)
        : null,
    [settingsData, displayData],
  )
  const dailyData = useMemo(
    () => prepareDaily(today, data, goalData.goal, goalChoices),
    [today, data, goalData, goalChoices],
  )

  const todayGoal = dailyData.goals?.[today]
  const [cleared, setCleared] = useState<Cleared | null>(null)
  const todayFlowers = data.broken ? [] : flowersOf(todayGoal, recordsIn(data.records, [today]))

  // 別のタブで記録や目標が変わったら、読み直す
  useEffect(() => {
    const reload = () => {
      setData(readAll())
      setGoalData(readGoal())
      setSettingsData(readSettings())
      setTimerData(readTimer())
      setDisplayData(readDisplay())
    }
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [])

  // 画面を移る。前の画面の「保存できませんでした」は消す（読み込みの知らせは残す）
  function go(next: Screen) {
    const clear = <T extends { error: string }>(current: T): T =>
      current.error === SAVE_ERROR ? { ...current, error: '' } : current
    setData(clear)
    setGoalData(clear)
    setSettingsData(clear)
    setDisplayData(clear)
    setNotice('')
    setScreen(next)
  }

  // 保存先を書きかえて、画面の一覧もそろえる。失敗したら false。
  function change(write: () => StudyRecord[]): boolean {
    try {
      setData({ records: write(), broken: false, error: '' })
      return true
    } catch {
      // 読めなくなっていたら、読み込みの知らせを優先する
      const now = readAll()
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

  // 計測の保存先を書きかえて、画面もそろえる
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

  // はかった時間を記録して、計測を終わる
  function saveMeasured(record: StudyRecord) {
    const startedAt = record.id.slice('timer-'.length)
    const now = readTimer()
    // 別のタブで記録か取り消しが済んでいたら、画面を合わせて知らせる
    if (now.broken || now.timer?.startedAt !== startedAt) {
      setTimerData(now)
      setData(readAll())
      // 読めないときは、読み込みの知らせだけを出す
      if (!now.broken) setNotice(TIMER_DONE_ELSEWHERE)
      return
    }
    // 前に記録できて計測が残っていた場合は、足さずに片付ける
    const saved = readAll().records.some((r) => r.id === record.id)
    if (!saved && !add(record)) return
    if (!changeTimer(() => clearTimer(startedAt))) {
      // 記録はできているので、「保存できませんでした」は出さない
      setData((current) => ({ ...current, error: '' }))
      setNotice('記録はできました。片付けができなかったので、もう一度「記録する」を押してね。')
      return
    }
    setNotice(
      saved
        ? TIMER_DONE_ELSEWHERE
        : `記録しました（${formatDate(record.date)} ${subjectName(record.subject, display.mathName)} ${record.minutes}分）`,
    )
  }

  function discardMeasured(startedAt: string) {
    if (!window.confirm('はかった時間を、記録しないで消しますか？')) return
    changeTimer(() => clearTimer(startedAt))
  }

  function changeDisplay(next: DisplaySettings) {
    try {
      setDisplayData({ display: saveDisplay(next), broken: false, error: '' })
    } catch {
      const now = readDisplay()
      setDisplayData(now.broken ? now : { ...now, error: SAVE_ERROR })
    }
  }

  function skip(index: number) {
    try {
      skipGoal(today, index)
      // 一覧を作り直すと、画面が保存先を読み直す
      setData((current) => ({ ...current, error: '' }))
    } catch {
      setData((current) => ({ ...current, error: SAVE_ERROR }))
    }
  }

  // 目標を保存して「今日」に戻る。失敗したら、入力した画面のまま知らせる。
  function decideGoal(input: GoalInput) {
    try {
      setGoalData({ goal: saveGoal(input), broken: false, error: '' })
      go('today')
    } catch {
      const now = readGoal()
      setGoalData(now.broken ? now : { ...now, error: SAVE_ERROR })
    }
  }

  // 初日（大きい目標を決めた日）で、まだ 1 つも達成していなければ、
  // 設定の変更を今日の目標にも使う
  const canRemake =
    !displayData.broken &&
    goalData.goal?.startDate === today &&
    todayGoal !== undefined &&
    !data.broken &&
    judgeGoals(todayGoal, recordsIn(data.records, [today])).every((g) => !g.done)

  // 設定を保存して「目標を決める」に戻る。失敗したら、選んだ画面のまま知らせる。
  function decideSettings(settings: GoalSettings) {
    try {
      const saved = saveGoalSettings(settings)
      setSettingsData({ settings: saved, error: '' })
      let message = '今日の目標の設定を決めました。'
      if (canRemake) {
        try {
          replaceDailyGoal(today, createDailyGoal(settingsFor(saved, display.visible)))
        } catch {
          message = '設定は決めました。今日の目標は、変えられませんでした。'
        }
      }
      setNotice(message)
      setScreen('goal')
    } catch {
      const now = readSettings()
      setSettingsData(now.settings === null ? now : { ...now, error: SAVE_ERROR })
    }
  }

  return (
    <DisplayContext value={display}>
      <main>
        <h1>勉強きろく</h1>
        {data.error && (
          <p role="alert" className="error">
            {data.error}
          </p>
        )}

        {goalData.error && (
          <p role="alert" className="error">
            {goalData.error}
          </p>
        )}

        {settingsData.error && (
          <p role="alert" className="error">
            {settingsData.error}
          </p>
        )}

        {dailyData.error && (
          <p role="alert" className="error">
            {dailyData.error}
          </p>
        )}

        {timerData.error && (
          <p role="alert" className="error">
            {timerData.error}
          </p>
        )}

        {displayData.error && (
          <p role="alert" className="error">
            {displayData.error}
          </p>
        )}

        {screen === 'today' && (
          <>
            {!goalData.broken && (
              <button type="button" className="big-goal" onClick={() => go('goal')}>
                <span>{goalData.goal?.title ?? '目標を決める。ここを押してね！'}</span>
                <span aria-hidden="true">&gt;</span>
              </button>
            )}
            {/* 記録が読めないときは、「0/3」のように見せない */}
            {todayGoal && !data.broken && !goalData.broken && (
              <TodayGoal
                goal={todayGoal}
                records={recordsIn(data.records, [today])}
                onSkip={skip}
              />
            )}
            <output>{notice}</output>
            {/* 記録か計測が読めないときは、はかれないようにする */}
            {!data.broken && !timerData.broken && (
              <Timer
                timer={timerData.timer}
                  goalSubject={todayGoal?.subject}
                onStart={(subject: SubjectId) => {
                  setNotice('')
                  changeTimer(() => startTimer(subject))
                }}
                onStop={(startedAt) => changeTimer(() => stopTimer(startedAt))}
                onSave={saveMeasured}
                onDiscard={discardMeasured}
              />
            )}
            <button type="button" onClick={() => go('add')}>
              あとから入力
            </button>
            {todayFlowers.length > 0 && (
              <section className="today-flowers" aria-label="今日咲いた花">
                <h2>今日咲いた花</h2>
                <p className="flowers">
                  {todayFlowers.map((kind, i) => (
                    <Flower key={i} kind={kind} size={64} />
                  ))}
                </p>
              </section>
            )}
          </>
        )}

        {screen === 'goal' && (
          <>
            <button type="button" onClick={() => go('today')}>
              もどる
            </button>
            <h2 className="screen-title">目標を決める</h2>
            {!goalData.broken && (
              <GoalForm
                // 別のタブで目標が変わったら、入力欄を作り直す（古い内容で上書きしないため）
                key={goalData.goal?.title ?? ''}
                goal={goalData.goal}
                onSave={decideGoal}
                onOpenSettings={() => go('goal-settings')}
              />
            )}
            <output>{notice}</output>
          </>
        )}

        {screen === 'goal-settings' && (
          <>
            <button type="button" onClick={() => go('goal')}>
              もどる
            </button>
            <h2 className="screen-title">今日の目標の設定</h2>
            {settingsData.settings && (
              <GoalSettingsForm
                key={JSON.stringify([settingsData.settings, display.visible])}
                settings={settingsData.settings}
                appliesToday={canRemake}
                onSave={decideSettings}
              />
            )}
          </>
        )}

        {/* 読めないときは、「0分」のように見せない */}
        {screen === 'week' && !data.broken && (
          <WeekSummary records={data.records} goals={dailyData.goals} />
        )}

        {/* 記録が読めないときは、「0分」の紙を作らない */}
        {screen === 'report' && !data.broken && (
          <ReportSheet
            title={goalData.goal?.title ?? null}
            titleBroken={goalData.broken}
            records={data.records}
            goals={dailyData.goals}
            today={today}
            onOpenParents={() => go('parents')}
          />
        )}

        {screen === 'parents' && (
          <>
            <button type="button" onClick={() => go('report')}>
              もどる
            </button>
            <h2 className="screen-title">保護者の方へ</h2>
            {!displayData.broken && (
              <ParentSettings display={display} onChange={changeDisplay} />
            )}
          </>
        )}

        {screen === 'add' && (
          <>
            <button type="button" onClick={() => go('today')}>
              もどる
            </button>
            {/* 読めないときは、「記録が無い」ように見せず、入力も出さない */}
            {!data.broken && (
              <>
                <AddRecord onAdd={add} goals={dailyData.goals} />
                <RecordList
                  records={data.records}
                  onDelete={(id) => change(() => deleteRecord(id))}
                />
              </>
            )}
          </>
        )}

        {cleared && (
          <ClearedPopup cleared={cleared} today={today} onClose={() => setCleared(null)} />
        )}

        {/* 読めないときは、花が無いように見せない */}
        {screen === 'garden' && !data.broken && dailyData.goals && (
          <Garden records={data.records} goals={dailyData.goals} today={today} />
        )}
        {screen === 'garden' && (data.broken || !dailyData.goals) && (
          <>
            <h2 className="screen-title">花畑</h2>
            <p>今は花畑を出せません。</p>
          </>
        )}

        {/* 入力中は出さない。日付の「今日」ボタンと、タブの「今日」を押しまちがえないため */}
        {TABS.some((tab) => tab.screen === screen) && (
          <nav className="tabs">
            {TABS.map((tab) => (
              <button
                key={tab.screen}
                type="button"
                aria-current={screen === tab.screen ? 'page' : undefined}
                onClick={() => go(tab.screen)}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        )}
      </main>
    </DisplayContext>
  )
}
