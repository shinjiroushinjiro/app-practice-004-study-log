// 記録の入力欄の部品。「あとから入力」と、はかった後の欄で、同じ形にするためにまとめる。
import { useId } from 'react'
import type { CSSProperties } from 'react'
import CharCounter from './CharCounter.tsx'
import { MAX_MEMO_LENGTH, MAX_MINUTES } from './records.ts'
import type { SubjectId } from './records.ts'
import { useSubjects } from './useSubjects.ts'
import { MINUTE_CHOICES, ignoreEnter, minutesOf } from './recordInput.ts'
import type { TimeValue } from './recordInput.ts'

type SubjectPickerProps = {
  value: SubjectId | null
  keep: SubjectId[] // 非表示でも出す教科
  onChange: (id: SubjectId) => void
}

export function SubjectPicker({ value, keep, onChange }: SubjectPickerProps) {
  const { shown } = useSubjects()
  return (
    <fieldset>
      <legend>教科</legend>
      <div className="choices">
        {shown(value ? [value, ...keep] : keep).map((s) => (
          <button
            key={s.id}
            type="button"
            className="choice subject"
            // 下の線は教科の色。選んだときの色は、index.css が --color と --tint から決める
            style={{ borderBottomColor: s.color, '--color': s.color, '--tint': s.tint } as CSSProperties}
            aria-pressed={value === s.id}
            onClick={() => onChange(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

type NumberFieldProps = {
  label: string
  value: string
  onChange: (text: string) => void
  onFocus?: () => void
}

// 数字を打つ欄
export function NumberField({ label, value, onChange, onFocus }: NumberFieldProps) {
  return (
    <label>
      {label}
      <input
        type="text"
        inputMode="numeric"
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={ignoreEnter}
      />
    </label>
  )
}

export function TimePicker({
  value,
  onChange,
}: {
  value: TimeValue
  onChange: (next: TimeValue) => void
}) {
  const { choice, hourText, minuteText } = value
  const error = choice === 'other' && hourText + minuteText !== '' && minutesOf(value) === null
  return (
    <fieldset>
      <legend>勉強した時間</legend>
      <div className="choices three">
        {MINUTE_CHOICES.map((m) => (
          <button
            key={m}
            type="button"
            className="choice"
            aria-pressed={choice === m}
            onClick={() => onChange({ ...value, choice: m })}
          >
            {m === 60 ? '1時間' : `${m}分`}
          </button>
        ))}
        <button
          type="button"
          className="choice"
          aria-pressed={choice === 'other'}
          onClick={() => onChange({ ...value, choice: 'other' })}
        >
          他
        </button>
      </div>
      {choice === 'other' && (
        <div className="fields">
          <NumberField
            label="時間"
            value={hourText}
            onChange={(text) => onChange({ ...value, hourText: text })}
          />
          <NumberField
            label="分"
            value={minuteText}
            onChange={(text) => onChange({ ...value, minuteText: text })}
          />
        </div>
      )}
      {error && (
        <p className="error">
          「時間」の欄は 0〜{MAX_MINUTES / 60}、「分」の欄は 0〜59 を入れてね。ぜんぶで 1分〜{MAX_MINUTES / 60}時間までだよ。
        </p>
      )}
    </fieldset>
  )
}

export function MemoField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const counterId = useId()
  return (
    <>
      <label>
        一言メモ
        <span className="hint">（まとめの紙にのります）</span>
        <input
          type="text"
          maxLength={MAX_MEMO_LENGTH}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={ignoreEnter}
          aria-describedby={counterId}
        />
      </label>
      <CharCounter id={counterId} length={value.length} max={MAX_MEMO_LENGTH} />
    </>
  )
}
