// 「今日の目標の設定」画面の入力欄。教科のチェック → 時間のチェック → 決める。
import { useState } from 'react'
import type { FormEvent } from 'react'
import { GOAL_MINUTES } from './goals.ts'
import type { GoalSettings } from './goals.ts'
import { SUBJECTS } from './records.ts'
import { useSubjects } from './useSubjects.ts'

type Props = {
  settings: GoalSettings // 今の設定
  appliesToday: boolean // 決めると、今日の目標も作り直すか
  onSave: (settings: GoalSettings) => void
}

// 付いていれば外し、付いていなければ足す
function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

export default function GoalSettingsForm({ settings, appliesToday, onSave }: Props) {
  const { shown } = useSubjects()
  const items = shown() // 表示している項目だけを選べる
  // 画面には表示している項目だけを出す。チェックした教科が全部非表示なら、
  // 実際の目標の作り方に合わせて、全部にチェックを付けて見せる
  const visibleChecked = settings.subjects.filter((id) => items.some((s) => s.id === id))
  const checked = visibleChecked.length > 0 ? visibleChecked : items.map((s) => s.id)
  const [subjects, setSubjects] = useState(checked)
  const [minutes, setMinutes] = useState(settings.minutes)

  // 足りないものを、ボタンを押す前に知らせる
  const missing = [
    ...(subjects.length === 0 ? ['教科'] : []),
    ...(minutes.length === 0 ? ['時間'] : []),
  ]
  const ready = missing.length === 0
  // 決めずに「もどる」と消えるので、変えたら知らせる
  const changed =
    subjects.length !== checked.length ||
    minutes.length !== settings.minutes.length ||
    subjects.some((id) => !checked.includes(id)) ||
    minutes.some((m) => !settings.minutes.includes(m))

  function handleSubmit(event: FormEvent) {
    event.preventDefault() // ページの読み直しを止める
    if (!ready) return
    const touched =
      subjects.length !== checked.length || subjects.some((id) => !checked.includes(id))
    // チェックした順ではなく、画面に並んでいる順で保存する
    onSave({
      // 非表示の項目のチェックは、そのまま残す（再表示したときに戻るように）
      // 教科のチェックを触っていなければ、元のまま（自動で付けて見せた分は保存しない）
      subjects: !touched
        ? settings.subjects
        : SUBJECTS.map((s) => s.id).filter((id) =>
            items.some((s) => s.id === id) ? subjects.includes(id) : settings.subjects.includes(id),
          ),
      minutes: GOAL_MINUTES.filter((m) => minutes.includes(m)),
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset>
        <legend>教科</legend>
        <div className="checks">
          {items.map((s) => (
            <label key={s.id}>
              <input
                type="checkbox"
                checked={subjects.includes(s.id)}
                onChange={() => setSubjects(toggle(subjects, s.id))}
              />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>時間</legend>
        <div className="checks">
          {GOAL_MINUTES.map((m) => (
            <label key={m}>
              <input
                type="checkbox"
                checked={minutes.includes(m)}
                onChange={() => setMinutes(toggle(minutes, m))}
              />
              {m}分
            </label>
          ))}
        </div>
      </fieldset>

      <p>
        {appliesToday
          ? '「決める」を押すと、今日の目標から変わります。'
          : '変えた内容は、まだ目標が決まっていない日から使います。'}
      </p>
      {!ready && <p className="summary">{missing.join('と')}を 1 つ以上えらんでね。</p>}
      {ready && changed && <p className="summary">「決める」を押すまで、変わりません。</p>}
      <button type="submit" className="primary" disabled={!ready}>
        決める
      </button>
    </form>
  )
}
