# コードの地図

直したいことがあるときに、どのファイルを開くかの案内です。ファイルは `src/` にあります。

## まず読むもの
| ファイル | 役割 |
|---|---|
| `App.tsx` | どの画面を出すかを決める |
| `useStudyData.ts` | アプリが持つデータと、それを変える操作 |
| `useTimer.ts` | 計測（はかる）の状態と操作（始める・止める・続ける・記録にする）。`useStudyData.ts` から呼ばれ、記録を足す `add` などを受け取る |
| `storage.ts` | ブラウザの保存場所への読み書き（ここ以外は触らない） |

「記録する」を押してから保存されるまで:
- あとから入力: `AddRecord.tsx` → `useStudyData.ts` の `add` → `storage.ts` の `addRecord`
- はかった後: `Timer.tsx` → `TodayScreen.tsx` → `useStudyData.ts` → `useTimer.ts` の `saveMeasured` → `add` → `addRecord`

## 画面
| 画面 | ファイル |
|---|---|
| 今日 | `TodayScreen.tsx`（中の部品: `TodayGoal.tsx`、`Timer.tsx`） |
| あとから入力 | `AddRecord.tsx`、`RecordList.tsx` |
| 入力欄（あとから入力と、はかった後で共通） | `RecordFields.tsx`（決まりは `recordInput.ts`。「あと N 文字」は `CharCounter.tsx`） |
| 1週間 | `WeekSummary.tsx`（部品: `SubjectBars.tsx`、`WeekFlowers.tsx`。まとめの紙と共用） |
| まとめの紙 | `ReportSheet.tsx`（`SubjectBars.tsx` と `WeekFlowers.tsx` も使う） |
| 花畑 | `Garden.tsx` |
| 目標を決める、今日の目標の設定 | `GoalForm.tsx`、`GoalSettingsForm.tsx` |
| 保護者の方へ | `ParentSettings.tsx` |
| 共通の部品 | `Tabs.tsx`、`ErrorMessages.tsx`、`ClearedPopup.tsx`、`Flower.tsx`、`CharCounter.tsx`（残りの文字数） |

## 決まりごと（画面や保存を含まない）
| ファイル | 内容 |
|---|---|
| `records.ts` | 記録の形、教科と色、日付と時間の計算 |
| `goals.ts` | 目標の作り方と、達成の判定、スキップの順番 |
| `flowers.ts`、`garden.ts` | 花の決まり、花畑の景色と木 |
| `timer.ts` | 時間の数え方 |
| `display.ts` | 表示する項目の設定 |
| `subjectStyle.ts` | `SubjectButton.tsx` が使う、教科のボタンに渡す色（下の線・選んだときの枠と塗り）。「あとから入力」「はかった後」「1週間」の 3 か所が同じ色になるように、ここ 1 か所にまとめてある |
| `SubjectButton.tsx` | 教科のボタン 1 つ。「あとから入力」「はかった後」「1週間」が同じ部品を使う。色は `subjectStyle.ts` から必ず渡す |

## データを支えるもの
| ファイル | 内容 |
|---|---|
| `loaders.ts` | 保存先を読み、読めないときの知らせを付ける |
| `daily.ts` | 日ごとの目標を用意する |
| `useToday.ts` | 今日の日付（日が変わったら更新する） |
| `useSubjects.ts` | 教科の名前と表示を、どの画面からも使えるようにする |
| `screens.ts` | 画面の名前、一番上の見出し、タブの一覧 |
| `demo.ts` | 開発中だけのテスト用の記録（`?demo=on` で入れ、`?demo=off` で戻す。`?demo=on&flowers=10` で花の数を決められる） |
| `ErrorBoundary.tsx` | 画面を描く途中で例外が出たとき、真っ白にせず「読みこみ直す」を出す部品（`main.tsx` で `App` を包む） |
| `main.tsx` | アプリの入口。画面を出す。開発中だけ、`demo.ts` の出し入れを先に行う |

## 見た目
`index.css` の 1 つにまとまっています（色は先頭に近い「案B」の `:root`。後ろの指定が前を上書きします）。背景の絵は `background.svg`。テストは、名前が `.test.` のファイルです。
