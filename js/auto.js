/* 「自動編成」と「育成」の画面。計算は brain.js、共通の部品は app.js にある。 */
'use strict';
const MODES = { 1: '1編成', 3: '殿堂アリーナ', 5: '頂上リーグ' };
const LEVELS = { '-15': '低め', 0: '同じくらい', 15: '高め' };
const newAuto = () => ({ n: 3, lv: 0, map: '', foes: [[], [], [], [], []], off: [] });
const okHero = h => h === 'Twins' || (Object.hasOwn(PIECE, h) && !PIECE[h].mark && !PAIRS[h]);
const cleanAuto = a => {
  const d = newAuto(); if (!a || typeof a !== 'object') return d;
  return { n: MODES[a.n] ? +a.n : 3, lv: LEVELS[a.lv] ? +a.lv : 0, map: okId(a.map) ? a.map : '', foes: d.foes.map((_, i) => [...new Set(Array.isArray(a.foes?.[i]) ? a.foes[i].filter(okHero) : [])].slice(0, 5)), off: Array.isArray(a.off) ? a.off.filter(okHero) : [] };
};
let result = null;   // 直前の計算結果。{ plans, kinds, at, show }
const teamOf = side => [...new Set(Object.values(side).filter(id => !isSpirit(id) && !id.startsWith('c:')).map(id => PAIRS[id] || id))].slice(0, 5);
const autoMaps = () => { const a = db.auto, w = thisWeek() || nextWeek(); return a.n === 3 && w ? w.maps : Array(a.n).fill(MAPS.concat(db.maps).some(m => m.id === a.map) ? a.map : db.draft.map); };
const groupName = g => GROUP[g].core.slice(0, 3).map(heroName).join('・');
const pc = p => Math.round(p * 100) + '%';
const heroColor = h => piece(h === 'Twins' ? 'Elijah' : h).color;

/* ---------- 自動編成 ---------- */
function runAuto() {
  const a = db.auto, roster = Object.fromEntries(Object.entries(db.roster).map(([h, r]) => [h, a.off.includes(h) ? { k: -2, e: 0 } : r]));
  const foes = a.foes.slice(0, a.n), r = build({ roster, foes, level: a.lv }), maps = autoMaps();
  /* 相手が決まっていない試合の中で、並べやすい盤面に割り当てる */
  for (const p of r.plans) {
    const free = p.teams.map((_, i) => i).filter(i => !r.kinds[i]);
    p.teams.forEach((t, i) => { t.map = maps[i]; });
    if (new Set(maps).size > 1 && free.length > 1 && p.teams.length <= 3) {
      const fit = {}; const v = (t, m) => fit[t.x.key + m] ??= place(m, t.x.team).v;
      const perms = xs => xs.length < 2 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map(y => [x, ...y]));
      const best = perms(free).map(o => ({ o, s: o.reduce((s, from, i) => s + v(p.teams[from], maps[free[i]]), 0) })).sort((x, y) => y.s - x.s)[0].o, old = [...p.teams];
      best.forEach((from, i) => { p.teams[free[i]] = old[from]; old[from].map = maps[free[i]]; });
    }
  }
  result = { ...r, show: 0, need2: missing({ roster, foes, level: a.lv, plans: r.plans }) };
}
const autoSoon = () => { result = { busy: true }; render(); setTimeout(() => { try { runAuto(); } catch (e) { result = { fail: true }; } render(); }, 30); };

function autoPage() {
  const a = db.auto, n = Object.keys(db.roster).length, maps = autoMaps();
  const foe = i => { const t = a.foes[i], k = classify(t); return `<button type="button" class="foe" data-a="foe" data-v="${i}"><b>${a.n === 1 ? '相手' : `第${i + 1}の相手`}</b>${t.length ? `<span>${t.map(heroName).map(esc).join('、')}</span><span class="small muted">${k ? `${esc(groupName(k.g))}の型として計算` : t.length < 5 ? `あと${5 - t.length}体で見分けやすくなります` : '記録にない並びなので、平均的な相手として計算'}</span>` : '<span class="muted">未入力（平均的な相手として計算）</span>'}</button>`; };
  return `<div class="row head"><h1 class="grow">自動編成</h1></div>
    <div class="stack">
    <div class="seg">${Object.entries(MODES).map(([k, t]) => `<button type="button" data-a="mode" data-v="${k}" aria-pressed="${a.n === +k}">${t}</button>`).join('')}</div>
    <p class="muted small">${a.n === 3 ? `今週の3つの盤面（${maps.map(id => esc(mapOf(id).name.replace('Supreme Arena', 'SA'))).join('、')}）で、2勝以上する見込みが高い組を探します。` : a.n === 5 ? `5編成で3勝以上する見込みが高い組を探します。盤面は${esc(mapOf(maps[0]).name)}で並べます。` : `盤面は${esc(mapOf(maps[0]).name)}。変えるときは「盤面」の画面で選びます。`}</p>
    ${n ? '' : `<div class="notice">先に自分の育成を入れてください。よく使われる英雄だけで大丈夫です。<button type="button" class="btn main" data-a="tab" data-v="roster" style="display:block;margin-top:10px">育成を入れる</button></div>`}
    <h3>相手の編成（なくても組めます）</h3>
    ${Array.from({ length: a.n }, (_, i) => foe(i)).join('')}
    <div class="lv"><span class="small muted">相手の育成（自分の主力と比べて）</span><div class="seg">${['-15', '0', '15'].map(k => `<button type="button" data-a="lv" data-v="${k}" aria-pressed="${a.lv === +k}">${LEVELS[k]}</button>`).join('')}</div></div>
    ${a.off.length ? `<div class="offs"><span class="small muted">今回は使わない</span>${a.off.map(h => `<button type="button" class="chip" data-a="unoff" data-v="${esc(h)}">${esc(heroName(h))} ×</button>`).join('')}</div>` : ''}
    <button type="button" class="btn main" data-a="runauto"${n ? '' : ' disabled'}>${result && !result.busy ? 'もう一度組む' : '編成を組む'}</button>
    ${result ? resultPart() : ''}
    <p class="muted small">勝率は、${META_INFO.season}${META_INFO.games.toLocaleString()}戦の集計（<a href="${META_INFO.url}" target="_blank" rel="noopener">AFK Stargazer</a>、${META_INFO.updated}）に、凸と精錬の差を足した見込みです。元の記録は育成の進んだ上位の対戦が中心です。アクセサリ、並べ方、専用装備の差は計算に入っていません。</p>
    </div>`;
}
function resultPart() {
  if (result.busy) return '<p class="busy" role="status">組んでいます。</p>';
  if (result.fail) return '<p class="busy">計算が途中で止まりました。もう一度押してください。</p>';
  const a = db.auto, p = result.plans[result.show], got = p ? p.teams.length : 0;
  const more = result.need2.length ? result.need2.map(m => [m.h, `入れると${m.with.slice(0, 2).map(heroName).join('・')}などと組む候補が増えます（${pc(m.p)}）`]) : got < a.n ? KEYHEROES.filter(h => !db.roster[h]).slice(0, 6).map(h => [h, 'よく使われる英雄']) : [];
  const ask = more.length ? `<div class="ask"><h3>これも入れてください</h3><p class="small muted">まだ育成を入れていない英雄です。${got === a.n ? '持っていれば、もっと良い組が見つかるかもしれません。' : ''}持っていなければ「未所持」を選びます。</p>${more.map(([h, t]) => heroRow(h, t)).join('')}</div>` : '';
  if (!p) return `<p class="busy">今の入力だけでは、5人そろう組がありません。</p>${ask}`;
  return `${result.plans.length > 1 ? `<div class="seg">${result.plans.map((x, i) => `<button type="button" data-a="plan" data-v="${i}" aria-pressed="${i === result.show}">案${i + 1}　${pc(a.n === 1 ? x.teams[0].p : x.all)}</button>`).join('')}</div>` : ''}
    ${a.n > 1 && got === a.n ? `<p class="sum"><b class="num">${pc(p.all)}</b> ${result.need}勝以上する見込み</p>` : ''}
    ${got < a.n ? `<p class="notice">英雄が足りず、${got}編成までしか組めませんでした。</p>` : ''}
    ${p.teams.map((t, i) => teamCard(t, i)).join('')}
    ${got > 1 ? `<button type="button" class="btn" data-a="keepall">${got}編成をまとめて保存</button>` : ''}${ask}`;
}
function teamCard(t, i) {
  const g = GROUP[t.x.g], n = t.x.w + t.x.l, k = result.kinds[i], a = db.auto;
  return `<section class="team"><div class="row"><h2 class="grow">${a.n > 1 ? `第${i + 1}　` : ''}<span class="small muted">${esc(mapOf(t.map).name)}</span></h2><b class="big num">${pc(t.p)}</b></div>
    <div class="five">${t.x.team.map(h => `<button type="button" class="chip" style="--c:${heroColor(h)}" data-a="off" data-v="${esc(h)}" aria-label="${esc(heroName(h))}を今回は使わない">${esc(heroName(h))}</button>`).join('')}</div>
    <p>${t.art.n}</p>
    <p class="small muted">${n ? `この5人の記録は${t.x.w}勝${t.x.l}敗${n < 20 ? '（数が少なく、当てになりにくい）' : ''}` : `この5人そろっての記録はなし。似た型は${g.w}勝${g.l}敗`}。${k ? (t.v ? `相手の型とは${t.v[0]}勝${t.v[1]}敗。` : '相手の型との直接の記録はなし。') : ''}${t.diff <= -9 ? '自分の主力より育成が浅い組です。' : ''}${a.n > 1 && t.p < .35 ? 'ここは捨てて、ほかで勝つ形です。' : ''}</p>
    <button type="button" class="btn" data-a="toboard" data-v="${i}">盤面に並べる</button></section>`;
}
const formFrom = (t, i) => {
  const foe = db.auto.foes[i] || [];
  return { ...newDraft(t.map), ally: place(t.map, t.x.team).at, art: t.art.n, name: db.auto.n > 1 ? `自動 第${i + 1} ${t.x.team.slice(0, 2).map(heroName).join('・')}` : '', note: `見込み ${pc(t.p)}${foe.length ? `\n相手 ${foe.map(heroName).join('、')}` : ''}` };
};

/* 相手の英雄を選ぶ */
const foeSheet = i => open(db.auto.n === 1 ? '相手の編成' : `第${+i + 1}の相手`, drawFoe, { i: +i, q: '', fac: '', foe: true }, 'full');
function drawFoe(v) {
  const t = db.auto.foes[v.i];
  return `<div class="find"><div class="five">${t.map(h => `<button type="button" class="chip" style="--c:${heroColor(h)}" data-a="foehero" data-v="${esc(h)}">${esc(heroName(h))} ×</button>`).join('') || '<span class="muted small">相手の英雄を5体まで選びます。順番は関係ありません。</span>'}</div>
    <div class="two"><button type="button" class="btn" data-a="shot">スクショから読む</button><button type="button" class="btn main" data-a="close">決定</button></div>
    <input type="search" id="q" placeholder="名前で探す（ひらがなでも可）" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="名前で探す" value="${esc(v.q)}">
    <div class="chips">${['', ...Object.keys(HEROES)].map(k => `<button type="button" data-a="foefac" data-v="${k}" aria-pressed="${v.fac === k}">${k ? `<i style="background:${FACTIONS[k]}"></i>` : ''}${k || 'よく使われる'}</button>`).join('')}</div></div>
    <input type="file" id="shotfile" accept="image/*" hidden>
    <div id="hits">${foeHits(v)}</div>`;
}
const ALLHEROES = () => ['Twins', ...Object.values(PIECE).filter(p => !p.mark && !PAIRS[p.id]).map(p => p.id)];
function foeHits(v) {
  const t = db.auto.foes[v.i], q = kana(v.q), fac = h => piece(h === 'Twins' ? 'Elijah' : h).faction;
  const base = q || v.fac ? [...OFTEN, ...ALLHEROES().filter(h => !OFTEN.includes(h))] : OFTEN.slice(0, 60);
  const list = base.filter(h => (!v.fac || fac(h) === v.fac) && (!q || kana(heroName(h)).includes(q)));
  return `<div class="heroes">${list.map(h => `<button type="button" class="hero" style="--c:${heroColor(h)}" data-a="foehero" data-v="${esc(h)}"${t.includes(h) ? ' data-on' : ''}><b>${esc(heroName(h))}</b><span>${t.includes(h) ? '選択中' : fac(h)}</span></button>`).join('')}</div>${list.length ? '' : '<p class="muted small">見つかりません。</p>'}`;
}

/* ---------- 育成 ---------- */
const FIRST = 24;   // 先に入れてもらう英雄の数
function heroRow(h, why) {
  const r = db.roster[h];
  return `<div class="hr" style="--c:${heroColor(h)}"><b>${esc(heroName(h))}</b>
    <select data-rank="${esc(h)}" aria-label="${esc(heroName(h))}のランク"${r ? '' : ' class="yet"'}>${r ? '' : '<option value="" selected>未入力</option>'}${[...RANKS].reverse().map(([k, t]) => `<option value="${k}"${r && r.k === k ? ' selected' : ''}>${t}</option>`).join('')}</select>
    <select data-gear="${esc(h)}" aria-label="${esc(heroName(h))}の専用装備"${r && r.k >= 0 ? '' : ' disabled'}>${[...GEARS].reverse().map(([e, t]) => `<option value="${e}"${(r ? r.e : 0) === e ? ' selected' : ''}>${e ? t : '専用なし'}</option>`).join('')}</select>${why ? `<span class="small muted">${esc(why)}</span>` : ''}</div>`;
}
function rosterPage() {
  const done = h => !!db.roster[h], a = KEYHEROES.slice(0, FIRST), b = KEYHEROES.slice(FIRST), c = Object.keys(db.roster).filter(h => !KEYHEROES.includes(h));
  const part = (t, sub, list) => `<h3>${t}<span class="num">　${list.filter(done).length}/${list.length}</span></h3><p class="muted small">${sub}</p><div class="hrs">${list.map(h => heroRow(h)).join('')}</div>`;
  return `<div class="row head"><h1 class="grow">自分の育成</h1><button type="button" class="btn" data-a="rostertext">まとめて入力</button></div>${homeNote()}
    <div class="stack">${part('先に入れる英雄', '勝率の高い編成でよく使われる順です。ここだけでも組めます。', a)}
    ${part('あると候補が広がる英雄', '足りないときは、自動編成の画面でも案内します。', b)}
    ${c.length ? `<details><summary>ほかに入力した英雄　${c.length}体</summary><p class="muted small">勝率の計算に出てこない英雄です。</p><div class="hrs">${c.map(h => heroRow(h)).join('')}</div></details>` : ''}
    <button type="button" class="btn main" data-a="tab" data-v="auto">自動編成へ</button>
    <p class="muted small">育成はこの端末の中だけに保存します。外には送りません。</p></div>`;
}
function setHero(h, k, e) {
  db.roster[h] = { k, e: k < 0 ? 0 : e ?? db.roster[h]?.e ?? 0 }; db.rosterAt = Date.now(); store();
}
const rosterSheet = () => open('まとめて入力', () => `
  <p class="small">育成の表をコピーして貼るか、「ローランド P4 精錬4」のように名前とランクを書いて貼ります。読めた英雄だけ書き換えます。</p>
  <textarea id="rtext" rows="8" placeholder="ローランド P4 精錬4、フリーレン P4 精錬4、セイン S+ EX20"></textarea>
  <button type="button" class="btn main" data-a="readroster">読み込む</button>
  ${Object.keys(db.roster).length ? `<label class="field">今の育成（別の端末に写すとき用）<textarea readonly id="ftext" rows="6">${esc(rosterText(db.roster))}</textarea></label><button type="button" class="btn" data-a="copytext">文字をコピー</button><button type="button" class="btn danger" data-a="wiperoster">育成の入力をすべて消す</button>` : ''}`);

/* ---------- 押したとき ---------- */
const autoAct = {
  mode: v => { db.auto.n = +v; result = null; store(); render(); },
  lv: v => { db.auto.lv = +v; store(); if (result && !result.busy) autoSoon(); else render(); },
  runauto: () => autoSoon(),
  plan: v => { result.show = +v; render(); },
  off: h => { db.auto.off.push(h); store(); autoSoon(); toast(`${heroName(h)}を外して組み直します`); },
  unoff: h => { db.auto.off = db.auto.off.filter(x => x !== h); store(); if (result) autoSoon(); else render(); },
  foe: i => foeSheet(i),
  foefac: v => { view.fac = v; view.q = $('#q').value; drawKeep(); },
  foehero: h => {
    const t = db.auto.foes[view.i], i = t.indexOf(h);
    if (i >= 0) t.splice(i, 1); else if (t.length >= 5) return toast('相手は5体までです。外してから選んでください'); else t.push(h);
    result = null; store(); drawKeep();
  },
  toboard: i => { const t = result.plans[result.show].teams[+i], f = formFrom(t, +i); sel = null; change(d => Object.assign(d, f)); tab = 'board'; render(); scrollTo(0, 0); toast('並べ方は目安です。印の付き方はゲームで確かめてください', true); },
  keepall: () => {
    const before = db.saved.length, day = md(today()), now = Date.now();
    result.plans[result.show].teams.forEach((t, i) => { const f = formFrom(t, i); db.saved.push({ ...core(f), id: uid(), name: `${day} ${f.name}`, battles: [], updatedAt: now - i }); });
    if (!store()) { db.saved.length = before; return; }
    tab = 'list'; render(); scrollTo(0, 0); toast('保存しました。勝ち負けも記録できます');
  },
  counter: () => { const t = teamOf(db.draft.foe); if (!t.length) return toast('先に敵のマスに相手の英雄を置いてください'); Object.assign(db.auto, { n: 1, map: db.draft.map }); db.auto.foes[0] = t; store(); close(); tab = 'auto'; autoSoon(); scrollTo(0, 0); },
  rostertext: rosterSheet,
  readroster: () => {
    const r = readRoster($('#rtext').value), n = Object.keys(r).length;
    if (!n) return toast('英雄の名前とランクが見つかりませんでした');
    Object.assign(db.roster, r); db.rosterAt = Date.now(); result = null; store(); close();
    const left = KEYHEROES.slice(0, FIRST).filter(h => !db.roster[h]).length;
    toast(`${n}体の育成を読み込みました${left ? `。先に入れる英雄はあと${left}体です` : ''}`);
  },
  wiperoster: () => { if (!confirm('入力した育成をすべて消しますか？元に戻せません。')) return; db.roster = {}; db.rosterAt = Date.now(); result = null; store(); close(); },
};
document.addEventListener('change', e => {
  const s = e.target, h = s.dataset?.rank || s.dataset?.gear;
  if (!h || s.value === '') return;
  if (s.dataset.rank) setHero(h, +s.value); else setHero(h, db.roster[h].k, +s.value);
  if (tab === 'auto' && result) return autoSoon();
  /* 入力の途中で画面が動かないよう、この行だけ描き直す */
  const row = s.closest('.hr'), at = s.dataset.rank ? 'rank' : 'gear';
  row.outerHTML = heroRow(h);
  document.querySelector(`[data-${at}="${CSS.escape(h)}"]`)?.focus({ preventScroll: true });
});
