/* 「次に育てる英雄」。手持ちの英雄を1体ずつ、ランクか武器を1段だけ上げたと仮定して組み直し、勝率の見込みがどれだけ伸びるかを比べる。
   相手の強さは今の自分と同じくらいに固定する（上げた分だけ相手も強くなる、とは見ない）。相手の編成は決めない。 */
'use strict';
const WSTEPS = [0, 5, 10, 15, 20, 25, 26, 27, 28, 29];
/* 1段上げた育成。上げられないときは null。武器は M+ から開く */
const stepUp = (r, by) => {
  if (!usable(r)) return null;
  if (by === 'k') return r.k < 4 ? { ...r, k: r.k + 1 } : null;
  const i = WSTEPS.indexOf(r.e); return r.k >= -2 && i >= 0 && i < WSTEPS.length - 1 ? { ...r, e: WSTEPS[i + 1] } : null;
};
const SHAKES = 200;   // 記録の誤差の分だけ勝率をずらして、比べ直す回数
/* 途中で画面に戻れるように、英雄1体ごとに進み具合（0〜1）を yield する。
   1. 今の育成と、1体ずつ上げた育成のそれぞれで、良い案を集める
   2. 集めた案すべての見込みを、5人ごとの勝率を記録の誤差の分だけずらしながら、何度も比べる
   伸びは、その平均。記録では決められない差を「伸びの差」として出さないため。
   返すのは { now, n, groups: [{ lo, hi, list: [{ h, from, to, up, x }] }], flat: [h], max: [h], out: [h] } */
function* raises({ roster, n, by = 'k', plain = false, wide = 300 }) {
  const need = Math.floor(n / 2) + 1, base = baseline(roster, n), low = base / 5 - 25, idx = {}; let bits = 0;
  const side = { kinds: Array(n).fill(null), sums: Array(n).fill(base) }, set = Array(n).fill(false);
  const ready = LINES.filter(x => x.team.every(h => usable(roster[h]))).map(x => {
    let a = 0, b = 0; for (const h of x.team) { const i = idx[h] ??= bits++; if (i < 30) a |= 1 << i; else b |= 1 << (i - 30); }
    return { x, a, b, arts: plain ? plainArts(x.g) : artOptions(x.g), sum: x.team.reduce((s, h) => s + points(roster[h]), 0), weak: x.team.filter(h => points(roster[h]) < low) };
  });
  const find = (h, gain) => {
    const pool = ready.filter(c => c.weak.every(w => w === h && points(roster[h]) + gain >= low)).map(c => { const sum = c.sum + (c.x.team.includes(h) ? gain : 0); return { ...c, sum, ps: [Array(n).fill(chance(c.x, c.arts[0]?.d || 0, sum - base, null).p)] }; });
    return pool.length ? search(pool, [0], n, need, h ? wide : 2000, set).slice(0, h ? 20 : 60).filter(t => t.length === n && (!h || t.some(j => pool[j].x.team.includes(h)))).map(t => arrange(t.map(j => pool[j]), [side], need).teams.map(({ x, art }) => ({ x, art }))) : [];
  };
  const all = new Map(), keep = list => list.forEach(ts => { const k = ts.map(t => t.x.key + t.art.n).sort().join('/'); if (!all.has(k)) all.set(k, ts); });
  keep(find(null, 0));
  const met = new Set(LINES.flatMap(x => x.team)), mine = Object.keys(roster).filter(h => usable(roster[h])), out = mine.filter(h => !met.has(h)), ups = [], top = [], flat = [];
  for (const h of mine.filter(h => met.has(h))) { const to = stepUp(roster[h], by); if (!to) top.push(h); else if (ready.some(c => c.x.team.includes(h))) ups.push({ h, from: roster[h], to, gain: points(to) - points(roster[h]) }); else flat.push(h); }
  if (!all.size) return { now: null, n, groups: [], flat, top, out };
  for (const [i, u] of ups.entries()) { yield i / ups.length; keep(find(u.h, u.gain)); }
  yield 1;
  /* どの案の、どの編成が、誰を上げると伸びるか */
  const teams = [...all.values()], of = Object.fromEntries(ups.map(u => [u.h, u])), lines = [...new Set(teams.flat().map(t => t.x))], row = new Map(lines.map((x, i) => [x, i])), errs = lines.map(err);
  const sums = new Map(ready.map(c => [c.x, c.sum])), own = (t, more) => logit(chance(t.x, t.art.d, sums.get(t.x) + more - base, null).p);
  const plans = teams.map(ts => ts.map(t => ({ x: t.x, i: row.get(t.x), v: own(t, 0), ups: t.x.team.filter(h => of[h]).map(h => ({ h, v: own(t, of[h].gain) })) })));
  for (const u of ups) { u.d = []; u.use = new Map(); }
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, bell = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283185307 * rnd());
  let now = 0;
  for (let k = 0; k < SHAKES; k++) {
    const z = errs.map(e => bell() * e), best = {}; let most = 0;
    for (const p of plans) {
      const ps = p.map(t => sigm(t.v + z[t.i])), v = atLeast(ps, need); if (v > most) most = v;
      p.forEach((t, i) => { if (!t.ups.length) return; const r = ps.filter((_, j) => j !== i), lose = atLeast(r, need), gap = atLeast(r, need - 1) - lose; for (const u of t.ups) { const w = lose + gap * sigm(u.v + z[t.i]); if (!best[u.h] || w > best[u.h].w) best[u.h] = { w, x: t.x }; } });
    }
    now += most;
    for (const u of ups) { const b = best[u.h], d = b ? Math.max(0, b.w - most) : 0; u.d.push(d); if (d > 0) u.use.set(b.x, (u.use.get(b.x) || 0) + d); }
  }
  const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
  for (const u of ups) { u.up = mean(u.d); u.x = [...u.use].sort((a, b) => b[1] - a[1])[0]?.[0]; }
  ups.sort((a, b) => b.up - a.up);
  /* 先頭との差が、誤差の中か1ポイント未満なら同じ組にする */
  const groups = [];
  for (const u of ups) {
    if (u.up < .005) { flat.push(u.h); continue; }
    const g = groups[groups.length - 1], f = g?.list[0], gap = f && f.up - u.up, sd = f && Math.sqrt(mean(f.d.map((d, i) => (d - u.d[i] - gap) ** 2)));
    if (g && gap < Math.max(.01, sd)) { g.list.push(u); g.lo = u.up; } else groups.push({ hi: u.up, lo: u.up, list: [u] });
  }
  return { now: now / SHAKES, n, groups, flat, top, out };
}

/* ---------- 画面 ---------- */
const RAISEMODES = ['arena', 'hall', 'peak'];
const raiseSheet = () => { open(L('次に育てる英雄', 'Who to raise next'), drawRaise, { mode: RAISEMODES.includes(db.auto.mode) ? db.auto.mode : 'hall', by: 'k', help: 'raise' }, 'full'); raiseRun(); };
/* 1体ごとに画面へ返しながら計算する。閉じたり選び直したりしたら、そこでやめる */
function raiseRun() {
  const v = view, run = v.run = {}; v.res = null; v.at = 0; v.fail = false; drawSheet();
  const g = raises({ roster: db.roster, n: MODES[v.mode][1], by: v.by, plain: v.mode === 'arena' });
  const go = () => {
    if (view !== v || v.run !== run) return;
    try {
      const t = performance.now(); let r; do r = g.next(); while (!r.done && performance.now() - t < 40);
      if (!r.done) { v.at = r.value; const b = $('#raisebar'); if (b) b.style.width = Math.round(v.at * 100) + '%'; return void setTimeout(go, 0); }
      v.res = r.value;
    } catch { v.fail = true; }
    drawKeep();
  };
  setTimeout(go, 60);
}
const stepName = (r, by) => by === 'k' ? RANKNAME[r.k] : r.e > 25 ? L(`精錬${r.e - 25}`, `R${r.e - 25}`) : '+' + r.e;
/* 記録がなく、このアプリで決めた値で出した伸び */
const raiseGuess = u => u.from.k < 0 || u.to.e !== u.from.e && u.from.e < 25;
function raiseBody(v) {
  const r = v.res, n = MODES[v.mode][1];
  if (v.fail) return `<p class="busy">${L('計算が止まりました。もう一度開いてください。', 'Something stopped. Please open this again.')}</p>`;
  if (!r) return `<div class="busy" role="status"><p>${L('1体ずつ試しています', 'Trying heroes one by one')}</p><div class="prog"><i id="raisebar" style="width:${Math.round(v.at * 100)}%"></i></div></div>`;
  if (r.now === null) return `<p class="notice">${L(`登録した英雄では、まだ${n}編成がそろいません。英雄を足すか、編成の数が少ない遊び方を選んでください。`, `Your heroes do not fill ${n} ${n > 1 ? 'teams' : 'team'} yet. Add more heroes or choose a mode with fewer teams.`)}</p><button type="button" class="btn main" data-a="goto" data-v="roster">${svg('person', 20)}${L('育成登録へ', 'Add heroes')}</button>`;
  const most = r.groups[0]?.hi, num = p => Math.max(1, Math.round(p * 100));
  const row = u => `<div class="up"><div class="mi">${card(u.h, u.from)}</div><div class="grow"><b class="name">${esc(heroName(u.h))}</b><p class="onestep num"><span>${stepName(u.from, v.by)}</span>→<b>${stepName(u.to, v.by)}</b>${raiseGuess(u) ? `<span class="tag temp">${L('仮の値', 'Guess')}</span>` : ''}</p></div>
    <div class="mates" role="group" aria-label="${L('使う編成', 'Team')}">${u.x.team.filter(h => h !== u.h).map(h => medal(h)).join('')}</div></div>`;
  return `${r.groups.map((g, i) => { const a = num(g.lo), b = num(g.hi); return `<section class="ups${i ? '' : ' lead'}"><div class="upshead"><b>${i ? L('その次', 'Next') : L('いちばん伸びる', 'Biggest gain')}</b><span class="num">+${a === b ? b : `${a}${L('〜', ' to ')}${b}`}<small>${L('ポイント', ' pts')}</small></span></div><div class="gain"><i style="width:${Math.round(g.hi / most * 100)}%"></i></div>${g.list.map(row).join('')}${g.list.length > 1 ? `<p class="small muted">${L('この中の差は、記録の誤差の中です。', 'Differences inside this group are within the error of the records.')}</p>` : ''}</section>`; }).join('')}
    ${r.groups.length ? '' : `<p class="notice">${v.by === 'k' ? L('ランクを1段上げて、はっきり伸びる英雄はいません。', 'No single rank up makes a clear difference.') : L('武器を1段上げても、どの英雄もほとんど変わりません。武器の1段はランクの1段よりずっと小さいので、先にランクを見てください。', 'No single weapon step makes a clear difference. A weapon step counts far less than a rank, so check ranks first.')}</p>`}
    ${r.flat.length ? `<details class="box"><summary>${L('1段ではほとんど変わらない', 'Little change from one step')}<span class="muted num">${r.flat.length}</span></summary><p class="small">${r.flat.map(h => esc(heroName(h))).join(L('、', ', '))}</p></details>` : ''}
    ${r.out.length ? `<details class="box"><summary>${L('記録がなく、比べられない', 'No records to compare')}<span class="muted num">${r.out.length}</span></summary><p class="small">${r.out.map(h => esc(heroName(h))).join(L('、', ', '))}</p></details>` : ''}
    <p class="small muted">${L('頂上リーグの集計から計算した目安です。相手の編成は決めず、育成は今の自分と同じくらいと見ています。必要な重ねの枚数は入っていません。', 'A guide based on Supreme League records, against an open enemy at about your current level. The copies you need are not counted.')}</p>`;
}
const drawRaise = v => `<div class="seg slim">${RAISEMODES.map(k => `<button type="button" data-a="raisemode" data-v="${k}" aria-pressed="${v.mode === k}">${MODES[k][0]}</button>`).join('')}</div>
  <div class="seg slim">${[['k', 'star', L('ランクを1段', 'One rank')], ['e', 'sword', L('武器を1段', 'One weapon')]].map(([k, i, t]) => `<button type="button" data-a="raiseby" data-v="${k}" aria-pressed="${v.by === k}">${svg(i, 17)} ${t}</button>`).join('')}</div>
  <div class="stack">${raiseBody(v)}</div>`;
const raiseBtn = () => owned() ? `<button type="button" class="src" data-a="raise">${svg('chart', 20)}<span><b>${L('次に育てる英雄', 'Who to raise next')}</b>${L('1段上げたときの伸びが大きい順', 'Ordered by the gain from one step')}</span></button>` : '';
Object.assign(HELP, { raise: [L('次に育てる英雄', 'Who to raise next'), () => [
  [glyph('chart'), L('伸び', 'Gain'), L('手持ちの英雄を1体だけ1段上げて組み直し、勝率の見込みが何ポイント上がるかを比べます。殿堂アリーナは2勝以上、頂上リーグは3勝以上する見込みです。', 'Raises one hero by one step, rebuilds your teams and compares the estimated win rate. Supreme Arena uses the chance of 2+ wins and Supreme League 3+ wins.')],
  [glyph('two'), L('同じ枠の英雄', 'Heroes in one box'), L('元の記録には誤差があります。勝率を誤差の分だけずらして200回比べ、どちらが上か決められない英雄は同じ枠に入れます。', 'The records have error. We shift the win rates within that error 200 times, and heroes we cannot rank apart share a box.')],
  [glyph('person'), L('右の4人', 'The four on the right'), L('その英雄を上げたとき、一緒に使うことが多い仲間です。', 'The teammates used most often once that hero is raised.')],
  ['<span class="tag temp">' + L('仮の値', 'Guess') + '</span>', L('S+より下のランク、武器+25より下', 'Below S+ or weapon +25'), L('記録がないので、このアプリで決めた値で計算しています。', 'There is no record here, so this app sets the value.')],
  ['', '', L('重ねの枚数や集めやすさは入っていません。編成作成で外した英雄も、ここでは数えます。', 'Copies needed and how easy they are to get are not counted. Heroes you removed in Build still count here.')]]] });
Object.assign(autoAct, { raise: raiseSheet, raisemode: k => { view.mode = k; raiseRun(); }, raiseby: k => { view.by = k; raiseRun(); } });
