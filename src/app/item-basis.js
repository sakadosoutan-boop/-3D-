/* 図鑑の各項目に「説明の手がかり」と「3Dの姿」の区別を付ける。
   手がかりは、説明の文に作品名があればそこから拾い、辞典や発掘資料で確かめたものだけ ADD に足す。
   どちらもない項目は「一般的な説明」と正直に書く(原典まで確かめたとは言わない)。 */
var ITEM_BASIS=(()=>{
  const KIND={lit:"古典文学",emaki:"絵巻",dig:"出土品・遺跡",doc:"記録・文書",ref:"辞典・解説",later:"後の時代の話"};
  const TITLE=/『([^』]+)』/g,DOC=/書状|公記/,EMAKI=/絵巻|絵詞|聖絵/;
  const L={ // 確かめた資料
    robe:["日本服飾史","https://www.iz2.or.jp/fukushoku/f_disp.php?page_no=0000042"],wear:["名古屋刀剣博物館の解説","https://www.meihaku.jp/hikarukimihe/heian-fashion/"],
    maibun:["鎌倉の埋蔵文化財12","https://www.city.kamakura.kanagawa.jp/treasury/documents/maibun12.pdf"],shikki:["鎌倉歴史文化交流館「出土漆器の美」","https://www.city.kamakura.kanagawa.jp/rekibun/documents/shikki-list.pdf"],
    kusado:["草戸千軒町遺跡出土品（文化庁）","https://kunishitei.bunka.go.jp/heritage/detail/201/00010625"],suzuri:["鎌倉国宝館の出品一覧","https://www.city.kamakura.kanagawa.jp/kokuhoukan/documents/2025-07komonjo-list.pdf"],
    yoshitoki:["北条義時書状（三重県）","https://www.bunka.pref.mie.lg.jp/rekishi/kenshi/asp/shijyo/detail551.html"],koi:["新潟県の解説","https://www.pref.niigata.lg.jp/sec/suisan/1229630479974.html"],
    kitsunebi:["コトバンク「狐火」","https://kotobank.jp/word/狐火"],kappa:["コトバンク「河童」","https://kotobank.jp/word/河童"],amida:["奈良国立博物館の阿弥陀如来坐像","https://www.narahaku.go.jp/collection/p-1112-0.html"],
    shijin:["京阪電車「京都ツウ」","https://www.keihan.co.jp/navi/kyoto_tsu/tsu201907.html"],kyoudai:["コトバンク「鏡台」","https://kotobank.jp/word/鏡台-52869"],shinden:["Weblio「寝殿造」","https://www.weblio.jp/content/%C2%A0%E5%AF%9D%E6%AE%BF%E9%80%A0%E3%82%8A"]
  };
  const ADD={kouran:[["ref","shinden"]],himegimi:[["ref","robe"],["ref","wear"]],nyobo:[["ref","robe"]],juni:[["ref","robe"]],kikoshi:[["ref","wear"]],aruji:[["ref","wear"]],kita_no_kata:[["ref","wear"]],
    kyoudai:[["ref","kyoudai"]],koi:[["ref","koi"]],kitsunebi:[["ref","kitsunebi"]],kappa:[["ref","kappa"],["later"]],chochin:[["later"]],yukionna:[["later"]],
    seiryu:[["ref","shijin"]],suzaku:[["ref","shijin"]],byakko:[["ref","shijin"]],genbu:[["ref","shijin"]],
    magemono:[["dig","maibun"]],hashi_k:[["dig","maibun"]],haizendai:[["dig","maibun"]],haizen_k:[["dig","shikki"]],urushiwan:[["dig","shikki"]],nifuda:[["dig","kusado"]],suzuri_k:[["dig","suzuri"]],
    shojo_k:[["doc","yoshitoki"]],kakite_k:[["doc","yoshitoki"]],amidabutsu:[["ref","amida"]]};
  // 作品名として拾わないもの / 説明の文で名を挙げても、後の時代の作品であるもの
  const LATER=/付喪神記|宗祇諸国物語|実隆公記/;
  const has=(s,id)=>s.split(" ").includes(id);
  const PLAY="emaki_frag1 emaki_frag2 emaki_frag3 emaki_frag4 emaki_frag5 emaki_frag6 emaki_desk oni shikigami seimei hitodama kappa chochin kitsunebi yukionna seiryu suzaku byakko genbu niuke haizendai kakite_k tsukai_k nihakobi_k haizen_k warawa";
  const CHECKED={kouran:"白木のままにしたのは、寝殿造りは木地だったとする説に合わせたため。金物の形や色は推定。",nyobo:"唐衣と裳の取り合わせは解説で確かめた。私邸でふだんどこまで正装したかは分かっていない。",
    himegimi:"袿を重ねた姿は解説で確かめた。細かな仕立てと顔は創作。",kita_no_kata:"袿を重ねた姿は解説で確かめた。細かな仕立てと顔は創作。",aruji:"立烏帽子に直衣・狩衣風の上衣。二つの衣の仕立ては描き分けていない。顔は創作。",
    kikoshi:"立烏帽子に直衣・狩衣風の上衣。二つの衣の仕立ては描き分けていない。顔は創作。",kyoudai:"銅鏡を柱に掛けるところは合わせた。五本足の台は、箱の形に簡略にしている。",koi:"錦鯉の柄を抑え、黒っぽい鯉に見えるようにした。"};
  function basis(id){
    const it=ITEMS[id];if(!it)return null;const text=(it.d+it.t).replace(/<[^>]+>/g,""),src=[],seen=new Set();
    const push=(kind,label,url)=>{const k=kind+(label||"");if(!seen.has(k)){seen.add(k);src.push({kind,label,url});}};
    for(const m of text.matchAll(TITLE))push(LATER.test(m[1])?"later":EMAKI.test(m[1])?"emaki":DOC.test(m[1])?"doc":"lit","『"+m[1]+"』");
    for(const [kind,key] of ADD[id]||[])push(kind,key?L[key][0]:"",key?L[key][1]:"");
    const look=CHECKED[id]?["一部を確かめた姿",CHECKED[id]]:has(PLAY,id)?["ゲームの演出","姿や置き場所は、遊びと学びのために作ったもの。"]
      :it.cat==="a"?["今の姿をもとにした表現","動植物の形や色は今見られるものに合わせ、置き場所は庭の見どころとして決めた。"]
      :it.cat==="p"?["推定で補った姿","役目は説明のとおり。衣の細部・顔・立ち位置は創作。"]
      :["推定で補った模型","大きさ・細部・置き場所は、学びやすいように整えた。特定の遺品や遺跡の復元ではない。"];
    return {src,look};
  }
  function html(id){
    const b=basis(id);if(!b||ITEMS[id].cat==="w")return "";
    const by={};b.src.forEach(s=>(by[s.kind]=by[s.kind]||[]).push(s));
    const src=Object.keys(KIND).filter(k=>by[k]).map(k=>`<span class="ib-tag">${KIND[k]}</span>`+by[k].filter(s=>s.label).map(s=>s.url?`<a href="${encodeURI(decodeURI(s.url))}" target="_blank" rel="noopener">${s.label}</a>`:s.label).join("、")).join("<br>")
      ||`<span class="ib-tag">一般的な説明</span>特定の作品や資料までは確かめていない。`;
    return `<dl class="item-basis"><dt>説明の手がかり</dt><dd>${src}</dd><dt>3Dの姿</dt><dd><span class="ib-tag">${b.look[0]}</span>${b.look[1]}</dd></dl>`;
  }
  return {basis,html,ADD,links:L,ids:()=>[...new Set([...Object.keys(ADD),...Object.keys(CHECKED),...PLAY.split(" ")])]};
})();
