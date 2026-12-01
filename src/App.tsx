// アプリの一番外側。どの画面を出すかを決める。
// データと操作は useStudyData.ts、「今日」の画面は TodayScreen.tsx にある。
import { useState } from 'react'
import AddRecord from './AddRecord.tsx'
import ClearedPopup from './ClearedPopup.tsx'
import ErrorMessages from './ErrorMessages.tsx'
import Garden from './Garden.tsx'
import GoalForm from './GoalForm.tsx'
import GoalSettingsForm from './GoalSettingsForm.tsx'
import ParentSettings from './ParentSettings.tsx'
import RecordList from './RecordList.tsx'
import ReportSheet from './ReportSheet.tsx'
import Tabs from './Tabs.tsx'
import TodayScreen from './TodayScreen.tsx'
import WeekSummary from './WeekSummary.tsx'
import type { Screen } from './screens.ts'
import { useStudyData } from './useStudyData.ts'
import { DisplayContext } from './useSubjects.ts'

// 上に「もどる」と画面の名前がある画面の、共通の部分
function BackHeader({ title, onBack }: { title?: string; onBack: () => void }) {
  return (
    <>
      <button type="button" onClick={onBack}>
        もどる
      </button>
      {title && <h2 className="screen-title">{title}</h2>}
    </>
  )
}

export default function App() {
  const study = useStudyData()
  const { data, goalData, settingsData, displayData, dailyData, today } = study
  const { display } = displayData
  const [screen, setScreen] = useState<Screen>('today')
  // 「目標を決める」と「今日」に出す知らせ。画面を移ると消す
  const [notice, setNotice] = useState('')
  // 「あとから入力」の「もどる」で戻る画面
  const [addFrom, setAddFrom] = useState<Screen>('today')

  // 画面を移る。前の画面の知らせと「保存できませんでした」は消す
  function go(next: Screen) {
    study.clearSaveErrors()
    setNotice('')
    if (next === 'add') setAddFrom(screen)
    setScreen(next)
  }

  return (
    <DisplayContext value={display}>
      <main>
        <h1>勉強きろく</h1>
        <ErrorMessages
          messages={[
            data.error,
            goalData.error,
            settingsData.error,
            dailyData.error,
            study.timerData.error,
            displayData.error,
          ]}
        />

        {screen === 'today' && (
          <TodayScreen study={study} notice={notice} onNotice={setNotice} go={go} />
        )}

        {screen === 'add' && (
          <>
            <BackHeader onBack={() => go(addFrom)} />
            {/* 読めないときは、「記録が無い」ように見せず、入力も出さない */}
            {!data.broken && (
              <>
                <AddRecord onAdd={study.add} goals={dailyData.goals} />
                <RecordList records={data.records} onDelete={study.remove} />
              </>
            )}
          </>
        )}

        {screen === 'goal' && (
          <>
            <BackHeader title="目標を決める" onBack={() => go('today')} />
            {!goalData.broken && (
              <GoalForm
                // 別のタブで目標が変わったら、入力欄を作り直す（古い内容で上書きしないため）
                key={goalData.goal?.title ?? ''}
                goal={goalData.goal}
                // 保存できたら「今日」へ。失敗したら、入力した画面のまま
                onSave={(input) => {
                  if (study.decideGoal(input)) go('today')
                }}
                onOpenSettings={() => go('goal-settings')}
              />
            )}
            <output>{notice}</output>
          </>
        )}

        {screen === 'goal-settings' && (
          <>
            <BackHeader title="今日の目標の設定" onBack={() => go('goal')} />
            {settingsData.settings && (
              <GoalSettingsForm
                key={JSON.stringify([settingsData.settings, display.visible])}
                settings={settingsData.settings}
                appliesToday={study.canRemake}
                // 保存できたら「目標を決める」へ戻って知らせる
                onSave={(settings) => {
                  const message = study.decideSettings(settings)
                  if (message === null) return
                  setNotice(message)
                  setScreen('goal')
                }}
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
            <BackHeader title="保護者の方へ" onBack={() => go('report')} />
            {!displayData.broken && (
              <ParentSettings display={display} onChange={study.changeDisplay} />
            )}
          </>
        )}

        {/* 読めないときは、花が無いように見せない */}
        {screen === 'garden' &&
          (!data.broken && dailyData.goals ? (
            <Garden records={data.records} goals={dailyData.goals} today={today} />
          ) : (
            <>
              <h2 className="screen-title">花畑</h2>
              <p>今は花畑を出せません。</p>
            </>
          ))}

        {study.cleared && (
          <ClearedPopup cleared={study.cleared} today={today} onClose={study.closeCleared} />
        )}

        <Tabs current={screen} onSelect={go} />
      </main>
    </DisplayContext>
  )
}
