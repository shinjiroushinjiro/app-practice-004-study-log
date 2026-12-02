// 画面を描く途中で例外が出たとき、真っ白にならないようにする部品。
// 保存した記録は消さない（読み直すだけ）。例外を受け止められるのは、クラスの部品だけ。
import { Component } from 'react'
import type { ReactNode } from 'react'

type State = { failed: boolean }

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('画面でエラーが起きました', error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main role="alert">
        <h1>うまく表示できませんでした</h1>
        <p>記録は消えていないよ。もう一度読み込んでみてね。</p>
        <button type="button" className="primary" onClick={() => location.reload()}>
          読み込み直す
        </button>
      </main>
    )
  }
}
