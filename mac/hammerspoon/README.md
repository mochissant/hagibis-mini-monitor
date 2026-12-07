# ミニモニターのつなぎ外しの自動化（Hammerspoon）

設計: [docs/design-doc.md](../../docs/design-doc.md) §13.3

ミニモニターをつなぐと、時計が全画面で開き、Mac がスリープしなくなる（ふたを閉じたまま AI エージェントが使える）。外すと全部元に戻る。

- Mac の設定ファイルは書き換えない。スリープ止めは Hammerspoon が動いている間だけ効く。
- やめたいときは `~/.hammerspoon/init.lua` の該当行を消して Hammerspoon の「Reload Config」、または Hammerspoon を終了する。

## 一度だけの準備

1. Hammerspoon を入れる（https://www.hammerspoon.org/ からダウンロード、または Homebrew）。

   ```bash
   brew install --cask hammerspoon
   ```

2. Hammerspoon を起動し、求められたら「システム設定 → プライバシーとセキュリティ → アクセシビリティ」で Hammerspoon をオンにする（ウインドウをミニモニターへ動かして全画面にするのに必要）。

3. 時計を1枚の HTML に書き出す（サーバー無しで開ける）。リポジトリで:

   ```bash
   npm run build:local
   ```

   `dist-local/index.html` ができる。時計を更新したらこれをもう一度実行する。

4. このフォルダの `tanu-clock.lua` を Hammerspoon から読めるようにする（リポジトリの場所は自分の環境に合わせる）:

   ```bash
   ln -s ~/github/hagibis-mini-monitor/mac/hammerspoon/tanu-clock.lua ~/.hammerspoon/tanu-clock.lua
   ```

5. `~/.hammerspoon/init.lua` に次を書き足し、Hammerspoon のメニューから「Reload Config」:

   ```lua
   tanuClock = require("tanu-clock").start({
     clockPath = os.getenv("HOME") .. "/github/hagibis-mini-monitor/dist-local/index.html",
     notify = true, -- 確認が済んだら false にしてよい
   })
   ```

6. ミニモニターをつなぎ、システム設定 → ディスプレイで **960×640** を選んでおく（Mac が覚える）。

## 実機での確認（初回）

BetterDisplay（仮想ディスプレイ）は無くてよい。ふたは開けたままで確かめる。

1. 普通の Chrome ウインドウを1つ開いておく（何かのページ）。
2. ミニモニターをつなぐ → 数秒で「tanu-clock: ミニモニターを検出…」と出て、時計がミニモニターに全画面で開く。
3. スリープ止めが効いているか（`Hammerspoon` の行に `PreventUserIdleDisplaySleep` と `PreventUserIdleSystemSleep` が出る）:

   ```bash
   pmset -g assertions | grep -i -A1 hammerspoon
   ```

4. ミニモニターを外す → 「…外れました…」と出て、**時計のウインドウだけ**が閉じる（手順1のウインドウは残る）。
5. スリープ止めが外れたか（何も出なければよい）:

   ```bash
   pmset -g assertions | grep -i hammerspoon
   ```

6. もう一度つなぐ → 時計が開き直す。そのまま電源をつないでふたを閉じ、ミニモニターに時計が出続けるか見る。

結果（うまくいかなかった手順と、Hammerspoon の Console の `tanu-clock` の記録）を教えてください。

## 毎回の置き方

1. 電源をつなぐ。
2. ミニモニターをつなぐ（数秒で時計が全画面で出る）。
3. ふたを閉じてスタンドへ。

持ち出すときは、ミニモニターを抜くだけ（時計が閉じ、スリープ止めが外れる）。

## 設定できること

| 項目 | 既定 | 説明 |
|---|---|---|
| `clockPath` | （必須） | `dist-local/index.html` の絶対パス |
| `query` | `""` | URL に足す指定。例 `"tanu=https://…/tanu&theme=night"`（`display=mini` は自動で付く） |
| `notify` | `false` | つないだ・外したときに画面に短く知らせる（確認用） |
| `screenName` | `"TYPE-C"` | ミニモニターの画面名 |
| `windowTitle` | `"たぬの卓上時計（ミニモニター）"` | 動かす・閉じる対象のウインドウ名。`display=mini` で開いたときだけ時計がこの名前になるので、普通のタブで開いた時計は巻き込まない |
| `browser` | `"Google Chrome"` | 開くブラウザ |
| `virtualDisplay` | `nil` | AI の作業用の仮想ディスプレイをつなぐ・外すコマンド（下記） |

## AI の作業用の仮想ディスプレイ（要確認）

ふたを閉じると画面はミニモニターだけになるので、画面を見て操作する AI のために、大きな仮想ディスプレイを用意してメインにする（設計書 §13.2）。

1. BetterDisplay で仮想ディスプレイを1つ作る（例 1920×1200）。
2. システム設定 → ディスプレイ → 配置で、仮想ディスプレイを**メイン**（メニューバーのある画面）にする。macOS はこの組み合わせの配置を覚える。
3. つなぐ・外すを自動にする場合は、BetterDisplay のコマンドライン操作を確かめてから `virtualDisplay` に書く。形だけの例（**コマンドの書き方は未確認**。BetterDisplay の説明を見て直すこと）:

   ```lua
   virtualDisplay = {
     on  = { "/opt/homebrew/bin/betterdisplaycli", "set", "-name=AI作業用", "-connected=on" },
     off = { "/opt/homebrew/bin/betterdisplaycli", "set", "-name=AI作業用", "-connected=off" },
   },
   ```

   自動にしない場合は、BetterDisplay のメニューから手でつなぐ・外す。**持ち出す前に外し忘れると、内蔵画面の外の見えない画面にウインドウが行く**ので注意。

## うまくいかないとき

- Hammerspoon のメニュー → Console に `tanu-clock` の記録が出る。
- 時計が開かない: `clockPath` が正しいか、`npm run build:local` 済みか。
- 時計がミニモニターに移らない: アクセシビリティの許可を確認。
- ミニモニターを認識しない: システム設定 → ディスプレイに出る名前が `TYPE-C` か確認し、違えば `screenName` を変える。
