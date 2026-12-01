// 画面の上に出す、読み込みと保存の知らせ。空の文は出さない。
export default function ErrorMessages({ messages }: { messages: string[] }) {
  return messages.map(
    (message, i) =>
      message && (
        // 並びの順は変わらないので、番号を目印にする（同じ文が 2 つ出ることがある）
        <p key={i} role="alert" className="error">
          {message}
        </p>
      ),
  )
}
