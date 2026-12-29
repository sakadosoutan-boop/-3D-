/* Register the independently built demo's tiny title link, idempotently. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),file=path.join(root,"寝殿造り3D探訪_統合版.html"),mp=path.join(__dirname,"app-manifest.json");
let html=fs.readFileSync(file,"utf8"),manifest=JSON.parse(fs.readFileSync(mp,"utf8"));
const name="river-gate-entry",src="src/app/river-gate-entry.js";
if(!manifest.some(b=>b.name===name)){
  const begin="/* APP_RIVER_GATE_ENTRY_EMBED_BEGIN ("+src+" から自動生成。ここを直接編集しない) */",end="/* APP_RIVER_GATE_ENTRY_EMBED_END */";
  let anchor="/* ============================================================\n   起動ローディングを閉じる";if(!html.includes(anchor))anchor=anchor.replace(/\n/g,"\r\n");
  assert.equal(html.split(anchor).length,2,"unique boot anchor");
  html=html.replace(anchor,()=>begin+"\n"+fs.readFileSync(path.join(root,src),"utf8")+"\n"+end+"\n"+anchor);
  manifest.push({name,src,kind:"markers-exist",begin,end});
  fs.writeFileSync(file,html);fs.writeFileSync(mp,JSON.stringify(manifest,null,2)+"\n");
}
console.log("river-gate demo title entry registered");
