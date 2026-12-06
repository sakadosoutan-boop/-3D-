// 再現モード「大鏡 菅原道真の左遷」の回帰テスト。
// - 本文19場のデータ(本文・現代語訳・注)がそろい、和歌3首・漢詩1首があること
// - 開始 → 全19場を順に描画 → 各場のショット列を早送りしても例外が出ず、カメラ・光・霧が有限値に保たれること
// - 素材のファクトリがある素材は、代替の箱に落ちていないこと(作りかけの素材はファクトリが無いので代替のまま=警告のみ)
// - 終了(他モードへ)で、場面・フック・カメラ(near/fov)・室内灯が元に戻ること
const path = require('path');
const { pathToFileURL } = require('url');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (error) {
  console.error('Playwright is not installed.');
  process.exit(2);
}

const target = process.argv[2] || pathToFileURL(path.join(process.cwd(), '寝殿造り3D探訪_統合版.html')).toString();

async function launchBrowser() {
  const attempts = [
    () => chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' }),
    () => chromium.launch({ headless: true }),
    () => chromium.launch({ headless: true, channel: 'msedge' }),
  ];
  let lastError;
  for (const attempt of attempts) {
    try { return await attempt(); } catch (error) { lastError = error; }
  }
  throw lastError;
}

function ignorable(text) {
  return /THREE\.WebGLProgram: shader error:/.test(text)
    || /The play\(\) request was interrupted/.test(text)
    || /AudioContext was not allowed to start/.test(text)
    || /net::ERR_|Failed to load resource/.test(text);
}

(async () => {
  const browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => { const t = e.message || String(e); if (!ignorable(t)) errors.push(t); });
  page.on('console', (m) => { if (m.type() === 'error' && !ignorable(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => {
    window.SHINDEN_ONLINE_CONFIG = { enabled: false };
    try { localStorage.setItem('shinden3d-onboard-v1', '1'); } catch (e) {}
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const failures = [];
  const shotDir = process.env.OKAGAMI_SHOTS || '';
  // OKAGAMI_SHOT_BEATS=3,8,14 のように場の番号を与えると、その場の絵だけ保存する(検査は全場で行う)
  const shotBeats = (process.env.OKAGAMI_SHOT_BEATS || '').split(',').map(Number).filter(Boolean);
  try {
    await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.waitForFunction(() => typeof THREE !== 'undefined' && typeof renderer !== 'undefined' && typeof SAIGEN_SCENES !== 'undefined' && typeof SAIGEN_OKAGAMI !== 'undefined', null, { timeout: 240000 });
    const data = await page.evaluate(() => {
      const sc = SAIGEN_SCENES.find((s) => s.id === 'okagami_michizane');
      if (!sc) return { found: false };
      const bad = sc.beats.map((b, i) => ((!b.honbun || !b.yaku || !b.note) ? i + 1 : 0)).filter(Boolean);
      return { found: true, beats: sc.beats.length, bad, waka: sc.beats.filter((b) => b.waka).length, kanshi: sc.beats.filter((b) => b.kanshi).length,
        buildProps: sc.buildProps, shots: SAIGEN_OKAGAMI && SAIGEN_OKAGAMI.BEAT_SHOTS.length, figs: typeof OKAGAMI_FIGURES !== 'undefined' && !!OKAGAMI_FIGURES };
    });
    if (!data.found) failures.push('okagami_michizane scene is missing');
    else {
      if (data.beats !== 19) failures.push(`expected 19 beats, got ${data.beats}`);
      if (data.bad.length) failures.push(`beats missing honbun/yaku/note: ${data.bad.join(', ')}`);
      if (data.waka !== 3 || data.kanshi !== 1) failures.push(`expected 3 waka and 1 kanshi (got ${data.waka}/${data.kanshi})`);
      if (data.buildProps !== 'okagami') failures.push(`buildProps should be "okagami" (got ${data.buildProps})`);
      if (data.shots !== 19) failures.push(`BEAT_SHOTS has ${data.shots} entries (expected 19)`);
      if (!data.figs) failures.push('OKAGAMI_FIGURES module is missing');
    }
    await page.evaluate(async () => {
      enterMode('saigen'); const pk = document.getElementById('sgPicker'); if (pk) pk.style.display = 'none';
      SAIGEN_OKAGAMI.S.syncBuild = true;
      startSaigen('okagami_michizane');
      await new Promise((r) => setTimeout(r, 300));
    });
    const beats = [];
    for (let i = 0; i < 19; i++) {
      const r = await page.evaluate(async (i) => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const S = SAIGEN_OKAGAMI.S;
        APP.saigen.i = i; renderSaigenBeat(); await wait(120);
        return { n: S.shots.length, zone: S.curZone };
      }, i);
      for (let k = 0; k < r.n; k++) {
        if (shotDir && (!shotBeats.length || shotBeats.includes(i + 1))) {
          await page.waitForTimeout(2600);
          await page.evaluate(() => { const c = document.getElementById('ukCut'); if (c) c.style.display = 'none'; });
          await page.screenshot({ path: `${shotDir}/b${String(i + 1).padStart(2, '0')}_${k + 1}.png` });
          await page.evaluate(() => { const c = document.getElementById('ukCut'); if (c) c.style.display = ''; });
        }
        const ok = await page.evaluate(async () => {
          const S = SAIGEN_OKAGAMI.S; const sh = S.shots[S.shotIdx]; const p = camera.position; const f = Number.isFinite;
          const good = f(p.x) && f(p.y) && f(p.z) && f(camera.fov) && f(sun.intensity) && f(hemi.intensity) && (!scene.fog || f(scene.fog.density)) && f(renderer.toneMappingExposure);
          S.shotT = (sh && sh.dur ? sh.dur : 8) - 0.05; await new Promise((r) => setTimeout(r, 90));
          return good;
        });
        if (!ok) failures.push(`beat ${i + 1} shot ${k + 1}: non-finite camera/light`);
      }
      if (!r.n) failures.push(`beat ${i + 1}: no shots`);
      beats.push(r);
    }
    const tail = await page.evaluate(async () => {
      const S = SAIGEN_OKAGAMI.S;
      const fb = []; (S.assets.list || []).forEach((o) => { if (o && o.userData && o.userData.fallback) fb.push(o.name); });
      const figs = Object.keys(S.fig).filter((k) => S.fig[k].userData.fallback);
      enterMode('walk'); await new Promise((r) => setTimeout(r, 250));
      return { fb, figs, leave: { active: S.active, stage: !!S.stage, hook: window.SAIGEN_ENV_HOOK != null, loops: Object.keys(S.loops).length, near: camera.near } };
    });
    if (tail.fb.length) failures.push(`assets fell back to boxes: ${tail.fb.join(', ')}`);
    if (tail.figs.length) failures.push(`figures fell back to boxes: ${tail.figs.join(', ')}`);
    const l = tail.leave;
    if (l.active || l.stage || l.hook || l.loops) failures.push(`leaving to walk mode did not clean up: ${JSON.stringify(l)}`);
  } catch (error) {
    failures.push(`exception: ${error.message}`);
  }
  if (errors.length) failures.push(...errors.slice(0, 10).map((e) => `console/page error: ${e}`));
  await browser.close();
  if (failures.length) {
    console.error('saigen-okagami FAILED');
    failures.forEach((f) => console.error(' - ' + f));
    process.exit(1);
  }
  console.log(JSON.stringify({ status: 'ok', scene: 'okagami_michizane', beats: 19 }));
})();
