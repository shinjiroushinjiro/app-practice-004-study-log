// 教科のボタン。「あとから入力」「はかった後」「1週間」で同じ見た目にするための部品。
// 色（下の線、選んだときの枠と塗り）は、ここで必ず渡すので、渡し忘れで白抜けにならない。
import { subjectButtonStyle } from './subjectStyle.ts'

type Props = {
  subject: { label: string; color: string; tint: string }
  pressed: boolean // 選んでいるか
  onClick: () => void
}

export default function SubjectButton({ subject, pressed, onClick }: Props) {
  return (
    <button
      type="button"
      className="choice subject"
      style={subjectButtonStyle(subject)}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {subject.label}
    </button>
  )
}
