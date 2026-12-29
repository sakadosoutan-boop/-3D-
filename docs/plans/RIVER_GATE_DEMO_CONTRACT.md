# 渡し守の二つの灯 — デモの接続仕様

2026-10-18。ユーザーが選んだ「同じ館の過去と未来」＋「守った門を開く」＋騎乗レース＋古文を読んで判断する防衛シミュレーションの短編試作。独立した生成HTML `demos/river-gate.html`。既存第1作の章・セーブ・人物設定には加えない。8〜12分を目安に、導入→往路→未来の手掛かり→原典ノート→復路→3巡の防衛→変わった未来を遊ぶ。

## 所有

- 主担当: `src/river-gate-demo/app.js`, `app.css`, `page.html`、build/入口/統合テスト/統合記録。
- 景観・物語担当: `src/river-gate-demo/world.js`, `script.js`。Three r128のシーンと模型、前後の景観、伏線、文章。html-scout調査も兼任。
- 騎乗担当: `src/river-gate-demo/race.js`。馬はworldから受け取る。追加CSSはapp担当へ提案。
- 防衛・学習担当: `src/river-gate-demo/defense.js`, `defense.css`。操作UI、状態遷移、本文の根拠と判断、配置・開門・避難。

buildとブラウザ実行は親が管理して直列にする。全員commit/push/巨大HTML編集をしない。実行時に外部画像/CDN/GLBを増やさず、Three r128は既存版を同梱する。

## World API (`var RG_WORLD`)

`RG_WORLD.create(scene)` returns:

- `root`, `horse`, `rival`: THREE.Group。各horseは `userData.animate(dt,speed,jump,lean,time)` があればraceが呼ぶ。
- `routeLength`: およそ380m。
- `sampleRoute(s,out?)`: `{position:Vector3,tangent:Vector3,normal:Vector3,width:number}`。sは0〜routeLength、normalは水平右向き。outがあればそのvectorへ書く。地形高さをposition.yへ含む。
- `obstacles`: `[{s,lateral,width,height,type:'log'|'rock'}]`。sは常に往路基準。逆走時はraceが距離を反転する。模型は同じ座標に置く。
- `setEra('past'|'future'|'saved')`: 同じ柱の節、井戸の欠け、結び紐を保持し、焼損/荒れ/暮らしを変える。
- `show('ride'|'estate'|'defense')`: 対象の舞台と馬の可視状態を切り替える。
- `focusCamera(camera,'estate'|'pillar'|'well'|'cord'|'defense'|'ending')`: 調査/防衛/結末の構図を設定。ride中のcameraはraceが所有する。
- `updateDefense({units:{gate,bridge,yard},gateOpen,progress,evacuated,total,threat,phase})`: 3ゾーンの配置と門/避難の模型へ反映。phaseはplan/run/result。
- `tick(dt,time)`, `dispose()`。新しいgeometry/material/textureをフレーム中に作らず、共有資源を一度だけ解放。

館の庭は(0,0,0)、門は(0,0,12)、橋は(11,0,23)、退避の庭は(-7,0,3)。防衛では門前の遠景から敵影が近づき、里人6人が庭から門/橋へ退く。門・壁・橋・道・部隊の位置をUIと模型で揃える。

## Race API (`var RG_RACE`)

`RG_RACE.create({world,camera,onFinish,onHUD})` returns:

- `start({direction:'outbound'|'return',relaxed:boolean})`。
- `input({throttle,brake,steer,jump,sprint})`: throttle/brake 0〜1、steer -1〜1、jump/sprint boolean。
- `frame(dt,time)`, `pause(boolean)`, `stop()`, `dispose()`, `state`。
- stateの共通値: `active,finished,distance,speed,stamina,time,collisions,direction,rivalDistance`。
- `onHUD({speed,stamina,progress,time,distance,remaining,rivalGap,hint})`。距離m、speed m/s、stamina/progress 0〜1。
- `onFinish({time,collisions,rank,direction})` を1回。高速/低速や衝突回数で本筋を失敗させない。

手動の加減速・操舵・跳躍・駆ける、曲がる道、減速する路肩、見える障害物、同じ道を走る競争相手を備える。瞬間移動や自動完走を本筋の操作としない。

## Defense API (`var RG_DEFENSE`)

`RG_DEFENSE.create({host,world,camera,onFinish})` returns `start(),frame(dt,time),pause(boolean),stop(),dispose(),state`。hostへ専用UIを作る。planでは時間停止、実行ボタン後に短いrun、結果の本文で再計画。6人をgate/bridge/yardへ配分。3巡。開門は使者の帰還条件を扱い、作戦は最後に里人を退避させる形へ変わる。

`onFinish({rescued,total,gateOpened,delivered,learning,reason})` は1回。stateにround/phase/units/gateOrder/evidence/learningを持つ。誤読時に文の該当箇所を示し、訂正・再挑戦ができる。速さだけで正誤や最高結末にしない。UIは390px縦/844px横で本文と全ボタンが使える。古文中は戦況を停止し、語注→ヒント→訳を段階的に開く。作中の書状は創作文である旨を表示する。

## Script data (`var RG_SCRIPT`)

`title,subtitle,intro:[{speaker,text}],future:[{id:'pillar'|'well'|'cord',title,text}],reveal:[{speaker,text}],beforeDefense:[{speaker,text}],endingGood:[...],endingOther:[...],classics:{title,text,sourceUrl,notes:[...],question,choices:[{text,correct,feedback}]}`。文章はplain text。原典のノートは物語外の学習枠。

原典: 徒然草第七段の冒頭段落（山梨県立大学公開本文 https://www2.yamanashi-ken.ac.jp/~itoyo/tsuredure/turedure000_049/turedure007.htm を2026-10-18確認）。原文と自作現代語説明を区別。作者の思想を現代の生き方の正答へ変換しない。新人主人公・新しい使者仲間で、蓮/秀頼や既存の侵食パラメータは使用しない。
