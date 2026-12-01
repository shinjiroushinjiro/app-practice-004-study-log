// アプリの一番外側。どの画面を出すかと、記録の一覧を持つ。
import { useEffect, useState } from 'react'
import AddRecord from './AddRecord.tsx'
import GoalForm from './GoalForm.tsx'
import GoalSettingsForm from './GoalSettingsForm.tsx'
import RecordList from './RecordList.tsx'
import WeekSummary from './WeekSummary.tsx'
import type { Goal, GoalInput, GoalSettings } from './goals.ts'
import type { StudyRecord } from './records.ts'
import {
  addRecord,
  deleteRecord,
  loadGoal,
  loadGoalSettings,
  loadRecords,
  saveGoal,
  saveGoalSettings,
} from './storage.ts'

const LOAD_ERROR = '記録を読みこめませんでした。おうちの人か先生に知らせてね。'
const SAVE_ERROR = '保存できませんでした。画面を開き直して、もう一度ためしてね。'
const GOAL_LOAD_ERROR = '目標を読みこめませんでした。おうちの人か先生に知らせてね。'
const SETTINGS_LOAD_ERROR =
  '今日の目標の設定を読みこめませんでした。おうちの人か先生に知らせてね。'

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

type SettingsData = { settings: GoalSettings | null; error: string }

// 読めないときは settings を null にして、設定の画面を出さない
function readSettings(): SettingsData {
  try {
    return { settings: loadGoalSettings(), error: '' }
  } catch {
    return { settings: null, error: SETTINGS_LOAD_ERROR }
  }
}

type Screen = 'today' | 'add' | 'week' | 'goal' | 'goal-settings'

export default function App() {
  const [screen, setScreen] = useState<Screen>('today')
  const [data, setData] = useState(readAll)
  const [goalData, setGoalData] = useState(readGoal)
  const [settingsData, setSettingsData] = useState(readSettings)
  // 「目標を決める」画面に出す、設定を保存した後の知らせ
  const [notice, setNotice] = useState('')

  // 別のタブで記録や目標が変わったら、読み直す
  useEffect(() => {
    const reload = () => {
      setData(readAll())
      setGoalData(readGoal())
      setSettingsData(readSettings())
    }
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [])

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

  // 目標を保存して「今日」に戻る。失敗したら、入力した画面のまま知らせる。
  function decideGoal(input: GoalInput) {
    try {
      setGoalData({ goal: saveGoal(input), broken: false, error: '' })
      setScreen('today')
    } catch {
      const now = readGoal()
      setGoalData(now.broken ? now : { ...now, error: SAVE_ERROR })
    }
  }

  // 設定を保存して「目標を決める」に戻る。失敗したら、選んだ画面のまま知らせる。
  function decideSettings(settings: GoalSettings) {
    try {
      setSettingsData({ settings: saveGoalSettings(settings), error: '' })
      setNotice('今日の目標の設定を決めました。')
      setScreen('goal')
    } catch {
      const now = readSettings()
      setSettingsData(now.settings === null ? now : { ...now, error: SAVE_ERROR })
    }
  }

  return (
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

      {screen === 'today' && (
        <>
          {!goalData.broken && (
            <button
              type="button"
              className="big-goal"
              onClick={() => {
                setNotice('')
                setScreen('goal')
              }}
            >
              <span>{goalData.goal?.title ?? '目標を決める。ここを押してね！'}</span>
              <span aria-hidden="true">&gt;</span>
            </button>
          )}
          <button type="button" onClick={() => setScreen('add')}>
            あとから入力
          </button>
        </>
      )}

      {screen === 'goal' && (
        <>
          <button type="button" onClick={() => setScreen('today')}>
            もどる
          </button>
          <h2 className="screen-title">目標を決める</h2>
          {!goalData.broken && (
            <GoalForm
              goal={goalData.goal}
              onSave={decideGoal}
              onOpenSettings={() => {
                setNotice('')
                setScreen('goal-settings')
              }}
            />
          )}
          <output>{notice}</output>
        </>
      )}

      {screen === 'goal-settings' && (
        <>
          <button type="button" onClick={() => setScreen('goal')}>
            もどる
          </button>
          <h2 className="screen-title">今日の目標の設定</h2>
          {settingsData.settings && (
            <GoalSettingsForm settings={settingsData.settings} onSave={decideSettings} />
          )}
        </>
      )}

      {/* 読めないときは、「0分」のように見せない */}
      {screen === 'week' && !data.broken && <WeekSummary records={data.records} />}

      {screen === 'add' && (
        <>
          <button type="button" onClick={() => setScreen('today')}>
            もどる
          </button>
          {/* 読めないときは、「記録が無い」ように見せず、入力も出さない */}
          {!data.broken && (
            <>
              <AddRecord onAdd={(record) => change(() => addRecord(record))} />
              <RecordList
                records={data.records}
                onDelete={(id) => change(() => deleteRecord(id))}
              />
            </>
          )}
        </>
      )}

      {/* 入力中は出さない。日付の「今日」ボタンと、タブの「今日」を押しまちがえないため */}
      {(screen === 'today' || screen === 'week') && (
        <nav className="tabs">
          <button
            type="button"
            aria-current={screen === 'today' ? 'page' : undefined}
            onClick={() => setScreen('today')}
          >
            今日
          </button>
          <button
            type="button"
            aria-current={screen === 'week' ? 'page' : undefined}
            onClick={() => setScreen('week')}
          >
            1週間
          </button>
        </nav>
      )}
    </main>
  )
}
