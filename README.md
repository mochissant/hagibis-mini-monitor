# hagibis-mini-monitor

Hagibis 3.5インチ（960×640）ミニモニターに置く「たぬの卓上時計」。いまは **MVP（試作・サンプルデータのみ）**。

- 要望書: [docs/ミニモニター_Claude実装依頼.md](docs/ミニモニター_Claude実装依頼.md)
- 設計書: [docs/design-doc.md](docs/design-doc.md)
- 見た目の決まり（暫定）: [DESIGN.md](DESIGN.md)
- 実機の調査: [docs/hardware-hagibis.md](docs/hardware-hagibis.md)
- UX の検討: [docs/ux.md](docs/ux.md)
- 修正指示の記録: [docs/feedback-log.md](docs/feedback-log.md)

## 起動する

必要なもの: Node.js 22 以上、Google Chrome。

```bash
npm install
```

```bash
npm run dev
```

表示された URL（例 `http://localhost:5173/`）を Chrome で開く。

## ミニモニターに出す

1. ディスプレイ設定でミニモニター（名前「TYPE-C」）を選び、「すべての解像度を表示」をオン → **960×640** を選ぶ（既定の 960×540 は縦に引き伸ばされる）。
2. Chrome のウインドウをミニモニターへ移す（常用するなら Chrome のメニュー「キャスト、保存、共有」→「ページをアプリとしてインストール」で、アドレスバーの無いウインドウにする）。
3. **⌃⌘F** で全画面にする。

## 置いたら自動で出す（常用）

ミニモニターをつなぐと時計が全画面で開き、Mac がスリープしなくなる。外すと元に戻る。準備は [mac/hammerspoon/README.md](mac/hammerspoon/README.md)。

## サンプルの場面を切り替える

画面には操作部品を置かない。URL の後ろに付けて切り替える。

| 付けるもの | 内容 |
|---|---|
| `?scenario=normal` | ふだん（25分後に予定）。何も付けないとこれ |
| `?scenario=departure` | 出発25分前・天気あり・たぬ作業中 |
| `?scenario=after-departure` | 出発時刻を5分過ぎた（ふだんに戻る） |
| `?scenario=no-events` | 予定なし（時計だけ） |
| `?scenario=no-weather` | 出発前・天気なし |
| `?scenario=tanu-unknown` / `tanu-working` / `tanu-confirm` | たぬの各状態（`tanu-unknown` は状態が古い） |
| `?scenario=tanu-message` / `tanu-message-expired` | たぬの一言あり／期限切れ |
| `&now=2026-12-07T16:40:00%2B09:00` | 疑似の現在時刻（そこから時計が進む） |
| `&theme=night` | 夜モード。キー **N** でも切り替え（保存される） |
| `&tz=Asia/Tokyo` | タイムゾーンを固定（既定は Mac の時刻） |
| `&wakelock=off` | 画面を消さない機能を止める |
| `&tanu=https://…/tanu` | たぬの状態を受け口から取る（設計書 §12、受け口の準備は [workers/tanu-receiver/README.md](workers/tanu-receiver/README.md)）。たぬだけ実データ、他はサンプル |

キー **F** で全画面の切り替えもできる（ウインドウを一度クリックしてから）。

## 知っておくこと

- このページを開いている間は、Mac の画面が自動で消えない（ブラウザ標準の Screen Wake Lock。ページを閉じれば元に戻る。Mac の設定は変えない）。
- Mac がスリープすると、ミニモニターは「NO SIGNAL」を出したまま点いている。消すには本体の電源ボタンを5秒長押し。
- 夜にまだ眩しいときは、本体の明るさボタンで下げる（ソフトでは下げきれない）。
- 画面右上の「試作・サンプル」は、表示が実データではないことの印。

## 確認する

```bash
npm test
```

```bash
npm run lint && npm run check:colors && npm run build
```

全場面の画面写真とはみ出しの確認（Playwright が必要。初回だけ `npm i -D playwright && npx playwright install chromium`）:

```bash
npm run check:screens
```

写真は `artifacts/screens/` に出る。
