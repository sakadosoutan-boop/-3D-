/* 2026-12-30 の監査で直した件のうち、実際の画面でしか確かめられないものの回帰検査。
   smoke-playwright.js から呼ばれ、PC(1280×720)とスマホ(390×844)の二つの大きさで同じことを確かめる。 */
const SIZES = [
  { name: 'pc', viewport: { width: 1280, height: 720 } },
  { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
];
const init = () => {
  window.SHINDEN_ONLINE_CONFIG = { enabled: false };
  /* 指定した要素の中央と上下の端が、ほかの要素に隠れず画面の中にあるか */
  window.__auditVisible = (el) => {
    if (!el) return 'none';
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return 'empty';
    if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) return `outside ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`;
    for (const y of [r.top + 3, (r.top + r.bottom) / 2, r.bottom - 3]) {
      /* 黒帯は pointer-events:none なので、重なりは要素の並び(elementsFromPoint)ではなく帯の位置と z-index で見る */
      const hit = document.elementFromPoint((r.left + r.right) / 2, y);
      if (!hit || !(hit === el || el.contains(hit) || hit.contains(el))) return `covered by ${hit ? hit.id || hit.className || hit.tagName : 'nothing'}`;
    }
    return 'ok';
  };
};

async function checkGame(browser, target, size) {
  const errors = [], page = await browser.newPage(size);
  const expect = (ok, message) => { if (!ok) errors.push(`[audit ${size.name}] ${message}`); };
  await page.addInitScript(init);
  try {
    await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.waitForFunction(() => typeof KENKO_HERMITAGE !== 'undefined' && typeof APP !== 'undefined', null, { timeout: 90_000 });
    /* ここで見るのは仕組みと配置なので、画面を保存しない時は描画を省いて速く進める */
    if (!process.env.AUDIT_SHOTS) await page.evaluate(() => { renderer.render = () => {}; });

    /* 垣間見: 三つの地点から姿が見え、始めた場所は見回りの外で、動くまで見回りが始まらず、終われば元に戻る */
    const kaimami = await page.evaluate(async () => {
      if (typeof onboardClose === 'function') onboardClose();
      const places = () => JSON.stringify([...people.map((p) => p.g), interactables.michoudai.roots[0]].map((g) => [g.position.x, g.position.z, g.rotation.y, g.visible].map((v) => typeof v === 'number' ? +v.toFixed(3) : v)));
      enterMode('walk');
      const before = places();
      enterMode('kaimami');
      const k = APP.kaimami, stand = (x, z) => {
        const h = people[0].g.position, y = groundH(x, z) + 1.62;
        camera.position.set(x, y, z); camera.rotation.order = 'YXZ';
        camera.rotation.set(Math.atan2(h.y + .85 - y, Math.hypot(h.x - x, h.z - z)), Math.atan2(-(h.x - x), -(h.z - z)), 0);
        camera.updateMatrixWorld(true);
        const spot = KAIMAMI_SECRETS.find((s) => Math.hypot(x - s.x, z - s.z) < s.r);
        return [spot ? spot.id : 'none', kaimamiLookAtHime(spot), kaimamiSeesHime(k)].join();
      };
      const gap = Math.min(...k.watchers.map((w) => Math.hypot(player.pos.x - w.cx, player.pos.z - w.cz) - Math.max(w.rx, w.rz) - w.range));
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const waiting = !k.moved && k.clock === 0 && k.caught === 0;
      /* 東の格子が上がりきるのを待つ */
      for (let i = 0; i < 60 && !/true$/.test(stand(12.7, -3.8)); i++) await new Promise((resolve) => setTimeout(resolve, 250));
      const views = [stand(12.7, -3.8), stand(3.5, -7.0), stand(8.9, 3.2)], hidden = stand(3.0, -7.6);
      enterMode('walk');
      return { views, hidden, gap, waiting, restored: places() === before && APP.kaimami === null };
    });
    expect(kaimami.views.join('|') === 'east,true,true|north,true,true|tsumado,true,true', `垣間見の地点から姫君が見えない: ${kaimami.views.join('|')}`);
    expect(/false$/.test(kaimami.hidden), '垣間見で、柱の陰なのに見えたことになる');
    expect(kaimami.gap > 1, `垣間見の開始地点が見回りに近い: ${kaimami.gap}`);
    expect(kaimami.waiting, '垣間見で、動く前に見回りが始まる');
    expect(kaimami.restored, '垣間見の後、人物か御帳台が元に戻らない');

    /* 恋文: 出迎えの女房は立ってこちら(南)を向く。返歌は相手の季節のもの */
    const koibumi = await page.evaluate(() => ({
      kinds: RENAI_TARGETS.map((t) => t.season),
      poems: RENAI_TARGETS.map((t) => renaiKaeshiFor(t, 'high').poem === RENAI_KAESHI[t.season].high.poem),
      distinct: new Set(RENAI_TARGETS.map((t) => renaiKaeshiFor(t, 'high').poem)).size,
    }));
    expect(koibumi.poems.every(Boolean) && koibumi.distinct === new Set(koibumi.kinds).size, '恋文の返歌が相手の季節と合わない');

    /* 物語の歌合: 二番続けて取れば「無敗」として返り、真の結末の条件を満たせる */
    const utakai = await page.evaluate(() => [['win', 'win'], ['win', 'lose', 'win'], ['lose', 'lose']].map((rounds) => {
      let got = null;
      enterMode('utakai');
      APP.utakai.rounds = rounds.map((outcome) => ({ outcome }));
      APP.storyUtakai = (...args) => { got = args.join(); };
      endUtakai();
      return got;
    }).join('|'));
    expect(utakai === 'true,2,0|true,2,1|false,0,2', `物語の歌合の勝敗が正しく返らない: ${utakai}`);

    /* 物語: 上下の黒帯が、文字とボタンの奥にある */
    const story = await page.evaluate(async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), $id = (id) => document.getElementById(id);
      enterMode('story');
      for (let i = 0; i < 200 && getComputedStyle($id('loadingScreen')).display !== 'none'; i++) await wait(50);
      if (typeof hideModeBrief === 'function') hideModeBrief(true);
      /* 章題の札と幕は下げ、選択肢が三つ並んだ会話の画面にそろえる */
      ['stPanel', 'stChCard', 'storyFade', 'ukCut'].forEach((id) => { const e = $id(id); if (e) e.style.display = 'none'; });
      const box = $id('stBox'), host = $id('stOpts');
      box.style.display = 'block'; box.classList.add('choosing');
      $id('stSpk').textContent = '選べ'; $id('stText').textContent = 'どうする。';
      host.replaceChildren(...['一つ目の答え', '二つ目の答え', '三つ目の答え'].map((text, i) => { const b = document.createElement('button'); b.className = 'st-opt'; b.textContent = `${i + 1}. ${text}`; return b; }));
      await wait(900);
      const bar = $id('letterboxBottom'), z = (e) => +getComputedStyle(e).zIndex || 0;
      return {
        bar: Math.round(bar.getBoundingClientRect().height), barZ: z(bar), hudZ: z($id('storyHud')),
        options: [...host.children].map(window.__auditVisible), quit: window.__auditVisible($id('stQuit')),
        chip: document.querySelector('#storyHud .st-chip').getBoundingClientRect().right <= $id('stMenuBtn').getBoundingClientRect().left,
      };
    });
    if (process.env.AUDIT_SHOTS) await page.screenshot({ path: `${process.env.AUDIT_SHOTS}/story-${size.name}.png` });
    expect(story.bar > 20 && story.barZ < story.hudZ, `物語の黒帯が手前にある: ${JSON.stringify(story)}`);
    expect(story.options.length === 3 && story.options.every((v) => v === 'ok'), `物語の選択肢が見えない: ${story.options.join('|')}`);
    expect(story.chip, '物語の題の札が、右上のボタンと重なる');
    expect(story.quit === 'ok', `物語の閉じるボタンが見えない: ${story.quit}`);
  } catch (error) {
    errors.push(`[audit ${size.name}] ${error.message}`);
  } finally { await page.close(); }
  return errors;
}

/* 3Dを表示できない端末: 読み込み中のまま止まらず、理由と「もう一度開く」が画面の中に出る */
async function checkBootFailure(browser, target, size) {
  const errors = [], page = await browser.newPage(size);
  await page.addInitScript(init);
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/i.test(type) ? null : get.call(this, type, ...rest); };
  });
  try {
    await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.waitForFunction(() => document.getElementById('bootLoader')?.classList.contains('failed'), null, { timeout: 30_000 });
    const boot = await page.evaluate(() => {
      const root = document.getElementById('bootLoader');
      return { text: root.innerText, button: window.__auditVisible([...root.querySelectorAll('button')].find((b) => /もう一度開く/.test(b.textContent))), wide: document.documentElement.scrollWidth <= innerWidth + 1 };
    });
    if (process.env.AUDIT_SHOTS) await page.screenshot({ path: `${process.env.AUDIT_SHOTS}/boot-${size.name}.png` });
    if (!/この端末では3Dを表示できません/.test(boot.text) || !/別のブラウザ/.test(boot.text)) errors.push(`[audit ${size.name}] 起動できない理由と対処が出ない`);
    if (boot.button !== 'ok') errors.push(`[audit ${size.name}] 「もう一度開く」が見えない: ${boot.button}`);
    if (!boot.wide) errors.push(`[audit ${size.name}] 起動エラーの画面が横にはみ出す`);
  } catch (error) {
    errors.push(`[audit ${size.name}] boot: ${error.message}`);
  } finally { await page.close(); }
  return errors;
}

module.exports = async function auditFixesChecks(browser, target) {
  const errors = [];
  for (const { name, ...size } of SIZES) {
    errors.push(...await checkBootFailure(browser, target, { name, ...size }));
    errors.push(...await checkGame(browser, target, { name, ...size }));
  }
  return errors;
};
