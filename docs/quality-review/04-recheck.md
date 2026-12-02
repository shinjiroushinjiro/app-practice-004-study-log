# 第 4 回: 完成後の再チェック（2026-12-02、#166）

対象: 第 3 回（#143）のあとに変わったコード（main の 2026-12-02 時点）。変わったのは `src` の 17 ファイル、約 330 行増・約 130 行減。React + TypeScript + Vite だけ（バックエンド・通信・ログインは無い）。

変わった所: `ErrorBoundary.tsx`（新規）、`useTimer.ts`（`useStudyData` から分離）、`SubjectButton.tsx`（新規）、`recordInput.ts`（日付の知らせを `AddRecord` から移動）、`records.ts`（`newId`）、`App.tsx`（見出しへのフォーカス）、`Tabs.tsx`、`vite.config.ts`（preview の CSP）。

## 1. 結果の表
| 確認 | 結果 |
|---|---|
| `npm run lint`（型チェック込み） | 通った |
| 使いやすさの自動チェック（jsx-a11y、`label-has-associated-control`、`exhaustive-deps`） | 0 件 |
| `npm test` | 17 ファイル、145 件、すべて通った |
| `npm run build` | 通った。JS 264.35 kB（gzip 82.88 kB） |
| `npm audit` | 脆弱性 0 件 |
| `npm outdated` | 3 件（`oxlint` 1.96.0 と `vite` 8.4.1 が新しい patch/minor、`@types/node` は Node 24 に合わせた正しい版）。更新は外部パッケージのルールで、承認が要るので行っていない |
| 外部パッケージ | #143 から増えていない（`package.json`・`package-lock.json` に差分なし） |
| 道具 | oxlint 1.95.0、TypeScript 7.0.2、vitest 5.1.2、Vite 8.4.0 |

## 2. 全体の評価
- よい所: 分けた部品（`useTimer`、`SubjectButton`、`dateErrorOf`）は、元の動きを保っている（既存のテストが通る）。`newId` は `crypto.randomUUID` が無い場合の代わりを持ち、テストがある。`ErrorBoundary` は記録を消さず、読み直すだけ。CSP は `preview` だけで、`index.html` にインラインのスクリプトは無い。
- 弱い所: 実際のブラウザでの確認（`ErrorBoundary` の表示、見出しへのフォーカス）は、していない。

## 3. 見つけたこと
### まちがい
なし。

### 標準から外れている・整理
| 場所 | 内容 | 状況 |
|---|---|---|
| `useStudyData.ts` の `// ---- 計測 ----` | `useTimer` に分けたあと、見出しだけが残って、下に何も無い | **直した**（この PR） |
| `docs/progress.md` | 「入力欄の id・name は別の Issue で直す」と書いたが、見送りと決めたので事実と合わない | **直した**（この PR） |
| `docs/quality-review.md` | 165 行で、目安の 100 行を超えていた。CSP の項目も古い | **直した**（この PR。各機能の記録を `00-per-feature-logs.md` に移した） |
| 入力欄に `id`・`name` が無い（Chrome の Issues の注意） | 自動入力や読み上げで、欄を見分けにくい | **見送り**（ユーザーの判断。このアプリは住所などを入れない。実害は小さい） |

### 今後の改善
- `ErrorBoundary` は、描く途中の例外だけを受け止める。クリックなどの操作の中や、非同期の例外は受け止めない（React の仕様）。今の操作は保存失敗を自分で扱っているので、実害は見つけていない。
- CSP は `preview` だけ。公開（デプロイ）しないので、`index.html` やサーバーには入れていない。公開するなら、ヘッダーで入れる（`<meta>` では Report-Only が使えない）。
- 長い関数: `useStudyData` 225 行（#143 では 241）、`AddRecord` 174 行のファイル、`App` 178 行のファイル。

## 4. セキュリティの見方（変更分）
- 新しい外部通信、`innerHTML`・`eval` などの危険な API、秘密情報・個人情報: **無い**（差分と `index.html` を読んだ。秘密情報らしい文字列の検索も 0 件）。
- `newId` の代わりの作り方は `crypto.getRandomValues`（暗号用の乱数）。ID を推測されても困る場面は無い。
- CSP（本物）で止めた状態で、ユーザーが全画面を操作して、違反と表示の崩れは無かった（操作した範囲のみ）。

## 5. 確認していないこと
- 実際のブラウザでの `ErrorBoundary` の表示と、見出しへのフォーカスの見え方（枠の出方）。
- 画面の読み上げ道具での操作、本物のスマホ（技術的にできないと決めた）。
