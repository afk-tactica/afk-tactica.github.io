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
/* 重ね方が違うので、4つに分けて別々に順番を付ける */
const KINDS = [
  { id: 'rare', facs: ['セレスチアル', 'カタストロフ'], name: L('セレスチアルとカタストロフ', 'Celestial and Hypogean') },
  { id: 'collab', facs: ['ボイドビジター'], name: L('コラボのボイド英雄', 'Dimensional, collab'), how: L('コラボが終わると、異界ソウルストーンで上げます。', 'After the collab ends, raise them with special soulstones.') },
  { id: 'origin', facs: ['ボイドビジター'], name: L('オリジナルのボイド英雄', 'Dimensional, original'), how: L('重ねは、エピック募集でだけ集まります。', 'Copies come only from Epic Recruitment.') },
  { id: 'four', facs: ['ブライト', 'ヴェルディア', 'ババリア', 'グレイブボーン'], name: L('通常の4勢力', 'The four main factions') }];
/* ほかの作品から来たボイド英雄。新しいボイド英雄を足すときは、コラボならここに書く（FAIRY TAIL、葬送のフリーレン、ダンジョン飯、デジモン） */
const COLLAB = ['Natsu', 'Lucy', 'Frieren', 'Himmel', 'Laios', 'Marcille', 'Taichi & Agumon', 'Yamato & Gabumon'];
const raiseKind = h => { const f = heroFac(h); return f === 'ボイドビジター' ? COLLAB.includes(h) ? 'collab' : 'origin' : KINDS.find(k => k.facs.includes(f))?.id; };
/* 通常の4勢力は、A級とS級で重ねの枚数が違う。ゲームの画面か gacha.gg の英雄の一覧（2027年1月）で確かめた英雄だけを書く。ここにない英雄は、枚数を出さない */
const LEVELA = ['Kazim', 'Evie', 'Estrilda', 'Callan', 'Niru', 'Gerda', 'Satrana', 'Shadewing', 'Thador', 'Hugin', 'Tilaya', 'Kordan', 'Bonnie'];
const LEVELSS = ['Thane', 'Ravion', 'Lily May', 'Pang', 'Perseus', 'Cyran', 'Baden', 'Tephesia', 'Solise', 'Hepler', 'Gwyneth', 'Senea', 'Igor', 'Orion', 'Eryndor', 'Daimon', 'Zandrok', 'Rowan', 'Zorya', 'Ludovic', 'Eironn', 'Grizzle'];
/* 1段に必要な重ねの枚数。キーは上げた後のランク。Prydwen と Destructoid の表が同じ値。d は重ねでなく勢力のドングリ。
   ボイド英雄の必要数は確かめられていないので書かない */
const COPIES = { A: { '-2': 12, '-1': 'd200', 0: 20, 1: 45, 2: 45, 3: 68, 4: 68 }, S: { '-2': 2, '-1': 'd200', 0: 2, 1: 6, 2: 6, 3: 9, 4: 9 }, rare: { '-2': 2, '-1': 2, 0: 4, 1: 4, 2: 4, 3: 6, 4: 6 } };
/* 武器の1段に必要な結晶。キーは上げた後の値（Prydwen の表） */
const CRYSTALS = { 5: ['静海', 'Tidal', 150], 10: ['流金', 'Tempered', 75], 15: ['流金', 'Tempered', 200], 20: ['落陽', 'Twilight', 125], 25: ['落陽', 'Twilight', 500], 26: ['夢幻', 'Dream', 60], 27: ['夢幻', 'Dream', 60], 28: ['夢幻', 'Dream', 90], 29: ['夢幻', 'Dream', 90] };
function needFor(h, to, by) {
  if (by === 'e') { const c = CRYSTALS[to.e]; return c ? L(`${c[0]}の結晶${c[2]}個`, `${c[2]} crystals`) : ''; }
  const n = COPIES[raiseKind(h) === 'rare' ? 'rare' : LEVELA.includes(h) ? 'A' : LEVELSS.includes(h) ? 'S' : '']?.[to.k];
  return !n ? '' : n === 'd200' ? L('勢力のドングリ200個', '200 faction acorns') : L(`重ね${n}枚`, `${n} copies`);
}
const SHAKES = 200;   // 記録の誤差の分だけ勝率をずらして、比べ直す回数
/* 途中で画面に戻れるように、英雄1体ごとに進み具合（0〜1）を yield する。
   1. 今の育成と、1体ずつ上げた育成のそれぞれで、良い案を集める
   2. 集めた案すべての見込みを、5人ごとの勝率を記録の誤差の分だけずらしながら、何度も比べる
   伸びは、その平均。記録では決められない差を「伸びの差」として出さないため。
   返すのは { now, n, kinds: [{ id, groups: [{ lo, hi, list: [{ h, from, to, up, x }] }] }], most, flat: [h], max: [h], out: [h] } */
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
  if (!all.size) return { now: null, n, kinds: [], most: 0, flat, top, out };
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
  for (const u of ups) if (u.up < .005) flat.push(u.h);
  /* 先頭との差が、誤差の中か1ポイント未満なら同じ組にする。比べるのは同じ種類の中だけ */
  const kinds = KINDS.map(({ id }) => {
    const groups = [];
    for (const u of ups.filter(u => u.up >= .005 && raiseKind(u.h) === id)) {
      const g = groups[groups.length - 1], f = g?.list[0], gap = f && f.up - u.up, sd = f && Math.sqrt(mean(f.d.map((d, i) => (d - u.d[i] - gap) ** 2)));
      if (g && gap < Math.max(.01, sd)) { g.list.push(u); g.lo = u.up; } else groups.push({ hi: u.up, lo: u.up, list: [u] });
    }
    return { id, groups, near: groups.length ? [] : ups.filter(u => u.up >= .001 && raiseKind(u.h) === id).slice(0, 3) };
  });
  return { now: now / SHAKES, n, kinds, most: ups[0]?.up || 0, flat, top, out };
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
  const most = r.most, any = r.kinds.some(k => k.groups.length), num = p => Math.max(1, Math.round(p * 100));
  const row = u => `<div class="up"><div class="mi">${card(u.h, u.from)}</div><div class="grow"><b class="name">${esc(heroName(u.h))}</b><p class="onestep num"><span>${stepName(u.from, v.by)}</span>→<b>${stepName(u.to, v.by)}</b>${raiseGuess(u) ? `<span class="tag temp">${L('仮の値', 'Guess')}</span>` : ''}</p>${needFor(u.h, u.to, v.by) ? `<p class="need num">${needFor(u.h, u.to, v.by)}</p>` : ''}</div>
    <div class="mates" role="group" aria-label="${L('使う編成', 'Team')}">${u.x.team.filter(h => h !== u.h).map(h => medal(h)).join('')}</div></div>`;
  const box = (g, i) => { const a = num(g.lo), b = num(g.hi); return `<section class="ups${i ? '' : ' lead'}"><div class="upshead"><b>${i ? L('その次', 'Next') : L('いちばん伸びる', 'Biggest gain')}</b><span class="num">+${a === b ? b : `${a}${L('〜', ' to ')}${b}`}<small>${L('ポイント', ' pts')}</small></span></div><div class="gain"><i style="width:${Math.round(g.hi / most * 100)}%"></i></div>${g.list.map(row).join('')}${g.list.length > 1 ? `<p class="small muted">${L('この中の差は、記録の誤差の中です。', 'Differences inside this group are within the error of the records.')}</p>` : ''}</section>`; };
  /* 上げ終わった英雄がいるから伸びない、と分かるように数を添える */
  const done = id => { const c = r.top.filter(h => raiseKind(h) === id).length; return c ? `<p class="muted">${v.by === 'k' ? L(`計算に出る英雄のうち${c}体は、P4まで上げ終わっています。`, `${c} of the heroes we compare are already P4.`) : L(`計算に出る英雄のうち${c}体は、精錬4まで終わっています。`, `${c} of the heroes we compare are already at refine 4.`)}</p>` : ''; };
  const part = ({ id, groups, near }) => { const k = KINDS.find(x => x.id === id); return `<h3 class="kindhead">${k.facs.map(f => facMark(f, 18)).join('')}<span>${k.name}</span></h3>${k.how && v.by === 'k' ? `<p class="small muted how">${k.how}</p>` : ''}${groups.length ? groups.map(box).join('') : `<div class="notice small"><p>${L('1段ではっきり伸びる英雄はいません。', 'No clear gain from one step.')}${near.length ? L(`近いのは${near.map(u => `${esc(heroName(u.h))}の${stepName(u.to, v.by)}`).join('、')}で、伸びは1ポイント未満です。`, ` Closest: ${near.map(u => `${esc(heroName(u.h))} to ${stepName(u.to, v.by)}`).join(', ')}, under 1 point.`) : ''}</p>${done(id)}</div>`}${k.how && groups.length && v.by === 'k' ? `<p class="small muted">${L('必要な数は確かめられていないので、ゲームの画面で見てください。', 'We could not confirm the amounts, so check in the game.')}</p>` : ''}`; };
  return `${any || r.kinds.some(k => k.near.length) ? r.kinds.map(part).join('') : ''}
    ${any || r.kinds.some(k => k.near.length) ? '' : `<p class="notice">${v.by === 'k' ? L('ランクを1段上げて、はっきり伸びる英雄はいません。', 'No single rank up makes a clear difference.') : L('武器を1段上げても、どの英雄もほとんど変わりません。武器の1段はランクの1段よりずっと小さいので、先にランクを見てください。', 'No single weapon step makes a clear difference. A weapon step counts far less than a rank, so check ranks first.')}</p>`}
    ${r.flat.length ? `<details class="box"><summary>${L('1段ではほとんど変わらない', 'Little change from one step')}<span class="muted num">${r.flat.length}</span></summary><p class="small">${r.flat.map(h => esc(heroName(h))).join(L('、', ', '))}</p></details>` : ''}
    ${r.out.length ? `<details class="box"><summary>${L('記録がなく、比べられない', 'No records to compare')}<span class="muted num">${r.out.length}</span></summary><p class="small">${r.out.map(h => esc(heroName(h))).join(L('、', ', '))}</p></details>` : ''}
    <p class="small muted">${L('頂上リーグの集計から計算した目安です。相手の編成は決めず、育成は今の自分と同じくらいと見ています。手に入りやすさは入っていません。', 'A guide based on Supreme League records, against an open enemy at about your current level. How easy copies are to get is not counted.')}</p>`;
}
const drawRaise = v => `<div class="seg slim">${RAISEMODES.map(k => `<button type="button" data-a="raisemode" data-v="${k}" aria-pressed="${v.mode === k}">${MODES[k][0]}</button>`).join('')}</div>
  <div class="seg slim">${[['k', 'star', L('ランクを1段', 'One rank')], ['e', 'sword', L('武器を1段', 'One weapon')]].map(([k, i, t]) => `<button type="button" data-a="raiseby" data-v="${k}" aria-pressed="${v.by === k}">${svg(i, 17)} ${t}</button>`).join('')}</div>
  <div class="stack">${raiseBody(v)}</div>`;
const raiseBtn = () => owned() ? `<button type="button" class="src" data-a="raise">${svg('chart', 20)}<span><b>${L('次に育てる英雄', 'Who to raise next')}</b>${L('1段上げたときの伸びが大きい順', 'Ordered by the gain from one step')}</span></button>` : '';
Object.assign(HELP, { raise: [L('次に育てる英雄', 'Who to raise next'), () => [
  [glyph('chart'), L('伸び', 'Gain'), L('手持ちの英雄を1体だけ1段上げて組み直し、勝率の見込みが何ポイント上がるかを比べます。殿堂アリーナは2勝以上、頂上リーグは3勝以上する見込みです。', 'Raises one hero by one step, rebuilds your teams and compares the estimated win rate. Supreme Arena uses the chance of 2+ wins and Supreme League 3+ wins.')],
  [glyph('two'), L('同じ枠の英雄', 'Heroes in one box'), L('元の記録には誤差があります。勝率を誤差の分だけずらして200回比べ、どちらが上か決められない英雄は同じ枠に入れます。', 'The records have error. We shift the win rates within that error 200 times, and heroes we cannot rank apart share a box.')],
  [glyph('group'), L('4つに分ける理由', 'Why four parts'), L('セレスチアルとカタストロフ、コラボのボイド英雄、オリジナルのボイド英雄、通常の4勢力は、重ね方や必要な枚数が違います。順番は、それぞれの中で付けています。', 'Celestial and Hypogean, collab Dimensional, original Dimensional and the four main factions are raised in different ways, so each part has its own order.')],
  [glyph('mark'), L('重ねと結晶の数', 'Copies and crystals'), L('1段に必要な数です。PrydwenとDestructoidの表から取り、確かめられない英雄には出していません。', 'What one step takes, from the Prydwen and Destructoid tables. Left blank where we could not confirm it.')],
  [glyph('person'), L('右の4人', 'The four on the right'), L('その英雄を上げたとき、一緒に使うことが多い仲間です。', 'The teammates used most often once that hero is raised.')],
  ['<span class="tag temp">' + L('仮の値', 'Guess') + '</span>', L('S+より下のランク、武器+25より下', 'Below S+ or weapon +25'), L('記録がないので、このアプリで決めた値で計算しています。', 'There is no record here, so this app sets the value.')],
  ['', '', L('順番に、重ねの枚数や手に入りやすさは入っていません。編成作成で外した英雄も、ここでは数えます。', 'The order does not count copies needed or how easy they are to get. Heroes you removed in Build still count here.')]]] });
Object.assign(autoAct, { raise: raiseSheet, raisemode: k => { view.mode = k; raiseRun(); }, raiseby: k => { view.by = k; raiseRun(); } });
