/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 学習用: CSP（外から来たものを制限する決まり）を、npm run preview だけで試す。公開（デプロイ）はしない。
// Report-Only で全画面を操作して違反が無いと確かめたので、本物（違反を止める）に切り替えた。
// 開発サーバー（npm run dev）には付けない。更新の仕組みが、インラインのスクリプトを使うため。
const CSP = [
  "default-src 'self'", // 自分のサイトからのものだけ
  "script-src 'self'",
  "style-src 'self'", // style 属性（花や教科ボタンの色）が引っかかるか、ここで確かめる
  "img-src 'self' data:",
  "connect-src 'none'", // このアプリは外へ通信しない
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

export default defineConfig({
  plugins: [react()],
  // ポートは 5173 に固定する。使用中なら、別の番号に逃げずに失敗させる。
  server: { port: 5173, strictPort: true },
  preview: {
    port: 5173,
    strictPort: true,
    host: '127.0.0.1', // このパソコンだけ
    headers: { 'Content-Security-Policy': CSP },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
  },
})
