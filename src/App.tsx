// アプリの一番外側。どの画面を出すかと、記録の一覧を持つ。
import { useEffect, useState } from 'react'
import AddRecord from './AddRecord.tsx'
import RecordList from './RecordList.tsx'
import WeekSummary from './WeekSummary.tsx'
import type { StudyRecord } from './records.ts'
import { addRecord, deleteRecord, loadRecords } from './storage.ts'

const LOAD_ERROR = '記録を読みこめませんでした。おうちの人か先生に知らせてね。'
const SAVE_ERROR = '保存できませんでした。画面を開き直して、もう一度ためしてね。'

type Data = { records: StudyRecord[]; broken: boolean; error: string }

function readAll(): Data {
  try {
    return { records: loadRecords(), broken: false, error: '' }
  } catch {
    return { records: [], broken: true, error: LOAD_ERROR }
  }
}

export default function App() {
  const [screen, setScreen] = useState<'today' | 'add' | 'week'>('today')
  const [data, setData] = useState(readAll)

  // 別のタブで記録が変わったら、読み直す
  useEffect(() => {
    const reload = () => setData(readAll())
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

  return (
    <main>
      <h1>勉強きろく</h1>
      {data.error && (
        <p role="alert" className="error">
          {data.error}
        </p>
      )}

      {screen === 'today' && (
        <button type="button" onClick={() => setScreen('add')}>
          あとから入力
        </button>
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
      {screen !== 'add' && (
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
