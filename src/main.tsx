import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import ErrorBoundary from './ErrorBoundary.tsx'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('index.html に id="root" の要素がありません')

function render(element: HTMLElement) {
  createRoot(element).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  )
}

// 開発中だけ: ?demo=on / ?demo=off で、テスト用の記録を出し入れする
const demo = import.meta.env.DEV ? new URLSearchParams(location.search).get('demo') : null
if (import.meta.env.DEV && demo) {
  void import('./demo.ts')
    .then(({ runDemo }) => runDemo(demo, new URLSearchParams(location.search).get('flowers')))
    .catch((error: unknown) => window.alert(`テスト用の記録を出し入れできませんでした: ${error}`))
    .finally(() => {
      history.replaceState(null, '', location.pathname) // 読み直しで、もう一度動かないようにする
      render(root) // 失敗しても、画面は出す
    })
} else {
  render(root)
}
