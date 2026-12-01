// 保護者向けの設定。押すとすぐ保存する。パスワードは付けず、注意書きを出す。
import { subjectsFor } from './display.ts'
import type { DisplaySettings } from './display.ts'
import type { MathName, SubjectId } from './records.ts'

const MATH_NAMES: MathName[] = ['算数', '数学']

type Props = {
  display: DisplaySettings
  onChange: (next: DisplaySettings) => void
}

export default function ParentSettings({ display, onChange }: Props) {
  const subjects = subjectsFor(display)
  const onlyOne = display.visible.length === 1

  function toggle(id: SubjectId) {
    // 一覧の順にそろえて保存する
    const visible = subjects.filter((s) => (s.id === id ? !s.visible : s.visible)).map((s) => s.id)
    onChange({ ...display, visible })
  }

  return (
    <section>
      <p className="parent-notice">保護者の方と一緒に操作してください。</p>

      <fieldset>
        <legend>表示する項目</legend>
        <div className="checks">
          {subjects.map((s) => (
            <label key={s.id}>
              <input
                type="checkbox"
                checked={s.visible}
                // 最後の 1 つは外せない
                disabled={s.visible && onlyOne}
                onChange={() => toggle(s.id)}
              />
              {s.label}
            </label>
          ))}
        </div>
        <p>1つは必ず表示します。非表示にしても、記録は消えません。</p>
      </fieldset>

      <fieldset>
        <legend>教科の名前</legend>
        <div className="choices three">
          {MATH_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              className="choice"
              aria-pressed={display.mathName === name}
              onClick={() => onChange({ ...display, mathName: name })}
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
    </section>
  )
}
