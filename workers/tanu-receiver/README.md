# たぬの受け口（Cloudflare Worker + KV）

設計: [docs/design-doc.md](../../docs/design-doc.md) §12

たぬの状態を1件だけ置いておき、時計が読みに来る場所。

## 公開範囲（必ず読む）

| 操作 | 誰ができるか | 何が入る・出るか |
|---|---|---|
| 書く（`PUT /tanu`） | **書き込み鍵を持つ人だけ** | `{"state": "idle" \| "working" \| "needs-confirmation"}` だけ。他の項目があれば拒否 |
| 消す（`DELETE /tanu`） | 書き込み鍵を持つ人だけ | — |
| 読む（`GET /tanu`） | **URL を知っている人なら誰でも（認証なし・公開）** | `{"state", "updatedAt"}` だけ。更新時刻は受け口が付ける |

- 置くのは**公開しても困らない短い状態ラベルと更新時刻だけ**。作業名・予定・会話・一言は受け付けない作りにしている。
- 書き込み鍵は Cloudflare の Secret にだけ置く。**HTML・URL・リポジトリ・チャットには入れない**。
- 最後の書き込みから24時間で自動的に消える。時計は10分更新が無ければ寝姿に戻る。
- 公開の ntfy などには実データを流さない。

## 一度だけの準備

このフォルダで実行する。

```bash
cd workers/tanu-receiver && npm install
```

1. Cloudflare にログイン（ブラウザが開く）:

   ```bash
   npx wrangler login
   ```

2. 保存場所（KV）を作る:

   ```bash
   npx wrangler kv namespace create TANU_KV
   ```

   表示された `id` を `wrangler.jsonc` の `REPLACE_WITH_KV_NAMESPACE_ID` と置き換える。

3. 書き込み鍵を作って Secret に入れる。鍵は画面に出さず、そのまま渡す:

   ```bash
   openssl rand -base64 32 | tr -d '\n' | tee >(pbcopy) | npx wrangler secret put TANU_WRITE_TOKEN
   ```

   鍵はクリップボードにも入るので、パスワード管理アプリに保存する（32文字未満の鍵では書き込みが全部拒否される）。

4. 公開する:

   ```bash
   npx wrangler deploy
   ```

   `https://tanu-receiver.<あなたのサブドメイン>.workers.dev` が出る。読み取り URL は末尾に `/tanu` を付けたもの。

## ダミーの状態を1件書いて、時計で読めるか確かめる

1. 鍵を環境変数に入れる（パスワード管理アプリからコピーして貼る。履歴に残さないため `read -s`）:

   ```bash
   read -s TANU_WRITE_TOKEN && export TANU_WRITE_TOKEN
   ```

2. ダミーを1件書く（URL は自分のものに置き換え）:

   ```bash
   curl -sS -X PUT -H "Authorization: Bearer $TANU_WRITE_TOKEN" -d '{"state":"needs-confirmation"}' https://tanu-receiver.YOURNAME.workers.dev/tanu
   ```

3. 読めるか（鍵なしで）:

   ```bash
   curl -sS https://tanu-receiver.YOURNAME.workers.dev/tanu
   ```

4. 時計で読む: `mac/hammerspoon` の設定の `query` に `"tanu=https://tanu-receiver.YOURNAME.workers.dev/tanu"` を足すか、ブラウザで `dist-local/index.html?tanu=https://tanu-receiver.YOURNAME.workers.dev/tanu` を開く。1分以内に、たぬが見上げる姿＋「確認待ち」になる（KV の反映に最大1分ほどかかることがある）。

5. 片付け（時計は寝姿に戻る）:

   ```bash
   curl -sS -X DELETE -H "Authorization: Bearer $TANU_WRITE_TOKEN" https://tanu-receiver.YOURNAME.workers.dev/tanu
   ```

   何もしなくても、10分たてば時計は寝姿に戻る。

## 知っておくこと

- 無料枠の KV は**書き込み1日1,000回まで**。1分ごとに書くと超えるので、書く頻度は状態が変わったときだけにする。
- たぬ（ChatGPT）からここへ書く経路はまだ決まっていない（設計書 §12.3）。
- やめるとき: `npx wrangler delete` で Worker を消す。KV もダッシュボードから消せる。
