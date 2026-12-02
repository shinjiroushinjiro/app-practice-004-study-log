// 表示する項目の設定（保護者向け）の形と決まり。画面や保存のことは書かない。
import { MAIN_SUBJECTS, SUBJECTS, subjectName } from './records.ts'
import type { MathName, SubjectId } from './records.ts'

export type DisplaySettings = {
  visible: SubjectId[] // 表示する項目。1 つ以上
  mathName: MathName // 「算数」か「数学」
}

// 一度も変えていないときは、5 教科だけを表示する
export const DEFAULT_DISPLAY: DisplaySettings = { visible: MAIN_SUBJECTS, mathName: '算数' }

// 全部の項目。名前と、表示するかを、設定に合わせる
export function subjectsFor(display: DisplaySettings) {
  return SUBJECTS.map((s) => ({
    id: s.id,
    color: s.color,
    tint: s.tint,
    label: subjectName(s.id, display.mathName),
    visible: display.visible.includes(s.id),
  }))
}
