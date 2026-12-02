// 計測（はかる）の状態と操作。useStudyData.ts から使う。
// 記録を足す `add` や、記録の一覧を書きかえる `setData` は、使う側から受け取る。
import { useCallback, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { SAVE_ERROR, readRecords, readTimer } from './loaders.ts'
import type { RecordsData } from './loaders.ts'
import { formatDate, subjectName } from './records.ts'
import type { MathName, StudyRecord } from './records.ts'
import { clearTimer, continueTimer, pauseTimer, resumeTimer, startTimer, stopTimer } from './storage.ts'
import type { TimerState } from './timer.ts'

const TIMER_DONE_ELSEWHERE = 'この計測は、別の画面で記録か取り消しが済んでいます。'
const TIMER_CHANGED_ELSEWHERE = 'この計測は、別の画面で続きをはかりました。時間をたしかめてね。'
const TIMER_ALREADY_SAVED = 'この時間は、もう記録できています。'
const TIMER_NOT_CLEARED =
  '記録はできました。片付けができなかったので、もう一度「記録する」を押してね。'

type Inputs = {
  setData: Dispatch<SetStateAction<RecordsData>> // 記録の一覧と知らせを書きかえる
  add: (record: StudyRecord) => boolean // 記録を足す。失敗したら false
  mathName: MathName // 記録しましたの知らせで使う教科の名前
}

export function useTimer({ setData, add, mathName }: Inputs) {
  const [timerData, setTimerData] = useState(readTimer)

  // 別のタブで変わったときに、読み直す
  const reloadTimer = useCallback(() => setTimerData(readTimer()), [])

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
    const name = subjectName(record.subject, mathName)
    return `記録しました（${formatDate(record.date)} ${name} ${record.minutes}分）`
  }

  return { timerData, reloadTimer, start, pause, resume, stop, discard, keepMeasuring, saveMeasured }
}
