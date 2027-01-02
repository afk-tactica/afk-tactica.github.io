/* 手持ちから編成を組む計算。どれも元の勝敗からの見込みで、ゲームの結果を約束するものではない。 */
'use strict';

/* ---------- 元の勝敗を使える形に ---------- */
const logit = p => Math.log(p / (1 - p)), sigm = x => 1 / (1 + Math.exp(-x));
const RARE = .4, lower = (g, d) => sigm(logit(g.raw) - d);   // RARE は記録の少ない5人を低く見る幅
const pairWL = s => s.split('-').map(Number);
const listOf = s => s ? s.split(',').map(x => x.trim()) : [];
const GROUPS = Object.entries(META).map(([id, m]) => {
  const [w, l] = pairWL(m.wl), raw = (w + 2) / (w + l + 4), core = listOf(m.core);
  const flex = Object.fromEntries(listOf(m.flex).map(x => { const [, n, u] = x.match(/^(.*) (\d+)$/); return [n, +u / 100]; }));
  const arts = listOf(m.art).map(x => { const [, n, r] = x.match(/^(\w+) (.+)$/); return r.endsWith('%') ? { n, w: 0, l: 0 } : { n, w: pairWL(r)[0], l: pairWL(r)[1] }; });
  const g = { id, core, flex, arts, w, l, raw, r: logit(m.pct ? m.pct / 100 : (w + 5) / (w + l + 10)) };
  g.lines = m.lines.flatMap(([base, rest]) => listOf(rest).map(x => { const [, who, r] = x.match(/^(.*) (\d+-\d+)$/), [a, b] = pairWL(r); return line(g, [...listOf(base), ...who.split(' + ')], a, b); }));
  if (!g.lines.length || g.lines.reduce((n, x) => n + x.w + x.l, 0) < (w + l) * .3) g.lines.push(...guess(g));
  return g;
});
const GROUP = Object.fromEntries(GROUPS.map(g => [g.id, g]));

/* 5人の勝敗を、数が少ないほど「型の平均より少し下」に寄せて使う。めったに使われない組み合わせは、
   強いから選ばれたわけではないことが多いので、平均そのものには寄せない */
function line(g, team, w, l) { const p = (w + 20 * lower(g, RARE)) / (w + l + 20); return { g: g.id, team, w, l, d: logit(p) - logit(g.raw), key: [...team].sort().join('|') }; }
/* 5人の内訳が分からない型は、よく使われた英雄で5人にする。記録のない組み合わせなので少し低く見る */
function guess(g) {
  const need = 5 - g.core.length, fs = Object.keys(g.flex), out = [];
  const go = (i, pick) => { if (pick.length === need) { const top = fs.slice(0, need).reduce((n, f) => n + g.flex[f], 0), use = pick.reduce((n, f) => n + g.flex[f], 0); out.push({ ...line(g, [...g.core, ...pick], 0, 0), d: (g.lines?.length ? -RARE : -.15) - .5 * (top - use) / Math.max(1, need), made: true }); return; } for (let j = i; j < fs.length; j++) go(j + 1, [...pick, fs[j]]); };
  if (need >= 0) go(0, []);
  const known = new Set(g.lines?.map(x => x.key));
  return out.filter(x => !known.has(x.key));
}
const LINES = (() => { const seen = new Map(); for (const g of GROUPS) for (const x of g.lines) { const y = seen.get(x.key); if (!y || x.w + x.l > y.w + y.l) seen.set(x.key, x); } return [...seen.values()]; })();

/* 計算に出てくる英雄。強い型でよく使われる順 */
const KEYHEROES = (() => {
  const n = {};
  for (const x of LINES) { const g = GROUP[x.g], s = sigm(g.r + x.d); if (s < .55) continue; const v = (s - .45) * Math.sqrt(x.w + x.l + 4); for (const h of x.team) n[h] = (n[h] || 0) + v; }
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
})();

/* 相手として出てきやすい順。負けの多い型も含めた使用回数 */
const OFTEN = (() => {
  const n = {}; for (const g of GROUPS) { for (const h of g.core) n[h] = (n[h] || 0) + g.w + g.l; for (const h in g.flex) n[h] = (n[h] || 0) + g.flex[h] * (g.w + g.l); }
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
})();

/* ---------- 育成 ---------- */
/* k は -9 未所持、-4 L+以下、-3 M、-2 M+、-1 S、0 S+、1〜4 P1〜P4。e は専用装備 0〜25、26〜29 は精錬1〜4。
   P1つ4.5点と精錬1つ0.5点は、元のレポートの説明から。S+より下の点は記録がないので、このアプリで置いた仮の値。
   M+で専用装備、S+でスキル強化が開くので、そこの差を大きめにしている */
const BELOW = { '-4': -30, '-3': -18, '-2': -9, '-1': -5 };
/* 武器の+も、+25より下は記録がないので仮の値。+5、+10、+15 で効果が増えるので、そこの差を大きめにしている。null は未入力 */
const WEAPON = { 0: -6, 5: -4, 10: -2, 15: -1, 20: -.5, 25: 0 };
const points = r => (r.k < 0 ? BELOW[r.k] ?? -30 : 4.5 * r.k) + (r.e > 25 ? .5 * (r.e - 25) : r.k >= -2 && r.e !== null ? WEAPON[r.e] ?? 0 : 0);
const PER_POINT = .062;   // 1点の差で動く勝率（ロジット）。元のレポートの説明から換算
const NONE = -9, usable = r => !!r && r.k > NONE;
const upAdj = diff => 2.5 * Math.tanh(diff * PER_POINT / 2.5);
/* 自分の主力の平均。n 編成なら上から 5n 体。相手も同じくらい育てた英雄をそろえてくる、と見る */
function baseline(roster, n) {
  const v = KEYHEROES.filter(h => usable(roster[h])).map(h => points(roster[h])).sort((a, b) => b - a);
  v.length = Math.min(v.length, 5 * Math.max(1, Math.min(n, Math.floor(v.length / 5))));   // 英雄が足りないときは、そろう編成の数だけで見る
  return v.length ? 5 * v.reduce((a, b) => a + b, 0) / v.length : 0;
}

/* ---------- 相手の型を見分ける ---------- */
function classify(team) {
  if (!team.length) return null;
  const has = new Set(team), key = [...team].sort().join('|');
  let best = null;
  for (const g of GROUPS) {
    const c = g.core.filter(h => has.has(h)).length, miss = g.core.length - c;
    let hit = null;
    for (const x of g.lines) { const n = x.team.filter(h => has.has(h)).length; if (!x.made && (!hit || n > hit.n || (n === hit.n && x.w + x.l > hit.x.w + hit.x.l))) hit = { n, x }; }
    const full = miss === 0 && c >= 2, almost = g.core.length >= 4 && miss === 1, near = hit && hit.n >= 4;
    if (!full && !almost && !near) continue;
    const s = c * 2 - miss * 1.5 + team.reduce((n, h) => n + (g.flex[h] || 0), 0) + (hit ? hit.n * .8 : 0) + Math.log10(g.w + g.l + 1) * .2;
    if (!best || s > best.s) best = { s, g: g.id, x: hit && hit.x.key === key ? hit.x : null };
  }
  return best;
}
/* 自分の並び a が相手 foe（classify の結果か null）に勝つ見込み */
const K_VS = 10;
function chance(x, artD, diff, foe) {
  const g = GROUP[x.g], own = x.d + artD + upAdj(diff);
  if (!foe) return { p: sigm(g.r + own) };
  const o = GROUP[foe.g], e = sigm(g.r - o.r), v = VERSUS[x.g]?.[foe.g] || [0, 0];
  const p = Math.min(.97, Math.max(.03, (v[0] + K_VS * e) / (v[0] + v[1] + K_VS)));
  return { p: sigm(logit(p) + own - (foe.x ? foe.x.d : 0)), v: v[0] + v[1] ? v : null };
}

/* ---------- 組む ---------- */
const artOptions = g => {
  const o = GROUP[g].arts.map(a => ({ n: a.n, w: a.w, l: a.l, d: a.w + a.l ? logit((a.w + 25 * lower(GROUP[g], .25)) / (a.w + a.l + 25)) - logit(GROUP[g].raw) : 0 }));
  return o.sort((a, b) => b.d - a.d);
};
const OTHER_ART = -.3;   // 型の記録にない残響を使うとき
/* n 編成のうち need 勝以上する見込み */
function atLeast(ps, need) { let d = [1]; for (const p of ps) { const e = Array(d.length + 1).fill(0); d.forEach((v, i) => { e[i] += v * (1 - p); e[i + 1] += v * p; }); d = e; } return d.slice(Math.max(0, need)).reduce((a, b) => a + b, 0); }

/* ---------- 幻霊と、記録の誤差 ---------- */
/* 元の記録には、幻霊が出ない5人の勝敗もそのまま入っている。幻霊の強さを勝率に足す根拠になる記録はないので、勝率は変えない。
   そのかわり、見込みの差が記録の誤差の中で、どちらが上か記録では決められないときは、幻霊が出る案を先に出す。
   err はその5人の勝率の誤差（ロジット）。戦った数が少ないほど大きい */
const bare = t => !spiritsFor(t.x.team).length, bares = p => p.teams.filter(bare).length;
const err = x => { const q = sigm(logit(GROUP[x.g].raw) + x.d); return 1 / Math.sqrt((x.w + x.l + 20) * q * (1 - q)); };
/* 2つの案の見込みの差の誤差。同じ5人を同じ試合に使っている分は、どちらにも同じだけ効くので数えない */
function gapErr(a, b, need) {
  const part = (p, o) => {
    const ps = p.teams[0].b ? [p.teams.map(t => t.p), p.teams.map(t => t.b.p)] : [p.teams.map(t => t.p)], win = ps.map(q => atLeast(q, need));
    return p.teams.reduce((n, t, i) => {
      if (o.teams[i]?.x === t.x) return n;
      const d = ps.reduce((m, q, k) => { const r = q.filter((_, j) => j !== i); return m + (atLeast(r, need - 1) - atLeast(r, need)) * q[i] * (1 - q[i]) * win.reduce((x, w, j) => j === k ? x : x * w, 1); }, 0);
      return n + (d * err(t.x)) ** 2;
    }, 0);
  };
  return Math.sqrt(part(a, b) + part(b, a));
}
/* list は良い順。先頭との差が誤差の中にある案のうち、幻霊の出ない編成が一番少ないものを先頭に出す */
function spiritFirst(list, need) {
  const top = list[0]; if (!top || !bares(top)) return list;
  const win = list.filter(p => p.teams.length === top.teams.length && top.all - p.all <= gapErr(top, p, need)).sort((x, y) => bares(x) - bares(y) || y.all - x.all || y.v - x.v)[0];
  return win === top ? list : [win, ...list.filter(p => p !== win)];
}

/* 似た案ばかりにならないよう、1編成以上ちがうものを3つまで選ぶ */
function varied(done, n) {
  const plans = [];
  for (const d of done) { const ks = new Set(d.teams.map(t => t.x.key)); if (plans.every(p => p.teams.filter(t => !ks.has(t.x.key)).length >= Math.min(1, n))) plans.push(d); if (plans.length === 3) break; }
  return plans;
}

/* 相手5人の育成の点。grow は { 英雄: { k, e } }。入れていない英雄は、いつもの見方（1体ぶん avg）で数える */
const grownFoe = (team, grow) => !!grow && team.some(h => usable(grow[h]));
const foeSum = (team, grow, avg) => Array.from({ length: 5 }, (_, i) => usable(grow?.[team[i]]) ? points(grow[team[i]]) : avg).reduce((a, b) => a + b, 0);

/* 相手1人分。型と育成の点 */
const rival = (foes, grow, avg) => ({ kinds: foes.map(f => classify(f)), sums: foes.map((f, i) => foeSum(f, grow[i], avg)) });
/* grow は試合ごとの相手の育成。foes2 と grow2 は続けて戦う2人目の相手で、そのときは同じ編成と並びで両方に勝つ見込みが高い順にする。
   2人との勝ち負けは別々に決まると見て、勝つ見込みを掛ける */
/* plain は通常アリーナ。シーズンの残響を使えないので、いつでも使える残響の記録だけを見せる。シーズンの中の記録なので、勝率には入れない */
const NOART = { n: '', w: 0, l: 0, d: 0 };
const plainArts = g => { const o = artOptions(g).filter(a => BASEART.includes(a.n)).map(a => ({ ...a, d: 0 })); return o.length ? o : [NOART]; };
function build({ roster, foes, grow = [], foes2 = null, grow2 = [], level = 0, only, plain = false }) {
  const n = foes.length, need = Math.floor(n / 2) + 1, base = baseline(roster, n) + level;
  const sides = [rival(foes, grow, base / 5), ...(foes2 ? [rival(foes2, grow2, base / 5)] : [])], two = sides.length > 1;
  const { kinds } = sides[0], set = foes.map((f, i) => !!kinds[i] || grownFoe(f, grow[i]) || two && (!!sides[1].kinds[i] || grownFoe(foes2[i], grow2[i])));
  const idx = {}; let bits = 0;
  const low = (base - level) / 5 - 25;   // 主力よりずっと育成の浅い英雄は、持っていても候補に入れない
  const pool = LINES.filter(x => x.team.every(h => usable(roster[h]) && points(roster[h]) >= low) && (!only || only(x))).map(x => {
    let a = 0, b = 0;
    for (const h of x.team) { const i = idx[h] ??= bits++; if (i < 30) a |= 1 << i; else b |= 1 << (i - 30); }
    const sum = x.team.reduce((s, h) => s + points(roster[h]), 0), arts = plain ? plainArts(x.g) : artOptions(x.g), top = arts[0]?.d || 0;
    return { x, a, b, sum, arts, ps: sides.map(s => s.kinds.map((k, i) => chance(x, top, sum - s.sums[i], k).p)) };
  });
  if (!pool.length) return { plans: [], kinds, kinds2: sides[1]?.kinds, set, pool: 0 };
  const width = n === 1 ? 40 : n === 3 ? 2000 : two ? 500 : 1500, arr = t => arrange(t.map(j => pool[j]), sides, need);
  const all = search(pool, sides.map((_, k) => k), n, need, width, set); let done = all.slice(0, 300);
  /* 4編成以上で相手が決まっていると、候補を順に絞るだけでは一番良い組を取りこぼす。3編成までは同じ結果になるので、そのまま使う */
  const hard = two || n > 3 && set.some(x => x), order = hard ? (x, y) => y.all - x.all || y.v - x.v : (x, y) => y.v - x.v;
  if (two) {
    /* 1人ずつに向けた一番の組も出発点に入れ、最後まで残す。片方に向けた組より悪くならないようにするため */
    const own = sides.flatMap((s, k) => search(pool, [k], n, need, 1500, s.kinds.map((x, i) => !!x || grownFoe([foes, foes2][k][i], [grow, grow2][k][i]))).slice(0, 300).map(t => ({ t, v: arrange(t.map(j => pool[j]), [s], need).v })).sort((x, y) => y.v - x.v).slice(0, 12).map(o => o.t));
    done = [...own, ...polish([...done.slice(0, 24), ...own], done, pool, [0, 1], n, need).slice(0, 300)];
  } else if (hard) done = [...new Map([...done, ...polish(all.filter((_, i) => i < 40 || i % 12 === 0), [], pool, [0], n, need)].map(t => [t.join(), t])).values()];   // 前からの候補は全部残すので、見込みは下がらない
  done = done.map(t => ({ ...arr(t), t })).sort(order);
  /* 順番を入れ替えるだけで見込みが変わることがある。上の案だけ、残響も決めた上で確かめる */
  if (hard) done = done.slice(0, 30).map(d => { for (let up = true; up;) { up = false; for (let i = 0; i < d.t.length; i++) for (let j = i + 1; j < d.t.length; j++) { const t = [...d.t]; [t[i], t[j]] = [t[j], t[i]]; const e = arr(t); if (e.all > d.all + 1e-9 || e.all === d.all && e.v > d.v + 1e-9) { d = { ...e, t }; up = true; } } } return d; }).sort(order);
  /* 先頭に幻霊の出ない編成があるときは、全部の編成に幻霊が出る案も探して比べる */
  if (!plain && done.length && bares(done[0])) done = spiritFirst([...done, ...build({ roster, foes, grow, foes2, grow2, level, only: x => spiritsFor(x.team).length > 0 && (!only || only(x)) }).plans].sort(order), need);
  const plans = varied(done, n);
  return { plans, kinds, kinds2: sides[1]?.kinds, set, need, pool: pool.length, base };
}
/* 試合ごとに候補を選び、英雄が重ならない組を、見込みの高い順に残していく。
   先の試合ほど候補が使えなくなるので、残りの見込みは上限で見積もる。use は見る相手の番号（2人なら [0, 1]） */
function search(pool, use, n, need, width, set) {
  const best = use.map(k => Array.from({ length: n }, (_, i) => Math.max(...pool.map(c => c.ps[k][i]))));
  let beam = [{ a: 0, b: 0, t: [], ps: use.map(() => []) }];
  for (let i = 0; i < n; i++) {
    const free = i > 0 && !set[i] && !set[i - 1], next = [];
    beam.forEach((s, si) => {
      /* 残りの試合も含めて need 勝以上する見込みは、この試合の勝率の1次式になる */
      const w = use.map((k, u) => { const r = [...s.ps[u], ...best[u].slice(i + 1)], lose = atLeast(r, need); return [k, lose, atLeast(r, need - 1) - lose, s.ps[u].reduce((x, y) => x + y, 0)]; });
      for (let j = free ? s.t[i - 1] + 1 : 0; j < pool.length; j++) {   // 相手が決まっていない試合どうしは、並べ替えただけの組を省く
        const c = pool[j];
        if (s.a & c.a || s.b & c.b) continue;
        let v = 1, sum = 0;
        for (const [k, lose, gap, m] of w) { v *= lose + gap * c.ps[k][i]; sum += m + c.ps[k][i]; }
        next.push([v + sum * .02 / use.length, si, j]);
      }
    });
    if (!next.length) break;
    next.sort((x, y) => y[0] - x[0]);
    beam = next.slice(0, width).map(([, si, j]) => ({ a: beam[si].a | pool[j].a, b: beam[si].b | pool[j].b, t: [...beam[si].t, j], ps: use.map((k, u) => [...beam[si].ps[u], pool[j].ps[k][i]]) }));
  }
  return beam.map(s => s.t);
}
/* 相手が決まっているときの仕上げ。1編成ずつの差し替えと、順番の入れ替えで良くなるところまで直す。
   2人が相手のときは、1人ずつに向けた組も出発点に入れるので、片方に向けた組より悪くなりにくい */
function polish(seeds, rest, pool, use, n, need) {
  const part = .02 / use.length, score = t => { let v = 1, sum = 0; for (const k of use) { const p = t.map((j, i) => pool[j].ps[k][i]); v *= atLeast(p, need); for (const x of p) sum += x; } return v + sum * part; };
  const out = new Map(), add = t => out.has(t.join()) || out.set(t.join(), { t, v: t.length < n ? score(t) - 1 : score(t) });
  for (let t of seeds) {
    add(t); if (t.length < n) continue;
    let v = score(t);
    for (let up = true, turn = 0; up && turn < 8; turn++) {
      up = false;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const u = [...t]; [u[i], u[j]] = [u[j], u[i]]; const w = score(u); if (w > v + 1e-9) { t = u; v = w; up = true; } }
      for (let i = 0; i < n; i++) {
        let a = 0, b = 0, sum = 0, at = -1; t.forEach((j, x) => { if (x !== i) { a |= pool[j].a; b |= pool[j].b; for (const k of use) sum += pool[j].ps[k][x]; } });
        const w = use.map(k => { const p = t.filter((_, x) => x !== i).map((j, x) => pool[j].ps[k][x < i ? x : x + 1]), lose = atLeast(p, need); return [k, lose, atLeast(p, need - 1) - lose]; });
        for (let j = 0; j < pool.length; j++) { const c = pool[j]; if (c.a & a || c.b & b) continue; let x = 1, m = sum; for (const [k, lose, gap] of w) { x *= lose + gap * c.ps[k][i]; m += c.ps[k][i]; } x += m * part; if (x > v + 1e-9) { v = x; at = j; } }
        if (at >= 0) { t = t.map((j, x) => x === i ? at : j); up = true; }
      }
      add(t);
    }
  }
  rest.forEach(add);
  return [...out.values()].sort((x, y) => y.v - x.v).map(o => o.t);
}
/* ---------- 防衛 ---------- */
/* 防衛は、相手がこちらの並びを見てから、手持ちの編成の当て方を一番有利に選ぶ、と見て計算する。
   相手の手持ちは、記録でよく使われた5人から、英雄が重ならないように選んだ組。1編成だけの防衛でも、相手は3編成から選べることにする。
   育成は自分の主力と同じくらい（level で上下）。組は毎回同じ順で作るので、同じ手持ちなら結果も同じになる */
const MAIN = LINES.filter(x => !x.made && x.w + x.l >= 25).map(x => ({ x, n: x.w + x.l }));
/* 5編成ぶんは主な5人だけではそろわないので、内訳の分からない型も、残りの使用回数を分けて入れる */
const BROAD = LINES.map(x => ({ x, n: !x.made ? x.w + x.l : Math.max(1, GROUP[x.g].w + GROUP[x.g].l - GROUP[x.g].lines.reduce((m, y) => m + y.w + y.l, 0)) / GROUP[x.g].lines.filter(y => y.made).length }));
const raiders = size => size > 4 ? BROAD : MAIN, raids = {};
function raid(size) {
  if (raids[size]) return raids[size];
  let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, out = [], all = raiders(size);
  for (let k = 0; k < 3000 && out.length < 300; k++) {
    const set = []; let left = all;
    while (set.length < size && left.length) { let r = rnd() * left.reduce((m, o) => m + o.n, 0), got = left[left.length - 1]; for (const o of left) { r -= o.n; if (r <= 0) { got = o; break; } } set.push(all.indexOf(got)); left = left.filter(o => !o.x.team.some(h => got.x.team.includes(h))); }
    if (set.length === size) out.push(set);
  }
  return raids[size] = out;
}
const orders = (n, of) => n ? orders(n - 1, of).flatMap(o => Array.from({ length: of }, (_, i) => i).filter(i => !o.includes(i)).map(i => [...o, i])) : [[]];
/* 防衛で守り切る見込みの高い順。plans の all は守り切る見込み、編成ごとの p は、相手が選んだ当て方での勝率の平均 */
function guard({ roster, n, level = 0, only, plain = false }) {
  const need = Math.floor(n / 2) + 1, base = baseline(roster, n) + level, low = (base - level) / 5 - 25, idx = {}; let bits = 0;
  const size = Math.max(3, n), foes = raiders(size), side = { kinds: Array(n).fill(null), sums: Array(n).fill(base) }, many = foes.reduce((m, o) => m + o.n, 0);
  const versus = (x, d, sum) => foes.map(({ x: o }) => chance(x, d, sum - base, { g: o.g, x: o }).p);
  const pool = LINES.filter(x => x.team.every(h => usable(roster[h]) && points(roster[h]) >= low) && (!only || only(x))).map(x => {
    let a = 0, b = 0; for (const h of x.team) { const i = idx[h] ??= bits++; if (i < 30) a |= 1 << i; else b |= 1 << (i - 30); }
    const sum = x.team.reduce((s, h) => s + points(roster[h]), 0), arts = plain ? plainArts(x.g) : artOptions(x.g), m = versus(x, arts[0]?.d || 0, sum).reduce((s, p, i) => s + p * foes[i].n, 0) / many;
    return { x, a, b, sum, arts, ps: [Array(n).fill(m)] };
  });
  const none = { plans: [], kinds: side.kinds, set: Array(n).fill(false), pool: 0 };
  if (!pool.length) return none;
  const ways = orders(n, size), sets = raid(size);
  const hold = (d, count) => {
    const v = d.teams.map(t => versus(t.x, t.art.d, t.diff + base)), ps = Array(n).fill(0), full = d.teams.length === n, want = Math.min(need, d.teams.length); let all = 0;   // 編成が足りないときは、ある分だけで一番不利な当て方を選ぶ
    for (const set of sets.slice(0, count)) {
      let worst = null;
      for (const o of ways) { const p = v.map((r, i) => r[set[o[i]]]), w = atLeast(p, want); if (!worst || w < worst.w) worst = { w, p }; }
      all += full ? worst.w : 0; worst.p.forEach((p, i) => { ps[i] += p; });
    }
    const k = Math.min(count, sets.length);
    return { ...d, all: all / k, v: all / k + ps.reduce((a, b) => a + b, 0) / k * .02, teams: d.teams.map((t, i) => ({ ...t, p: ps[i] / k })) };
  };
  const order = (x, y) => y.v - x.v, wide = n > 3 ? 60 : 200;
  let done = search(pool, [0], n, need, n === 1 ? 40 : 1500, none.set).slice(0, wide).map(t => hold(arrange(t.map(j => pool[j]), [side], need), 40)).sort(order).slice(0, 24).map(d => hold(d, n > 3 ? 120 : 300)).sort(order);
  if (!plain && done.length && bares(done[0])) done = spiritFirst([...done, ...guard({ roster, n, level, only: x => spiritsFor(x.team).length > 0 && (!only || only(x)) }).plans].sort(order), need);
  return { ...none, plans: varied(done, n), need, pool: pool.length, base, guard: true };
}
/* 同じ残響を2編成で使わないように割り当てる。相手が2人のときは、編成ごとの2人目との見込みを b に、1人ずつに勝つ見込みを wins に入れる */
function arrange(cs, sides, need) {
  let best = null;
  const all = ARTIFACTS;
  const go = (i, used, pick) => {
    if (i === cs.length) {
      const vs = (s, c, k) => chance(c.x, pick[k].d, c.sum - s.sums[k], s.kinds[k]), [one, two] = sides;
      const teams = cs.map((c, k) => ({ x: c.x, diff: c.sum - one.sums[k], art: pick[k], ...vs(one, c, k), ...(two && { b: vs(two, c, k) }) }));
      const ps = [teams.map(t => t.p), ...(two ? [teams.map(t => t.b.p)] : [])], wins = ps.map(p => cs.length < need ? 0 : atLeast(p, need));
      const all = wins.reduce((a, b) => a * b, 1), v = all + ps.flat().reduce((a, b) => a + b, 0) * .02 / ps.length;
      if (!best || v > best.v) best = { teams, v, all, wins };
      return;
    }
    const opts = cs[i].arts.filter(a => !used.includes(a.n));
    if (!opts.length) { const n = all.find(a => !used.includes(a) && !cs.some(c => c.arts[0]?.n === a)) || all.find(a => !used.includes(a)); opts.push({ n, w: 0, l: 0, d: OTHER_ART }); }
    for (const a of opts) go(i + 1, [...used, a.n], [...pick, a]);
  };
  go(0, [], []);
  return best;
}
/* まだ入力していない英雄のうち、入れると案が良くなりそうなもの */
function missing({ roster, foes, grow = [], foes2 = null, grow2 = [], level = 0, plans, plain = false }) {
  const base = baseline(roster, foes.length) + level, avg = base / 5, now = new Set(plans[0]?.teams.flatMap(t => t.x.team) || []), sides = [rival(foes, grow, avg), ...(foes2 ? [rival(foes2, grow2, avg)] : [])], mid = f => sides.reduce((n, s) => n + f(s), 0) / sides.length;
  const floor = plans[0] ? Math.min(...plans[0].teams.map(t => t.b ? (t.p + t.b.p) / 2 : t.p)) : 0, out = {};
  for (const x of LINES) {
    const un = x.team.filter(h => !roster[h]);
    if (!un.length || un.length > 2 || x.team.some(h => roster[h] && !usable(roster[h]))) continue;
    const sum = x.team.reduce((s, h) => s + (roster[h] ? points(roster[h]) : avg), 0), top = plain ? 0 : artOptions(x.g)[0]?.d || 0;
    const p = Math.max(...foes.map((_, i) => mid(s => chance(x, top, sum - s.sums[i], s.kinds[i]).p))) - (un.length - 1) * .05 - x.team.filter(h => now.has(h)).length * .01;
    if (p <= floor) continue;
    for (const h of un) if (!out[h] || p > out[h].p) out[h] = { h, p, with: x.team.filter(y => y !== h), x };
  }
  return Object.values(out).sort((a, b) => b.p - a.p).slice(0, 6);
}

/* ---------- マップに並べる ---------- */
const DEPTH = { 'タンク': .9, 'ファイター': .7, 'レンジャー': .45, 'サポート': .35, 'メイジ': .25, 'アーチャー': .2 };
const CARRY = { 'タンク': 1, 'ファイター': 2, 'レンジャー': 2.6, 'サポート': 1.2, 'メイジ': 3, 'アーチャー': 3 };
const expand = team => team.flatMap(h => h === 'Twins' ? ['Elijah', 'Lailah'] : [h]);
/* 勢力の人数から、出せる幻霊を決める。楔はセレスチアルとカタストロフを合わせて3人、ほかは同じ勢力3人 */
function spiritsFor(team) {
  const n = {}; for (const h of team) { const f = piece(h === 'Twins' ? 'Elijah' : h).faction; n[f] = (n[f] || 0) + 1; }
  if ((n['セレスチアル'] || 0) + (n['カタストロフ'] || 0) >= 3) return ['spirit-matter', 'spirit-power'];
  const s = { 'グレイブボーン': 'spirit-graveborn', 'ブライト': 'spirit-lightbearer', 'ババリア': 'spirit-mauler', 'ヴェルディア': 'spirit-wilder' };
  return Object.keys(s).filter(f => n[f] >= 3).map(f => s[f]);
}
/* plain（通常アリーナ）では幻霊を置かない */
function place(mapId, team, plain = false) {
  const m = mapOf(mapId), tiles = [...m.ally], buff = (m.buff || []).filter(t => tiles.includes(t));
  const units = [...expand(team), ...(plain ? [] : spiritsFor(team))].slice(0, tiles.length);
  const dep = Object.fromEntries(tiles.map(t => { const [x, y] = XY(t); return [t, x * .5 - y * .866]; })), lo = Math.min(...Object.values(dep)), hi = Math.max(...Object.values(dep));
  const near = Object.fromEntries(tiles.map(t => [t, tiles.filter(u => u !== t && dist(t, u) < 95)]));
  const carry = h => CARRY[piece(h).job] || 1;
  const score = at => {   // at[i] = i 番目の駒のマス
    const f = { ally: {} }, pos = {};
    units.forEach((u, i) => { f.ally[at[i]] = u; pos[u] = at[i]; });
    let s = 0; const marked = new Set();
    for (const u of units) {
      const t = pos[u];
      if (isSpirit(u)) {
        const k = markTarget(f, 'ally', t), h = k && f.ally[k];
        s += h ? (marked.has(h) ? -4 : carry(h) * 1.3) : -4;
        if (h) marked.add(h);
        if (buff.includes(t)) s -= 2;
      } else {
        const want = DEPTH[piece(u).job] ?? .5, have = hi > lo ? (dep[t] - lo) / (hi - lo) : .5;
        s -= 7 * (want - have) ** 2;
        if (buff.includes(t)) s += carry(u) * .6;
      }
    }
    if (pos.Elijah && pos.Lailah) {
      const a = POS[pos.Elijah], b = POS[pos.Lailah], gap = Math.abs(a.x - b.x) / 2;
      if (a.r === b.r && gap <= 2) { s += 3; if (gap === 2) { const mid = f.ally[AT[(a.x + b.x) / 2 + ',' + a.r]]; if (mid && !isSpirit(mid)) s += carry(mid); } } else s -= 4;
    }
    if (pos.Alna) {
      const row = units.filter(u => u !== 'Alna' && Math.abs(dep[pos[u]] - dep[pos.Alna]) < 1).sort((a, b) => dist(pos[a], pos.Alna) - dist(pos[b], pos.Alna))[0];
      s += row ? (isSpirit(row) ? -2 : carry(row) * 1.1) : -1;
    }
    if (pos.Himmel) { const c = near[pos.Himmel].filter(t => f.ally[t] && !isSpirit(f.ally[t])).length; s += c >= 3 ? 4 : c; }
    return s;
  };
  let seed = 7; const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
  let win = null;
  for (let k = 0; k < 24; k++) {
    const pool = [...tiles]; for (let i = pool.length - 1; i > 0; i--) { const j = rnd(i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    let v = score(pool), up = true;
    while (up) { up = false; for (let i = 0; i < units.length; i++) for (let j = i + 1; j < pool.length; j++) { [pool[i], pool[j]] = [pool[j], pool[i]]; const w = score(pool); if (w > v + 1e-9) { v = w; up = true; } else [pool[i], pool[j]] = [pool[j], pool[i]]; } }
    if (!win || v > win.v) win = { v, at: pool.slice(0, units.length) };
  }
  return { at: Object.fromEntries(units.map((u, i) => [win.at[i], u])), v: win.v };
}

/* ---------- 育成の文字の読み書き ---------- */
const RANKS = [[NONE, '未所持'], [-4, 'L+以下'], [-3, 'M'], [-2, 'M+'], [-1, 'S'], [0, 'S+'], [1, 'P1'], [2, 'P2'], [3, 'P3'], [4, 'P4']];
const GEARS = [[0, 'なし'], [5, '+5'], [10, '+10'], [15, '+15'], [20, '+20'], [25, '+25'], [26, '精錬1'], [27, '精錬2'], [28, '精錬3'], [29, '精錬4']];
const heroName = h => h === 'Twins' ? L('エリア＆ライラ', 'Elijah & Lailah') : piece(h).name;
/* 前の版は -2 が未所持、-1 がS+未満のまとめだった */
const cleanRoster = (o, v) => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([h, r]) => (h === 'Twins' || (Object.hasOwn(PIECE, h) && !PIECE[h].mark)) && r && typeof r === 'object').map(([h, r]) => [h, v >= 2 ? r : { ...r, k: { '-2': NONE, '-1': -4 }[r.k] ?? r.k }]).filter(([, r]) => RANKS.some(x => x[0] === r.k)).map(([h, r]) => [h, { k: r.k, e: r.k >= -2 && GEARS.some(x => x[0] === r.e) && (r.e || v >= 3) ? r.e : null, c: r.c === '' || (typeof r.c === 'string' && Object.hasOwn(CMARK, r.c)) ? r.c : null }]));
const rosterText = o => Object.entries(o).map(([h, r]) => `${heroName(h)} ${r.k === NONE ? L('未所持', 'none') : r.k === -4 ? L('L+以下', 'L') : RANKS.find(x => x[0] === r.k)[1]}${r.e !== null ? ' ' + (r.e > 25 ? L('精錬', 'R') + (r.e - 25) : 'EX' + r.e) : ''}${r.c ? ' ' + charmName(r.c) : ''}`).join(L('、', ', '));
function readRoster(text) {
  const names = [['エリア＆ライラ', 'Twins'], ['双子', 'Twins'], ['Elijah & Lailah', 'Twins'], ['Elijah ＆ Lailah', 'Twins'], ['エリア', 'Twins'], ['ライラ', 'Twins'], ['Grezhul', 'Grizzle'], ['Grizzle', 'Grizzle'], ['ウォルク', 'Walker'], ...Object.entries(ALIASES).filter(([, id]) => !id.startsWith('spirit'))]
    .concat(Object.values(PIECE).filter(p => !p.mark && !PAIRS[p.id]).flatMap(p => [[p.ja, p.id], [p.id, p.id]])).map(([n, id]) => [n.normalize('NFKC').replace(/＆/g, '&').toLowerCase(), id]).sort((a, b) => b[0].length - a[0].length);
  const out = {};
  for (const part of text.normalize('NFKC').replace(/＆/g, '&').split(/[\n、;,]/)) {
    const low = part.toLowerCase(), head = low.split('\t')[0], hit = names.find(([n]) => /^[a-z]/.test(n) ? new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(head) : head.includes(n));
    if (!hit) continue;
    const rest = low.includes('\t') ? low.slice(head.length) : low.replace(hit[0], ' ').replace(/\([^)]*\)/, ' ');
    const p = rest.match(/p\s*([1-4])(?!\d)/), w = rest.match(/(?:^|[\s\t])(s|m|l|e|a|r)(\+?)(?=$|[\s\t、,])/);
    const k = /未所持|未入手|なし$|(^|\s)none/.test(rest) ? NONE : p ? +p[1] : /s\+未満|l\+以下|レジェンド|エピック|エリート/.test(rest) ? -4 : /ミラクル\+/.test(rest) ? 0 : /ミラクル/.test(rest) ? -1 : /ミシック\+/.test(rest) ? -2 : /ミシック/.test(rest) ? -3
      : w ? { 's+': 0, s: -1, 'm+': -2, m: -3 }[w[1] + w[2]] ?? -4 : null;
    if (k === null) continue;
    const f = rest.match(/(?:精錬|(?:^|\s)(?:r|refine)\s*)\s*([1-4])/), x = rest.match(/ex\s*\+?(\d+)/) || rest.replace(/s\+/, '').match(/\+(\d+)/);
    out[hit[1]] = { k, e: f ? 25 + +f[1] : x ? Math.min(25, Math.floor(+x[1] / 5) * 5) : null, c: Object.keys(CMARK).find(t => [t, CHARMJA[t]].some(n => /^[a-z]+$/i.test(n) ? new RegExp(`(^|[^a-z])${n.toLowerCase()}([^a-z]|$)`).test(rest) : rest.includes(n))) ?? null };
    if (k < -2) out[hit[1]].e = null;
  }
  return out;
}
