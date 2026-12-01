// どの画面からも、表示の設定に合わせた項目の一覧と名前を使えるようにする。
// App が DisplayContext に今の設定を入れ、画面の部品は useSubjects() で読む。
import { createContext, useContext } from 'react'
import { DEFAULT_DISPLAY, subjectsFor } from './display.ts'
import { subjectName } from './records.ts'
import type { SubjectId } from './records.ts'

export const DisplayContext = createContext(DEFAULT_DISPLAY)

export function useSubjects() {
  const display = useContext(DisplayContext)
  const all = subjectsFor(display)
  return {
    mathName: display.mathName,
    nameOf: (id: SubjectId) => subjectName(id, display.mathName),
    // 表示する項目と、非表示でも used に入っている項目（過去の記録を見せるため）
    shown: (used: SubjectId[] = []) => all.filter((s) => s.visible || used.includes(s.id)),
  }
}
