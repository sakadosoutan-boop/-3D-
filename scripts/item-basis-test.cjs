/* 図鑑の「説明の手がかり」: どの項目にも区別が付き、参照先が https で、裏付けのない断定が戻っていないこと */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'../src/app',f),'utf8');
const {ITEMS,B}=new Function(read('items.js')+read('item-basis.js')+';return{ITEMS,B:ITEM_BASIS}')();
assert.deepEqual(B.ids().filter(id=>!ITEMS[id]),[]);
for(const l of Object.values(B.links))assert.match(l[1],/^https:\/\//);
for(const [id,a] of Object.entries(B.ADD))for(const [kind,key] of a)assert(!key||B.links[key],`${id}: ${kind}/${key}`);
let general=0;
for(const id of Object.keys(ITEMS)){const h=B.html(id),b=B.basis(id);assert(h.includes('説明の手がかり')&&b.look[1],id);assert.doesNotMatch(h,/undefined/);if(!b.src.length){general++;assert(h.includes('一般的な説明'),id);}}
const t=id=>ITEMS[id].d+ITEMS[id].t;
assert.doesNotMatch(t('kitsunebi'),/枕草子/);assert.doesNotMatch(t('kappa'),/平安時代には/);assert.match(t('koi'),/江戸時代/);assert.match(t('fuji'),/飛香舎/);assert.match(t('suzaku'),/大内裏/);
assert.match(t('hioke'),/昼になりて/);assert.doesNotMatch(t('hioke'),/朝の火桶/);assert.match(t('kyoudai'),/五本足/);
console.log(JSON.stringify({status:'ok',items:Object.keys(ITEMS).length,general}));
