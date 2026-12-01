// 最近入力した記録の一覧と「消す」ボタン。
import {
  RECENT_COUNT,
  formatDate,
  isLater,
  recentRecords,
  subjectOf,
  toDateString,
} from './records.ts'
import type { StudyRecord } from './records.ts'
import { useSubjects } from './useSubjects.ts'

type Props = {
  records: StudyRecord[]
  onDelete: (id: string) => void
}

export default function RecordList({ records, onDelete }: Props) {
  const { nameOf } = useSubjects()
  const recent = recentRecords(records)

  function handleDelete(record: StudyRecord, text: string) {
    const memo = record.memo ? `\nメモ: ${record.memo}` : ''
    if (window.confirm(`${text}${memo}\nこの記録を消しますか？`)) onDelete(record.id)
  }

  return (
    <section>
      <h2>
        最近の記録<span className="hint">（{RECENT_COUNT}件まで）</span>
      </h2>
      {recent.length === 0 && <p>まだ記録はありません。</p>}
      <ul className="records">
        {recent.map((record) => {
          const subject = subjectOf(record.subject)
          const text = `${formatDate(record.date)} ${nameOf(record.subject)} ${record.minutes}分`
          return (
            <li key={record.id} style={{ borderLeftColor: subject.color }}>
              <span>
                {text}
                {record.memo && <span className="memo">{record.memo}</span>}
                {isLater(record) && (
                  <span className="later">
                    あとで記録（{formatDate(toDateString(new Date(record.createdAt)))}に入力）
                  </span>
                )}
              </span>
              <button
                type="button"
                aria-label={`${text}を消す`}
                onClick={() => handleDelete(record, text)}
              >
                消す
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
