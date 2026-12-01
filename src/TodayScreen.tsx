// 「今日」の画面。上から、大きい目標、今日の目標、計測、あとから入力、今日咲いた花。
import Flower from './Flower.tsx'
import Timer from './Timer.tsx'
import TodayGoal from './TodayGoal.tsx'
import { recordsIn } from './records.ts'
import type { Screen } from './screens.ts'
import type { StudyData } from './useStudyData.ts'

type Props = {
  study: StudyData
  notice: string // 「記録しました」などの知らせ
  onNotice: (message: string) => void
  go: (screen: Screen) => void
}

export default function TodayScreen({ study, notice, onNotice, go }: Props) {
  const { data, goalData, timerData, today, todayGoal, todayFlowers } = study

  return (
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
          onSkip={study.skip}
        />
      )}
      <output>{notice}</output>
      {/* 記録か計測が読めないときは、はかれないようにする */}
      {!data.broken && !timerData.broken && (
        <Timer
          timer={timerData.timer}
          goalSubject={todayGoal?.subject}
          onStart={(subject) => {
            onNotice('')
            study.start(subject)
          }}
          onStop={study.stop}
          onSave={(record) => {
            const message = study.saveMeasured(record)
            if (message !== null) onNotice(message)
          }}
          onDiscard={(startedAt) => {
            if (window.confirm('はかった時間を、記録しないで消しますか？')) {
              study.discard(startedAt)
            }
          }}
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
  )
}
