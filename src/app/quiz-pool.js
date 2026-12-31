/* 名称当てクイズの出題プール。
   載せてよいのは「季節・時刻を問わず邸内に必ずあり、タップで調べられる」項目だけ。
   (春夏秋冬×朝昼夕夜の全16通りで表示されることを実機確認して選定した。
    夜だけの怪異・季節の生き物・鎌倉マップの品は、探しても居ない場合があるので入れない)

   難易度で出題範囲を変える:
     初級 QUIZ_POOL_EASY   … 建物と大きな目印。まず邸の骨格を覚える
     中級 QUIZ_POOL_NORMAL … 初級＋室内の調度と主要な人物
     上級 QUIZ_POOL        … 全項目(細かな調度・下働きの人々まで)

   QUIZ_POOL は先頭に置くこと。scripts/verify-html.js が最初の `const QUIZ_POOL` を
   全体プールとして拾い、ITEMS 側との整合と、下位プールが全体の部分集合かを検査する。 */
const QUIZ_POOL=[
  /* 建築 */
  "shinden","moya","hisashi","sunoko","kouran","kizahashi","nurigome","niwa","tsuiji","shikyakumon",
  "tai_e","tai_w","tai_n","watadono","sukiwatadono","chumonro","chumon","tsuridono","kurumayadori",
  /* 建具 */
  "misu","hajitomi","tsumado",
  /* 調度品 */
  "michoudai","tatami","shitone","kichou","byoubu","kabeshiro","toudai","kagaribi","hioke","subitsu",
  "iko","kyoudai","nikaizushi","karabitsu","kyousoku","takatsuki","kyouzukue","fusego","fubako","takimono",
  "gissha","onmyo_shikiban","koto","biwa","sho","ryuteki",
  /* 人物 */
  "himegimi","nyobo","kikoshi","aruji","kita_no_kata","kodomo_e","kodomo_w","keishi","menoto","myobu",
  "gejo","zuishin","toneri","genan","monban",
  /* 庭の生き物・植栽(通年で居るものだけ) */
  "matsu","take","fuji","koi","oshidori","neko","karasu"
];
/* 初級: 建物の骨格と、誰でも指させる大きな目印 */
const QUIZ_POOL_EASY=[
  "shinden","moya","hisashi","sunoko","kouran","kizahashi","niwa","tsuiji",
  "tai_e","tai_w","tai_n","watadono","chumon","tsuridono",
  "misu","hajitomi","tsumado",
  "michoudai","tatami","kichou","byoubu","toudai","kagaribi","gissha",
  "koto","biwa","himegimi","nyobo","matsu","koi"
];
/* 中級: 初級＋室内の調度と、邸に仕える主だった人々 */
const QUIZ_POOL_NORMAL=QUIZ_POOL_EASY.concat([
  "shikyakumon","sukiwatadono","chumonro","nurigome","kurumayadori",
  "shitone","kabeshiro","hioke","subitsu","iko","kyoudai","nikaizushi","karabitsu",
  "kyousoku","takatsuki","kyouzukue","fusego","fubako","takimono","onmyo_shikiban","sho","ryuteki",
  "aruji","kita_no_kata","kikoshi","keishi","menoto","take","fuji","neko"
]);
const QUIZ_POOL_BY_DIFF={easy:QUIZ_POOL_EASY,normal:QUIZ_POOL_NORMAL,hard:QUIZ_POOL};
/* 場面から問う設問。名前を伏せ、使い道や暮らしの一場面から、邸の中の実物を探してもらう。
   答えが一つに決まるよう、似た品と分かれる手がかり(場所・材・使い方)を必ず入れる。
   タイムアタック・物語の中のクイズ・鎌倉の邸では使わない。 */
const QUIZ_SCENE={
  shinden:"主人の住まいであり、歌合や宴の舞台にもなる、邸でいちばん格の高い建物は？",
  moya:"格の高い人ほど奥に座ります。主人の座がある、寝殿の中心の間は？",
  hisashi:"客が通され、女房が控えたのはどこ？ 母屋をぐるりと囲む、一段外の間です。",
  sunoko:"通い始めたばかりの男性が、まず座らされたのはどこ？ 雨のかかる、いちばん外の縁です。",
  kouran:"縁に立つ姫君が、寄りかかって庭を眺めました。落ちないための、これは？",
  kizahashi:"儀式の日、主役は庭からどこを通って寝殿へ上がった？",
  nurigome:"開け放しの寝殿で、壁に囲まれた唯一の部屋。女君が逃げ込んで立てこもったのは？",
  niwa:"舞が舞われ、舟も浮かぶ。寝殿の南に開けた、儀式の会場は？",
  tsuiji:"ここが崩れたままの邸は、暮らしに困っているしるし。邸の四方を囲むのは？",
  shikyakumon:"大路に面し、控えの柱が四本。客が最初にくぐる、格の高い門は？",
  tai_e:"朝日の側に建ち、子どもや女房が暮らした、寝殿と対になる建物は？",
  tai_w:"『源氏物語』の紫の上が二条院で暮らしたのは、どの建物にあたる？",
  tai_n:"主人の正妻を「北の方」と呼ぶのは、ここに住んだから。その建物は？",
  watadono:"雨の日も、沓をはかずに隣の建物へ。壁と屋根のある通り道は？",
  sukiwatadono:"壁がなく、月も雪も透けて見える。建物の間の渡り廊下は？",
  chumonro:"牛車を降りた客が、寝殿へ向かって歩く。南へ長くのびる廊は？",
  chumon:"牛車で乗り入れられるのはここまで。庭への正式な出入口は？",
  tsuridono:"暑い日に、池の上で涼みたい。どの建物へ行く？",
  kurumayadori:"明日の外出に備えて、牛車を雨から守っておく場所は？",
  misu:"外の光は入れたいが、姿は見せたくない。姫君の前に下ろす、竹の建具は？",
  hajitomi:"雨と風の強い夜に閉めるのはどれ？ 昼は上半分を外へ跳ね上げておきます。",
  tsumado:"夜明け前に帰る男性が、音を立てないようそっと開けた、建物の端の扉は？",
  michoudai:"主人が眠るのはどこ？ 四隅に柱を立て、布で囲んだ一段高い寝所です。",
  tatami:"床は板敷き。座る人の所にだけ敷き、縁の柄で身分を示したのは？",
  shitone:"畳の上に、さらにもう一枚。綿の入った四角い敷物は？",
  kichou:"客と話す姫君のそばへ、女房が運んできた。台に布を垂らした、姿を隠す道具は？",
  byoubu:"大和絵に歌を添えて座のうしろに立てる、折り畳める仕切りは？",
  kabeshiro:"冬の冷えこむ夜。柱と柱の間に垂らして、壁の代わりにした布は？",
  toudai:"夜、室内で物語を読みたい。油に火をともして使うのは？",
  kagaribi:"夜の宴で庭と池を照らす。鉄の籠で薪を燃やすのは？",
  hioke:"『枕草子』で、昼には「白き灰がちになりてわろし」と言われた、丸い木の火鉢は？",
  subitsu:"『枕草子』の雪の日、女房たちはこの火を囲んで話していた。四角い火鉢は？",
  iko:"重ねる装束の色を選ぶ朝。衣を掛けておく、鳥居の形の家具は？",
  kyoudai:"髪を梳かし、化粧をする。磨いた銅の鏡を立てる台は？",
  nikaizushi:"書物や硯を取り出したい。扉のついた二段の棚は？",
  karabitsu:"衣類を湿気から守ってしまい、そのまま運べる。脚つきの大きな箱は？",
  kyousoku:"座ったまま、ひじをあずけてくつろぐための道具は？",
  takatsuki:"宴で果物や唐菓子を盛って出す。一本脚の台は？",
  kyouzukue:"朝のお経を読む。巻物をのせる、脚の低い机は？",
  fusego:"会う前に、衣へ香りを移しておきたい。香炉にかぶせて衣を掛ける籠は？",
  fubako:"受け取った恋文を、大切にしまう漆塗りの小箱は？",
  takimono:"調合の腕を競い合った、練り香を入れてあるのはどれ？",
  gissha:"貴族の外出の足。うしろから乗り、前から降りるのは？",
  onmyo_shikiban:"明日の外出は吉か凶か。陰陽師が占いに使う盤は？",
  koto:"十三本の弦を、柱を動かして音を合わせる。爪で弾く楽器は？",
  biwa:"撥で四本の弦を鳴らす。『源氏物語』の明石の君が得意とした楽器は？",
  sho:"息を吸っても吐いても鳴る。竹の管を束ねた楽器は？",
  ryuteki:"「天地の間を舞う龍の声」とたとえられる、竹の横笛は？",
  himegimi:"人前に姿を見せないのが作法。几帳や御帳台の奥で過ごす人は？",
  nyobo:"清少納言や紫式部と同じ立場。唐衣と裳を着けて主人に仕える人は？",
  kikoshi:"垣間見の場面の主役。格子の隙間から、中をうかがっている人は？",
  aruji:"昼は朝廷に勤め、家司や従者を使って邸を動かす。この邸のあるじは？",
  kita_no_kata:"住まいの場所がそのまま呼び名になった、主人の正妻は？",
  keishi:"邸の書類と財産を預かり、行事の手配もする。家の事務を担う人は？",
  menoto:"母に代わって乳を与え、育った後も深く結ばれた。子どもの世話をする女性は？",
  zuishin:"主人の外出で、弓矢を持って前後を固める人は？",
  toneri:"文を届け、牛車の牛を引く。邸の内と外を走り回る人は？",
  matsu:"和歌で「待つ」と重ねて詠まれる、冬も緑の木は？",
  take:"笛にも簾にもなる。邸の北側に群れて生えるのは？",
  fuji:"薄紫の花房を長く垂らす。西の対のそばで、棚に絡んでいる木は？",
  oshidori:"夫婦の仲の良さにたとえられる、池の水鳥は？",
  neko:"『枕草子』の時代、帝にもかわいがられた。庭先でくつろいでいるのは？",
  karasu:"『枕草子』の秋の夕暮れに、ねぐらへ飛び急ぐ鳥は？"
};
/* 場面から問う割合。残りは今までどおり名前から探す。 */
const QUIZ_SCENE_RATE={easy:.3,normal:.5,hard:.65};
