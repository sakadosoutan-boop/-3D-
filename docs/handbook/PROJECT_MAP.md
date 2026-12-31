# 寝殿造り3D探訪 — プロジェクトマップ & 編集規約

最終更新: 2026-07-08

このプロジェクトは、単一HTML `寝殿造り3D探訪_統合版.html` を中心にしたオフライン対応の3D学習ゲームです。大きなファイルなので、編集時は行番号ではなく検索アンカーとシンボル名で位置を特定してください。

## 基本方針

- 正本は `origin/main`。
- Three.js は r128。`outputEncoding` / `sRGBEncoding` / `texture.encoding` を維持する。
- 単一HTML方針を維持する。外部CDNや実行時必須の外部アセット追加は慎重に判断する。
- 本体HTMLの大改修前後は `npm test` を通す。
- Claude/Codex 並行時は専用ブランチを使い、古い worktree から直接 main へ戻さない。

## 主要ファイル

| パス | 役割 |
|---|---|
| `寝殿造り3D探訪_統合版.html` | アプリ本体。3D、UI、モード、図鑑、物語、恋愛/陰陽、ミニゲームを含む |
| `index.html` | GitHub Pages 用入口 |
| `package.json` | 検証コマンド |
| `src/app/app.css` | 本体HTMLから分離したUI CSSの正本。編集後 `npm run build:app` で本体へ注入 |
| `src/app/items.js` | 本体HTMLから分離した図鑑データ(ITEMS)の正本。編集後 `npm run build:app` で本体へ注入 |
| `src/app/waka.js` | 本体HTMLから分離した和歌データ(WAKA_DATA)の正本。編集後 `npm run build:app` で本体へ注入 |
| `src/app/quiz-pool.js` | 本体HTMLから分離したクイズ対象(QUIZ_POOL)の正本。編集後 `npm run build:app` で本体へ注入 |
| `src/app/map-kamakura.js` | 鎌倉武家屋敷マップ(`?map=kamakura`)の正本。設計は docs/plans/KAMAKURA_BUKE_YASHIKI_PLAN.md。編集後 `npm run build:app` |
| `src/app/visual-finish.js` | 季節の雪材質、隅棟、庭の追加植栽、室内の接地影と灯台の光、遠景。`GARDEN_POLISH` 後で初期化し、省電力に追従。編集後 `npm run build:app` |
| `src/app/saigen-tsurezure.js` | 再現モード「徒然草 第七段」の場面（13場の本文・カメラ割り・光・音・段階的な組み立て）。編集後 `npm run build:app` |
| `src/app/tsurezure-*.js` | 徒然草の素材（insects/figures/an/nature/flora/trees）。各ファイル先頭に API。編集後 `npm run build:app` |
| `scripts/saigen-tsurezure-playwright.js` | 徒然草の回帰テスト（全13場の早送り・終了時の後始末・既存2作品の開始） |
| `src/app/saigen-okagami.js` | 再現モード「大鏡 菅原道真の左遷」の場面（19場の本文・注・カメラ割り・光・音・人物の段階的な組み立て）。設計は docs/plans/OKAGAMI_SAIGEN_PLAN.md。編集後 `npm run build:app` |
| `src/app/okagami-figures.js` | 大鏡の素材（冠・頭巾・束帯の裾・飾太刀・梅・水面・苫屋形の川舟・しがらみ・明石の駅家・巻物）。人物は TSURE_FIGURES を使い、体格・顔・装束の描き分けは saigen-okagami.js の FIGS。編集後 `npm run build:app` |
| `src/app/estate-sky.js` | 散策などの空・京の山並み・影の計算範囲。季節×時刻ごとに2〜4種の空を持ち、訪れるたびに替わる（自動検証では先頭に固定）。うろこ雲は秋の昼の1種だけ。再現・退治・常世・省電力では隠れる。検証は `npm run test:estate-sky`。 |
| `src/app/estate-light.js` | 散策の光と水。池の水鏡（MAT.water に映りを重ねる。池の見える範囲だけを1回描く）、篝火の炎・火の粉・照り返し、雨脚・池の輪・軒の雫、柱や庭石の足元の陰、小型端末での金と漆の映り。画質の段階で軽くし、低画質・省電力・再現・退治では水鏡と雨を止める。`?mirror=0` で水鏡だけ停止。検証は `npm run test:estate-light`。 |
| `src/app/estate-trees.js` | 散策の樹と草。松・楓・桜・梅を TSURE_TREES の樹に替え（1本ずつ遅延生成、元の樹はレイヤー9に隠して当たり判定に残す）、汀の草・下草・薄を細い葉の株にする。遠い樹は葉の数と細い枝を減らす。画質「低」以下・省電力では元の樹に戻す。`?trees=0` で樹だけ停止。検証は `npm run test:estate-trees`。 |
| `src/app/estate-robes.js`・`estate-wear.js` | 装束の仕立て。`ESTATE_ROBES` が布の型紙（衿・袖・裾・髪）、`ESTATE_WEAR.make(kind,{face,kasane,fine})` が一人分の姿。形は種類と細かさごとに一度だけ作って使い回し、色は `KASANE`（襲）と `PALS`（男性・下女・童）で替える |
| `src/app/estate-figures.js`・`estate-hands-data.js` | 散策の人物を上の装束に替え、だれにどの種類・顔・持ち物を割り当てるかを決める。遠くは粗い網目、近い数人だけ細かい網目。再現場面・歌合などの人（`makeHeianFigure`）は現れたときに着替えさせ、場面を閉じたら外す。色は場面の `palette` から起こす。安倍晴明も同じ。元の人物はレイヤー9に隠して当たり判定に残す。手の形だけは `node scripts/bake-estate-hands.js`（要 meshoptimizer）で作って収める。`?figures=0` で停止。`npm run test:estate-figures` |
| `src/app/yokai-forms.js`・`yokai-forms-data.js` | 夜の物の怪（鬼・河童・提灯お化け・雪女・人魂・狐火・式神）と退治の怨霊の姿。元の形はレイヤー9に隠す。形の設計は `scripts/yokai/*.js`、変えたら `node scripts/bake-yokai.js`（約2分）→ `npm run build:app`。`?yokai=0` で元の姿。検査は `npm run test:yokai-forms` |
| `src/app/estate-indoor.js` | 室内の光。殿舎の素材に、庭側から奥へ環境光を弱める式を足す。`?indoor=0` で停止。装束・高欄の根拠は `docs/historical-check.md` |
| `scripts/saigen-okagami-playwright.js` | 大鏡の回帰テスト（全19場・全ショットの早送り、代替形状への落ち込み検出、後始末）。`OKAGAMI_SHOTS=<dir>` で各絵を保存 |
| `scripts/build-story.js` | 章JSONからHTML内 `STORY_EMBED` を同期/確認 |
| `scripts/build-app.js` | manifest(scripts/app-manifest.json)駆動で src/app/ の全ブロックをHTMLへ同期/確認/初回抽出 |
| `scripts/app-manifest.json` | 分離ブロックの対応表（name / src / マーカー）。ブロック追加はここに定義 |
| `scripts/lib/embed-sync.js` | マーカー注入・バイト厳密比較・境界特定の共通実装 |
| `scripts/build-app-css.js` / `build-app-items.js` | 後方互換ラッパ（実処理は build-app.js に集約） |
| `scripts/verify-html.js` | DOM/JS/ITEMS/WAKA/音源/r128 API 静的検証 |
| `scripts/verify-story.js` | 物語章データ検証 |
| `scripts/verify-story-routes.js` | EDルート検証 |
| `scripts/smoke-playwright.js` | Playwright 起動スモーク |
| `story/chapters/*.json` | 物語モードの章データ |
| `sounds/` | BGM/環境音/SE |
| `assets/bosses/` | 退治ボス用GLB |
| `IMPLEMENTATION_STATUS.md` | main/ブランチの実装済み棚卸し |
| `docs/handbook/HANDOFF_LATEST.md` | 次作業者向けの最新引き継ぎ |

## HTML内の検索アンカー

| 検索語/シンボル | 内容 | 注意 |
|---|---|---|
| `<style>` | 全UI、HUD、モード別表示 | src/app/app.css を編集（本体は自動生成）。モバイルCSSと z-index 競合に注意 |
| `const ITEMS` | 図鑑/説明データ | src/app/items.js を編集（本体は自動生成）。追加時は `register`, `makeLabel`, スモークも確認 |
| `QUIZ_POOL` | クイズ対象 | src/app/quiz-pool.js を編集（本体は自動生成）。ITEMS追加と同期 |
| `WAKA_DATA` | 百人一首の和歌データ | src/app/waka.js を編集（本体は自動生成）。短冊収集・図鑑と連動 |
| `const APP` | アプリ状態 | 新モード追加時の初期値をここへ |
| `function enterMode` | モード切替 | HUD/音/可視性/移動制限の中心 |
| `function pick` | クリック/タップの相互作用 | 新規インタラクトの入口 |
| `function animate` | 毎フレーム更新 | 重い処理を入れない |
| `makeHeianFigure` | 平安人物モデル | 座位/立位/衣装裾の共通基盤 |
| `householdPeople` / `updateHouseholdWalk` | 屋敷人物と巡回 | 座っている既存人物を歩行化しない |
| `GISSHA_YARD` | 車宿/牛車運び | 退治/物語/恋愛等では邪魔にならない表示制御 |
| `onmyo_shikiban` | 太極六壬式盤 | パネルDOM/CSS/図鑑/札と連動 |
| `StoryManager` | 物語実行 | `story/chapters` と `build:story` で同期 |
| `stChapterMenu` / `stStartChapter` | 物語章メニュー/開始 | EDゲージは結末到達後に解放 |
| `SFX` / `AmbientAudio` / `ST_BGM` | 音響 | autoplay制約とミュート追従に注意 |
| `QUALITY` / `BLOOM` / `GFX` | 画質/ブルーム | モバイル負荷に注意 |
| `SAIGEN_SCENES` / `startSaigen` / `buildSaigenStage` | 再現モードの本文と舞台 | env を持つ場面（徒然草）は `SAIGEN_PROP_BUILDERS` の道具側が舞台を作る |
| `SAIGEN_ENV_HOOK` | 再現モード中に animate から毎フレーム呼ぶ空・光の上書き | 徒然草の自前ゾーンだけが設定。終了時に null へ戻す |
| `SAIGEN_TSUREZURE` | 徒然草の場面モジュール（`S` に状態） | 本体側は `APP_SAIGEN_TSUREZURE_EMBED` の自動生成領域 |

## 検証コマンド

```bash
npm run build:story:check
npm run verify:html
npm run verify:story
npm run verify:routes
npm run smoke
npm test
```

Playwright が無い環境では `npm install` を先に実行する。

## 編集規約

1. 変更前に `git fetch origin`。
2. 本体HTMLと `story/chapters/*.json` を同時に触ったら `npm run build:story:check` を必ず確認する。
3. `ITEMS` に項目を増やしたら、図鑑、札、クイズ対象、スモークのいずれが必要か確認する。
4. モード追加時は `enterMode`, `pick`, `animate`, HUD表示、Escapeキー、移動制限、音の停止を確認する。
5. 既存の座位人物を誤って立位/歩行に変えない。歩ける人物は `walkReady` 付きの屋敷人物に限定する。
6. 物語モードの古いブランチ差分を丸ごと戻さない。現行 main のED導線/ゲージ/回想/記録仕様を優先する。
7. 大きな変更後は `npm test` を通し、失敗ログを修正してから commit/push する。

## 現在の優先バックログ

- 公開後の Pages 反映確認を自動/手動で確実にする。
- 絵巻断片の完成ビュー/並べ替え演出を強化する。
- 牛車運びを恋愛/貴族の一日導線へ自然につなげる。
- 太極六壬式盤の占断結果を恋愛/外出/物語サブイベントへ反映する。
- 屋敷人物の巡回を増やす場合は、座位人物・物語演出・垣間見警備と干渉しないようルートを分ける。
- `HANDOFF_*` 系の古い資料は、必要に応じて `IMPLEMENTATION_STATUS.md` に統合してから整理する。
