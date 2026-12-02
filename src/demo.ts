// 開発中に画面を確かめるための、架空のテスト用の記録。公開する版（build）には入らない。
// http://localhost:5173/?demo=on で入れ、?demo=off で入れる前の内容に戻す。
// 花の数を決めたいときは、?demo=on&flowers=10 のように書く（景色の段階を見るため。下の花の数の決まりを読むこと）。
import type { DailyGoals } from './goals.ts'
import { dayBefore, toDateString } from './records.ts'
import type { StudyRecord, SubjectId } from './records.ts'
import { replaceWithDemo, restoreFromDemo } from './storage.ts'

// 過去の 37 日は 4 輪ずつ（目標 3 つ + 特別な花）、今日は 2 輪で、合わせて 150 輪
const PAST_DAYS = 37
const TODAY_FLOWERS = 2
const DAILY_FLOWERS = 4

// 花の数から、過去の日数を決める。今日 2 輪 + 4 輪ずつなので、2・6・10・14・…・50・…の数はちょうどになる。
// それ以外は、その数以上で一番近い数になる（例: 20 を頼むと 22 輪）
export function pastDaysFor(flowers: number): number {
  return Math.max(Math.ceil((flowers - TODAY_FLOWERS) / DAILY_FLOWERS), 0)
}

const SUBJECT_CYCLE: SubjectId[] = ['kokugo', 'sansu', 'eigo', 'rika', 'shakai']

const MEMOS = [
  '（テスト）漢字を10こ練習した',
  '（テスト）分数のたし算をふくしゅうした',
  '（テスト）英単語を声に出して読んだ',
  '（テスト）植物のつくりをノートにまとめた',
  '（テスト）都道府県の場所をたしかめた',
  // はみ出さないかを見るための、50 文字のメモ
  '（テスト）長いメモ。算数の文章問題を図にかいて考えたら、前よりも早く答えが出せるようになりましたよ。',
]

export function demoData(now: Date, pastDays = PAST_DAYS) {
  const today = toDateString(now)
  const dates = [today]
  for (let i = 0; i < pastDays; i++) dates.push(dayBefore(dates[i]))

  const records: StudyRecord[] = []
  const goals: DailyGoals = {}

  dates.forEach((date, ago) => {
    const subject = SUBJECT_CYCLE[ago % 5]
    const another = SUBJECT_CYCLE[(ago + 2) % 5]
    goals[date] = { totalMinutes: 10, subject, subjectMinutes: 10, memoTopic: 'review' }

    const [year, month, day] = date.split('-').map(Number)
    const later = ago > 0 && ago % 9 === 0 // ときどき「あとで記録」にする
    const add = (n: number, s: SubjectId, minutes: number, memo?: string) => {
      // 入力した日時。今日の分は、今より少し前にする
      const createdAt =
        ago === 0
          ? new Date(now.getTime() - (3 - n) * 60_000)
          : new Date(year, month - 1, day + (later ? 1 : 0), 17, n)
      records.push({
        id: `demo-${date}-${n}`,
        subject: s,
        minutes,
        date,
        createdAt: createdAt.toISOString(),
        ...(memo && { memo }),
      })
    }

    add(1, another, 10 + (ago % 3) * 5)
    // 今日は一言メモを書かず、目標を 1 つ残す
    add(2, subject, 10 + (ago % 4) * 5, ago === 0 ? undefined : MEMOS[ago % MEMOS.length])
    // 目標ができた後の記録は花を増やさないので、時間の差を付けるのに足す
    if (ago > 0 && ago % 4 === 0) add(3, ago % 8 === 0 ? 'test' : 'other', 30)
  })

  return {
    records,
    goal: { title: '（テスト）苦手な分数をできるようにする', startDate: dates[pastDays] },
    goals,
  }
}

export function runDemo(mode: string, flowersText: string | null = null) {
  if (mode === 'on') {
    // 花の数の指定（開発中だけ）。書かなければ 150 輪
    let pastDays = PAST_DAYS
    if (flowersText !== null) {
      const flowers = Number(flowersText)
      if (!Number.isInteger(flowers) || flowers < TODAY_FLOWERS || flowers > 600) {
        window.alert('flowers には、2〜600 の整数を書いてください（例: ?demo=on&flowers=10）。何も変えていません。')
        return
      }
      pastDays = pastDaysFor(flowers)
    }
    const ok = window.confirm(
      '今の保存内容を控えて、架空のテスト用の記録に入れ替えます。よいですか？\n（?demo=off で元に戻せます）',
    )
    if (!ok) return
    const { records, goal, goals } = demoData(new Date(), pastDays)
    replaceWithDemo(records, goal, goals)
  }
  if (mode === 'off') {
    if (!window.confirm('テスト中に入れた内容は消えて、入れる前の内容に戻ります。よいですか？')) return
    window.alert(
      restoreFromDemo() ? '入れる前の内容に戻しました。' : '戻す控えがありません。何も変えていません。',
    )
  }
}
