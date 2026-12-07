---
version: alpha
name: たぬの卓上時計（暫定）
description: Hagibis 3.5インチ（960×640）に置く、静かな卓上時計。shadcn/ui のテーマ変数名に合わせた暫定値。トンマナは後日差し替える。
colors:
  primary: "#E8ECF4"
  primary-foreground: "#0E1A2B"
  background: "#0E1A2B"
  foreground: "#E8ECF4"
  muted-foreground: "#9AA6BA"
  border: "#2A3A55"
  night:
    background: "#05070B"
    foreground: "#8A93A6"
    muted-foreground: "#7C8598"
typography:
  display:
    fontFamily: -apple-system, "Hiragino Sans", sans-serif
    fontSize: 160px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: -0.02em
    fontFeature: '"tnum" 1'
  supporting:
    fontFamily: -apple-system, "Hiragino Sans", sans-serif
    fontSize: 56px
    fontWeight: 400
    lineHeight: 1.3
    fontFeature: '"tnum" 1'
  corner-clock:
    fontFamily: -apple-system, "Hiragino Sans", sans-serif
    fontSize: 56px
    fontWeight: 400
    lineHeight: 1
    fontFeature: '"tnum" 1'
  tanu-message:
    fontFamily: -apple-system, "Hiragino Sans", sans-serif
    fontSize: 40px
    fontWeight: 400
    lineHeight: 1.3
  label:
    fontFamily: -apple-system, "Hiragino Sans", sans-serif
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.2
spacing:
  base: 8px
  xs: 8px
  sm: 16px
  md: 24px
  lg: 40px
  xl: 64px
  margin: 40px
rounded:
  none: 0px
  sm: 4px
  full: 9999px
components:
  stage:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    width: 960px
    height: 640px
    padding: "{spacing.margin}"
  main-time:
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  supporting-text:
    textColor: "{colors.muted-foreground}"
    typography: "{typography.supporting}"
  corner-clock:
    textColor: "{colors.muted-foreground}"
    typography: "{typography.corner-clock}"
  badge:
    textColor: "{colors.muted-foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
  badge-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
  hairline:
    backgroundColor: "{colors.border}"
    height: 4px
  stage-night:
    backgroundColor: "{colors.night.background}"
    textColor: "{colors.night.foreground}"
  tanu-message:
    textColor: "{colors.muted-foreground}"
    typography: "{typography.tanu-message}"
  supporting-text-night:
    backgroundColor: "{colors.night.background}"
    textColor: "{colors.night.muted-foreground}"
---

# たぬの卓上時計 DESIGN.md（暫定）

書式は [google-labs-code/design.md](https://github.com/google-labs-code/design.md) に従う。値は shadcn/ui のテーマ変数の名前に合わせた**暫定値**で、トンマナの指示を受けたら値だけ差し替える。理由と使い方の文章は残す。

- 検査: `npx @google/design.md lint DESIGN.md`
- Tailwind v4 へ書き出し: `npx @google/design.md export --format css-tailwind DESIGN.md`

## Overview

机から一瞬見て、時刻と家を出る時刻が分かる静かな画面。情報を並べるダッシュボードにはしない。お茶を飲むときにも置いておきたい時計を目指す。主役は数字で、たぬ（銀しまの猫）は隅で静かにしている。

## Colors

- 背景は落ち着いた濃紺の一色（`background`）。グラデーションや模様は敷かない。
- 文字は無地の背景に直接置く。主時刻は最も明るい `primary`、補足は一段落とした `muted-foreground`。
- ポータルの夜明け色を使う場合は、細い帯やアクセントに限る（トンマナ指示待ち）。
- `night` は夜モード。部屋を暗くしても眩しくないよう明るさを落とし、それでもコントラスト 4.5:1 以上を守る（`night.foreground` は約6.5:1）。
- shadcn/ui の対応: `background`→`--background`、`foreground`→`--foreground`、`primary`→`--primary`、`muted-foreground`→`--muted-foreground`、`border`→`--border`。夜モードは `.night` クラスで同じ変数を上書きする。

## Typography

- 書体は OS 標準（San Francisco / ヒラギノ角ゴ）のみ。Web フォントは読み込まない。
- 数字はすべて等幅数字（`tnum`、Tailwind の `tabular-nums`）。分が変わっても桁の位置が動かない。
- `display`（160px）は一画面に一つだけ。ふだんは現在時刻、出発前は「17:05 に出る」。140〜180px の範囲で実機を見て決める。
- `supporting`（56px）は補足一行。実機で「48px より大きいと嬉しい」と確認済み（2026-12-07、`docs/hardware-hagibis.md` §7）。
- `label`（32px）は「試作・サンプル」など補助的なものだけ。実機で 32px は補助情報なら問題なしと確認済み。たぬの状態ラベル（「確認待ち」）は `tanu-message` と同じ 40px 以上。
- 実機のパネルが 480×320 の可能性があるので、細い字（Light 以下）は使わない。
- 出発前の画面では、現在時刻を `corner-clock` で左上に置く。主表示と大きさ・位置・文言で区別し、取り違えを防ぐ。

## Layout

- 座標は 960×640 の固定の舞台で設計し、実画面へは縦横比を保って拡大縮小する。
- 周囲の余白は `margin`（40px）。主表示は左寄せにして、左端を揃える。
- たぬは右下。ふだんは 120〜160px、出発前はそれより小さくするか隠す。

## Elevation & Depth

影は使わない。面は背景の一枚だけで、重なりや奥行きの表現はしない。区切りが必要なときだけ `border` 色の4px 線を一本使う（重ね掛けしない）。実機のパネルは約480×320 で、1px は灰色に溶け、2px もかろうじて見える程度だった。

## Shapes

角丸のカードは使わない。角丸はラベル（`Badge`）の `sm`（4px）だけ。

## Motion

- 常に動いているものは置かない。スプライトシートのコマ送りもしない。
- 動きは状態が変わる瞬間だけ（画面の切り替え、たぬの状態の変化）。200ms・`ease-out` のフェード（opacity）のみ。
- design.md v0.4.0 の CLI は `motion` トークンを扱わない（lint で警告、書き出し対象外）ため、値はこの文章で定め、実装では CSS 変数 `--motion-state-change: 200ms ease-out` として持つ。CLI が対応したらトークンに戻す。
- `prefers-reduced-motion: reduce` のときは即時に切り替える。動きが無くても意味が伝わる作りにする。

## Voice & Content Strategy

- 生活の言葉で書く。「17:05 に出る」「あと25分」「次の予定まで あと25分」。機能名（「出発モード」など）は出さない。
- 数字は半角、24時間表示、秒なし。時刻と単位の間は詰める（「25分」「13°C」）。
- 天気は一行にまとめる:「13°C・降水確率50%」。データが無いときは何も出さない（「雨なし」「—」も出さない）。
- たぬのラベルは短く:「調べもの中」「確認待ち」。中身や進捗率は出さない。
- たぬの一言（ChatGPT の Dot が送ってくる文）は、たぬの横に `tanu-message`（40px）で出し、たぬの言葉だと分かる位置に置く。16文字まで・一行。時刻や天気などの事実と同じ場所・同じ見た目にしない。
- 予定名・メール本文・住所・個別のタスク名は出さない。
- サンプルデータの間は「試作・サンプル」と小さく出す。

## Components

shadcn/ui の `Badge`（`variant="outline"`）をラベルに使う。それ以外の操作部品（`Button`・`Dialog` など）は使わない。`Card` は使わない。

- **stage**: 960×640 の舞台。背景と文字色の基準。
- **main-time**: 主表示。一画面に一つ。
- **supporting-text**: 補足の一行。
- **corner-clock**: 出発前の画面の、左上の現在時刻。
- **badge**: 「試作・サンプル」「調べもの中」「確認待ち」。
- **tanu-message**: たぬの一言。事実の列（左揃えの時刻・補足）とは分けて、たぬの横に置く。

## Do's and Don'ts

- Do: 強調するのは一画面につき一つ。
- Do: 文字のコントラストは WCAG AA（4.5:1）以上。夜モードも同じ。
- Do: 現在時刻と出発時刻は、大きさ・位置・文言で区別する。色だけに頼らない。
- Do: 色は必ずトークン（CSS 変数）経由で使う。コードに色を直書きしない。
- Don't: 角丸カード、濃い影、罫線の重ね掛け。
- Don't: 常時アニメ、数秒ごとの自動切り替え。
- Don't: たぬを茶色の狸・アライグマ・別のマスコット・絵文字に置き換える。
- Don't: AI の定番の見た目（見出しの一語だけ色を変える、ALL CAPS の小見出し、`A · B · C` の区切り、ボタン末尾の `→`、全部同じ角丸カードの並び）。
