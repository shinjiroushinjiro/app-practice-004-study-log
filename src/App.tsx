// アプリの一番外側。どの画面を出すかを決める。
// データと操作は useStudyData.ts、「今日」の画面は TodayScreen.tsx にある。
import { useEffect, useRef, useState } from 'react'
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
import { TITLES } from './screens.ts'
import type { Screen } from './screens.ts'
import { useStudyData } from './useStudyData.ts'
import { DisplayContext } from './useSubjects.ts'

// 上に「もどる」がある画面の、共通の部分
function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button type="button" onClick={onBack}>
      もどる
    </button>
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

  // はかり終わった後の入力欄は「今日」の画面だが、何の画面か分かる見出しにする
  const confirming = screen === 'today' && !!study.timerData.timer?.stoppedAt && !data.broken

  // 画面を移ったら（「おわる」で入力欄に変わったときも）、見出しにフォーカスを移す。
  // 読み上げやキーボードで、画面が変わったと分かるように。最初の表示では移さない
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headingRef.current?.focus({ preventScroll: true })
  }, [screen, confirming])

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
        <h1 ref={headingRef} tabIndex={-1}>
          {confirming ? 'はかった時間を記録' : TITLES[screen]}
        </h1>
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
            <BackButton onBack={() => go('today')} />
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
            <BackButton onBack={() => go('goal')} />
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
            <BackButton onBack={() => go('report')} />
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
              <p>今は花畑を出せません。</p>
            </>
          ))}

        {study.cleared && (
          <ClearedPopup cleared={study.cleared} today={today} onClose={study.closeCleared} />
        )}

        <Tabs current={screen} onSelect={go} onBack={() => go(addFrom)} />
      </main>
    </DisplayContext>
  )
}
