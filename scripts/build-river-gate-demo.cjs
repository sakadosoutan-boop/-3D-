/* Generate an offline standalone demo from reviewable sources and the existing MIT Three r128. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),dir=path.join(root,"src/river-gate-demo");
const read=name=>fs.readFileSync(path.join(dir,name),"utf8").replace(/\r\n/g,"\n");
const main=fs.readFileSync(path.join(root,"寝殿造り3D探訪_統合版.html"),"utf8").replace(/\r\n/g,"\n");
const match=main.match(/<script>([\s\S]*?)<\/script>/);
assert(match&&match[1].includes("Three.js r128 embedded for offline file:// use"),"Expected first inline script to be embedded Three r128");
assert(match[1].length>590000&&match[1].length<620000&&match[1].includes("SPDX-License-Identifier: MIT"),"Vendor size/license changed; re-inspect before embedding");
const safe=text=>text.replace(/<\/script/gi,"<\\/script");
const css=["app.css","defense.css","race-ui.css"].map(read).join("\n");
const js=["world.js","course.js","track-fx.js","replay.js","script.js","race.js","defense.js","app.js"].map(name=>"\n/* Source: src/river-gate-demo/"+name+" */\n"+read(name)).join("\n");
const html=read("page.html").replace("/* RG_STYLES */",()=>css).replace("/* RG_VENDOR */",()=>safe(match[1])).replace("/* RG_SCRIPTS */",()=>safe(js));
assert(!html.includes("/* RG_"),"Unresolved build slot");
const target=path.join(root,"demos/river-gate.html");
if(process.argv.includes("--check")){assert(fs.existsSync(target),"Run npm run build:river-gate-demo");assert.equal(fs.readFileSync(target,"utf8").replace(/\r\n/g,"\n"),html,"Demo is stale; run npm run build:river-gate-demo");console.log("river-gate demo is in sync");}
else{fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,html);console.log("Built demos/river-gate.html ("+Buffer.byteLength(html)+" bytes, offline)");}
