/* 戦いの録画から、だれがいつ必殺を使ったかを読む。必殺を使うと、画面の下のその英雄のカードが縦に大きく飛び出すので、
   下の5枚（借りた英雄がいれば6枚）を見張り、飛び出した時の残り秒数を、右上の数字から読む。動画はこの端末の中だけで見る。 */
'use strict';
const UW = 588, UTOP = 190, UBOT = 250;   // 幅を588にそろえ、右上（秒）と下の帯（カード）だけを使う
const UDIG = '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';   // 残り秒数の数字 0〜9 の形（11×15、明るさだけ）
/* 数字の形を、22×30 に伸ばして、平均0、長さ1にそろえておく */
function utForms() {
  if (utForms.all) return utForms.all; const raw = Uint8Array.from(atob(UDIG), c => c.charCodeAt(0));
  return utForms.all = Array.from({ length: 10 }, (_, d) => { const p = Float32Array.from(raw.subarray(d * 165, d * 165 + 165)), m = p.reduce((a, v) => a + v, 0) / 165; let s = 0; for (let i = 0; i < 165; i++) { p[i] -= m; s += p[i] * p[i]; } s = Math.sqrt(s); return p.map(v => v / s); });
}
/* 一番暗い色の明るさを2画素ずつまとめた表。数字は白いので、色の付いた光に強い */
const utDark = ({ data: d, width: w }, x0, y0, W, H) => { const g = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((y0 + y) * w + x0 + x) * 4; g[y * W + x] = Math.min(d[i], d[i + 1], d[i + 2]); } return g; };
/* 右上の数字の候補ごとの、合いぐあい。x、y は一の位の左上 */
function utLike(g, W, H, x, y) {
  const F = utForms(), v = new Float32Array(165), out = new Float32Array(10); if (x < 0 || y < 0 || x + 22 > W || y + 30 > H) return out; let a = 0, b = 0;
  for (let j = 0, k = 0; j < 15; j++) for (let i = 0; i < 11; i++, k++) { const o = (y + j * 2) * W + x + i * 2, s = (g[o] + g[o + 1] + g[o + W] + g[o + W + 1]) / 4; v[k] = s; a += s; b += s * s; }
  const z = b - a * a / 165; if (z < 165 * 150) return out; const r = Math.sqrt(z); for (let d = 0; d < 10; d++) { let e = 0; const f = F[d]; for (let k = 0; k < 165; k++) e += v[k] * f[k]; out[d] = e / r; } return out;
}
/* 下の帯から、体力の緑の線を探す。線の左の端がカードの左の端 */
function utBars({ data: d, width: w }, y0, H) {
  const out = []; for (let y = y0; y < y0 + H; y += 2) for (let x = 0, s = -1; x <= w; x++) { const i = (y * w + x) * 4, on = x < w && d[i + 1] > 140 && d[i + 1] - d[i] > 45 && d[i + 1] - d[i + 2] > 70; if (on && s < 0) s = x; if (!on && s >= 0) { if (x - s >= 12 && x - s < 110) out.push({ x: s, y: y - y0, n: x - s }); s = -1; } }
  return out;
}
/* 体力のすぐ下の、エネルギーの黄色い線の長さ（0〜1） */
function utFuel({ data: d, width: w, height: h }, x0, y, bw) {
  /* 線の高さは録画によって1、2画素ずれるので、縦に7画素見て、2画素以上が黄色なら、その列はたまっている */
  let n = 0; for (let x = Math.round(x0); x < x0 + bw; x++) { let on = 0; for (let j = 0; j < 7 && y + j < h; j++) { const i = ((y + j) * w + x) * 4, r = d[i]; if (r > 180 && d[i + 1] > 142 && r - d[i + 2] > 36 && r - d[i + 1] < 60) on++; } if (on > 1) n++; } return n / bw;
}
/* カードの顔の所を 10×12 にまとめた明るさ */
function utFace({ data: d, width: w }, x0, y0, bw) {
  const v = new Float32Array(120); for (let j = 0; j < 12; j++) for (let i = 0; i < 10; i++) { let s = 0; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const o = (Math.round(y0 + (j + (b + .5) / 3) * 78 / 12) * w + Math.round(x0 + (i + (a + .5) / 3) * bw / 10)) * 4; s += d[o] * .3 + d[o + 1] * .6 + d[o + 2] * .1; } v[j * 10 + i] = s / 9; } return v;
}
const utSame = (a, b) => { let p = 0, q = 0, r = 0, s = 0, t = 0; const n = a.length; for (let i = 0; i < n; i++) { p += a[i]; q += b[i]; r += a[i] * b[i]; s += a[i] * a[i]; t += b[i] * b[i]; } const z = (s - p * p / n) * (t - q * q / n); return z > 0 ? (r - p * q / n) / Math.sqrt(z) : 0; };
/* 何コマか見て、カードの並び（左の端、幅、体力の線の高さ）と、一の位の数字の場所を決める。imgs は幅588の全体の絵 */
function utPlan(imgs) {
  const H = imgs[0]?.height, y0 = H - UBOT, seen = [];
  for (const m of imgs) {
    const l = utBars(m, y0 + 60, UBOT - 62), rows = {}; for (const b of l) (rows[b.y] ||= []).push(b);
    const best = Object.values(rows).map(r => r.filter(b => b.n > 20)).sort((a, b) => b.length - a.length || b.reduce((s, x) => s + x.n, 0) - a.reduce((s, x) => s + x.n, 0))[0]; if (best && best.length > 2) seen.push({ m, y: best[0].y + y0 + 60, l: best });
  }
  if (seen.length < 2) return null;
  const mid = a => [...a].sort((p, q) => p - q)[a.length >> 1], y = mid(seen.map(s => s.y)), on = seen.filter(s => Math.abs(s.y - y) < 2), g = [];   // 画面が揺れたり寄ったりしているコマは使わない
  for (const s of on) for (const b of s.l) { const o = g.find(o => Math.abs(o.x - b.x) < 6); if (o) { o.n++; o.w = Math.max(o.w, b.n); } else g.push({ x: b.x, n: 1, w: b.n }); }
  const top = Math.max(...g.map(o => o.n)); let xs = g.filter(o => o.n >= Math.max(on.length > 3 ? 2 : 1, top * .25)).sort((a, b) => b.n - a.n), all = null, bw = 0;
  /* 左右対称で、間隔がそろう並びになるまで、見えた回数の少ないものから外す。ずっと飛び出していた1枚は、間隔と対称から埋める */
  for (; xs.length > 2 && !all; xs.pop()) {
    bw = mid(xs.map(o => o.w).sort((a, b) => a - b).slice(-3)); if (!(bw > 40)) return null; const l = xs.map(o => o.x);
    for (const o of xs) { const x = UW - o.x - bw; if (!l.some(v => Math.abs(v - x) < 14)) l.push(x); }
    l.sort((a, b) => a - b); const gaps = l.slice(1).map((v, i) => v - l[i]), gap = Math.min(...gaps); if (!(gap > bw) || gaps.some(v => Math.abs(v / gap - Math.round(v / gap)) > .07)) continue;
    const a = [l[0]]; gaps.forEach((v, i) => { const k = Math.round(v / gap); for (let j = 1; j <= k; j++) a.push(l[i] + v * j / k); }); if (a.length > 2 && a.length < 7) all = a;
  }
  if (!all) return null;
  /* 数字は右寄せなので、一の位の場所は動かない */
  const X0 = UW - 190, W = 190, h = Math.min(UTOP, H), sum = new Map();
  for (const { m } of on) { const g = utDark(m, X0, 20, W, h - 20); for (let y = 0; y + 30 <= h - 20; y += 2) for (let x = 40; x + 22 <= W; x += 2) { const s = Math.max(...utLike(g, W, h - 20, x, y)); if (s > .5) sum.set(y * W + x, (sum.get(y * W + x) || 0) + s / on.length); } }
  const l = [...sum].sort((a, b) => b[1] - a[1]); if (!l.length || l[0][1] < .6) return null;
  const near = l.filter(([k, s]) => s > l[0][1] - .07 && Math.abs(Math.floor(k / W) - Math.floor(l[0][0] / W)) < 5), right = Math.max(...near.map(([k]) => k % W)), [k] = near.filter(([k]) => k % W > right - 9).sort((a, b) => b[1] - a[1])[0];
  return { xs: all, bw, y, H, dx: X0 + k % W, dy: 20 + Math.floor(k / W) };
}
/* 1コマから、後でまとめて考えるための小さな控えを取る */
function utSee(img, p, t) {
  const l = utBars(img, p.y - 6, 13), top = p.y - p.bw * 1.3, W = 60, g = utDark(img, p.dx - 30, p.dy - 2, W, 34);
  let one = new Float32Array(10), ten = new Float32Array(10); for (const y of [0, 2, 4]) for (const x of [28, 30, 32]) utLike(g, W, 34, x, y).forEach((s, d) => { if (s > one[d]) one[d] = s; });
  for (let x = 6; x <= 20; x += 2) utLike(g, W, 34, x, 2).forEach((s, d) => { if (s > ten[d]) ten[d] = s; });
  return { t, one, ten, fuel: p.xs.map(x => utFuel(img, x, p.y + Math.round(p.bw * .05), p.bw)), bar: p.xs.map(x => l.some(b => Math.abs(b.x - x) < 7)), face: p.xs.map(x => utFace(img, Math.min(x, UW - p.bw), top, p.bw)) };
}
/* 控えを並べて、残り秒数と、飛び出した時を決める */
function utTell(all, p) {
  const n = p.xs.length, base = p.xs.map((_, k) => { const l = all.filter(f => f.bar[k] && f.bar.filter(Boolean).length > 1).map(f => f.face[k]); if (!l.length) return null; const q = l[l.length >> 1], r = l.filter(v => utSame(v, q) > .9); return (r.length > l.length / 2 ? r : l).reduce((a, v) => a.map((s, i) => s + v[i]), new Float32Array(120)); });
  for (const f of all) { f.s = f.face.map((v, k) => base[k] ? utSame(v, base[k]) : 0); f.low = f.s.map((s, k) => s > .75); f.up = f.s.map((s, k) => s < .62 && !f.bar[k]); f.see = Math.max(...f.one) > .7; f.ok = f.low.filter(Boolean).length > (n > 4 ? 1 : 0); }
  /* 戦いは、カードが見えている続きの中で一番長いもの */
  const runs = []; for (const f of all) { const r = runs.at(-1); if (!f.ok) continue; if (r && f.t - r.at(-1).t < 1.2) r.push(f); else runs.push([f]); }
  const run = runs.sort((a, b) => b.length - a.length)[0]; if (!run || run.length < 8) return null;
  const first = run.findIndex(f => f.low.every(Boolean)), list = run.slice(Math.max(0, first));
  /* 残り秒数。数字の合いぐあいの合計が一番大きくなる、減っていくだけの並びを選ぶ */
  const V = 100, like = f => !f.see ? new Float32Array(V) : Float32Array.from({ length: V }, (_, v) => f.one[v % 10] + (v > 9 ? f.ten[v / 10 | 0] : Math.max(0, .95 - Math.max(...f.ten.subarray(1)) * .9))), back = []; let score = like(list[0]);
  for (let i = 1; i < list.length; i++) { const e = like(list[i]), most = Math.ceil((list[i].t - list[i - 1].t) * 9) + 1, b = new Uint8Array(V), s = new Float32Array(V); for (let v = 0; v < V; v++) { let top = -1, at = v; for (let u = v; u < V && u <= v + most; u++) { const q = score[u] - (u > v ? .15 + (u - v) * .05 : 0); if (q > top) { top = q; at = u; } } s[v] = top + e[v]; b[v] = at; } back.push(b); score = s; }
  let v = score.indexOf(Math.max(...score)); for (let i = list.length - 1; i >= 0; i--) { list[i].left = v; if (i) v = back[i - 1][v]; }
  /* 通知などで数字が隠れている間は、前後の秒数からならして出す */
  for (let i = 0; i < list.length; i++) if (!list[i].see) { let j = i; while (j < list.length && !list[j].see) j++; const a = list[i - 1], b = list[j]; if (a && b) for (let k = i; k < j; k++) { list[k].left = Math.round(a.left + (b.left - a.left) * (list[k].t - a.t) / (b.t - a.t)); list[k].about = b.t - a.t > .5; } else if (a || b) for (let k = i; k < j; k++) { list[k].left = (a || b).left; list[k].about = true; } i = j; }
  const out = [], seen = list.filter(f => f.see), sure = seen.reduce((a, f) => a + like(f)[f.left], 0) / (seen.length || 1) / 2;
  for (let k = 0; k < n; k++) { let on = null, was = false; for (const f of list) { if (f.up[k]) { if (!was) { was = true; on = { k, t: f.t, left: f.left, ...(f.about && { about: true }), n: 0, end: f.t }; } if (on) { on.n++; on.end = f.t; } } else if (f.low[k]) { if (on) out.push(on); on = null; was = false; } } if (on) out.push({ ...on, cut: true }); }
  /* リプレイでは、必殺を使ってもカードが飛び出さないことがある。満タンのエネルギーが一度に減ったのにカードが動かなければ、それも必殺とみなす */
  for (let k = 0; k < n; k++) for (let i = 1, free = -1; i < list.length; i++) {
    const f = list[i], g = list[i - 1]; if (f.t < free || !f.low[k] || !g.low[k] || f.t - g.t > .5) continue; let a = i - 1, b = i, full = 0, left = 0;
    for (; a >= 0 && f.t - list[a].t < .35; a--) { if (!list[a].low[k]) break; full = Math.max(full, list[a].fuel[k]); } if (a >= 0 && f.t - list[a].t < .35) continue;
    for (; b < list.length && list[b].t - f.t < .45; b++) { if (!list[b].low[k]) break; left = Math.max(left, list[b].fuel[k]); } if (b >= list.length || list[b].t - f.t < .45) continue;
    if (full > .84 && g.fuel[k] > .6 && left < .45 && f.fuel.filter((v, j) => j !== k && f.low[j] && g.fuel[j] - v > .25).length < 2) { out.push({ k, t: f.t, left: f.left, n: 9, end: f.t, quiet: true, ...(f.about && { about: true }) }); free = f.t + 1.5; }
  }
  /* 1回の飛び出しは約1.7秒続くので、同じ英雄の、それより近い2つは同じ1回 */
  out.sort((a, b) => a.t - b.t); for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) if (out[j].k === out[i].k && out[j].t - out[i].t < 1.6) { out[i].n += out[j].n; out[i].end = Math.max(out[i].end, out[j].end); out.splice(j--, 1); }
  /* 終わりの切り替わりで消えただけのものは数えない */
  const end = list.at(-1).t; return { ults: out.filter(o => o.n > 1 && !(o.cut && end - o.t < .2)).sort((a, b) => a.t - b.t || a.k - b.k), sure, from: list[0].t, to: end, top: list[0].left, low: list.at(-1).left, list };
}
/* 下のカードがだれかを、編成の英雄と顔で照らし合わせる。衣装がちがって顔が合わない1体は、残りから決まる。
   返すのは左から順の英雄。入れ替えてもほとんど変わらない所は '' にして、選んでもらう。img は、全部のカードが下にある時のコマ */
const UFACE = [-6 / 77, -118 / 77, 86 / 77];   // カードの左の端と体力の線から見た、顔の絵の左上と幅（カードの幅を1とする）
function utWho(img, p, book, team) {
  const n = p.xs.length, ids = team.length ? [...book.ids.keys()].filter(i => team.includes(book.ids[i])) : null;
  const like = p.xs.map(x => { const o = {}; for (const b of scFine(img, book, x + UFACE[0] * p.bw, p.y + UFACE[1] * p.bw, UFACE[2] * p.bw, .08, 20, 17, ids || undefined)) { const h = book.ids[b.i]; if (b.s > (o[h] ?? 0)) o[h] = b.s; } return o; });
  if (!team.length) return like.map(o => { const l = Object.entries(o).sort((a, b) => b[1] - a[1]); return l[0]?.[1] > .72 && l[0][1] - l[1][1] > .12 ? l[0][0] : ''; });
  const pool = [...team]; while (pool.length < n) pool.push('');
  const val = (k, h) => h ? like[k][h] || 0 : .45; let best = null; const go = (k, left, got, s) => { if (k === n) { if (!best || s > best.s) best = { s, got }; return; } left.forEach((h, i) => { if (left.indexOf(h) === i) go(k + 1, left.filter((_, j) => j !== i), [...got, h], s + val(k, h)); }); }; go(0, pool, [], 0);
  const g = best.got; return g.map((h, k) => h && g.every((q, j) => j === k || val(k, h) + val(j, q) - val(k, q) - val(j, h) > .08) && (team.length >= n || val(k, h) > .6) ? h : '');
}

/* ---------- 記録に残す形。[残り秒数, 英雄, 秒が前後からの見当なら1] を、使った順に並べる ---------- */
const ULTMAX = 60;
const cleanUlts = (l, who) => (Array.isArray(l) ? l : []).filter(u => Array.isArray(u) && Number.isInteger(u[0]) && u[0] >= 0 && u[0] < 128).map(u => [u[0], nowHero(u[1]), u[2] ? 1 : 0]).filter(u => who.includes(u[1])).sort((a, b) => b[0] - a[0]).slice(0, ULTMAX);
/* 1回を2文字にまとめる。リンクと、知り合いに送るメモの頭に入れる。メモに入れるのは、記録を集める窓口を変えずに送るため */
const B64S = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const packUlts = (l, who) => (l || []).map(u => { const n = u[0] << 4 | who.indexOf(u[1]) << 1 | u[2]; return B64S[n >> 6] + B64S[n & 63]; }).join('');
const openUlts = (s, who) => cleanUlts((String(s).split('.')[0].match(/[\w-]{2}/g) || []).map(p => { const n = B64S.indexOf(p[0]) << 6 | B64S.indexOf(p[1]); return [n >> 4, who[n >> 1 & 7], n & 1]; }), who);
/* 手動で撃った英雄。選ぶまでは man がなく、全部の必殺を見せる。選んだあとも読んだ分は残し、見せるときに絞る。
   送るときは、まとめた文字の後ろに「.」と、編成の何番目が手動かを2進で足した1文字を付ける（前の版は読み飛ばさないので、必ず一緒に直す） */
const cleanMan = (l, who) => { const m = who.filter(h => Array.isArray(l) && l.includes(h)); return m.length ? m : null; };
const packMan = (m, who) => m?.length ? '.' + B64S[who.reduce((n, h, i) => n | m.includes(h) << i, 0)] : '';
const openMan = (s, who) => { const n = B64S.indexOf(String(s).split('.')[1] || ''); return n > 0 ? cleanMan(who.filter((h, i) => n >> i & 1), who) : null; };
const packPlay = c => c.ults?.length ? packUlts(ultShown(c), ultTeam(c)) + packMan(c.man, ultTeam(c)) : '';   // 送るのは、見せている分だけ
const ULTNOTE = /^⏱([\w.-]*)⏱/;
const ultTeam = c => [...c.team, c.help].filter(Boolean);
const ultShown = c => c.man?.length ? c.ults.filter(u => c.man.includes(u[1])) : c.ults;
const ultAuto = c => c.man?.length ? ultTeam(c).filter(h => !c.man.includes(h)) : [];

/* ---------- 動画を流して読む ---------- */
async function readUlts(v, file) {
  const url = URL.createObjectURL(file), el = document.createElement('video'), cv = canvasOf(UW, UTOP + UBOT), g = cv.getContext('2d', { willReadFrequently: true }), tick = scanTick(v), nap = n => new Promise(r => setTimeout(r, n));
  const wait = (name, go) => new Promise((ok, ng) => { const t = setTimeout(() => ng(new Error('slow')), 8000); el['on' + name] = () => { clearTimeout(t); ok(); }; el.onerror = () => { clearTimeout(t); ng(new Error('bad')); }; go(); });
  const ticks = async () => { await tick(); if (v.skip) throw new Error('skip'); };
  try {
    Object.assign(el, { muted: true, playsInline: true, preload: 'auto' }); await wait('loadeddata', () => { el.src = url; el.load(); });
    const d = el.duration, k = el.videoWidth / UW, H = el.videoHeight / k; if (!Number.isFinite(d) || !el.videoWidth || H < UTOP + UBOT + 300) return null;
    /* 右上と下の帯だけを、上下につなげて取る */
    const grab = () => { g.drawImage(el, 0, 0, el.videoWidth, UTOP * k, 0, 0, UW, UTOP); g.drawImage(el, 0, (H - UBOT) * k, el.videoWidth, UBOT * k, 0, UTOP, UW, UBOT); return g.getImageData(0, 0, UW, UTOP + UBOT); };
    const seek = t => wait('seeked', () => { el.currentTime = t; }), shots = [], n = Math.min(40, Math.max(20, Math.round(d / 2)));
    for (let i = 0; i < n; i++) { await seek(d * (i + .5) / n); shots.push({ t: el.currentTime, m: grab() }); v.done = i / n * .25; await ticks(); }
    const p = utPlan(shots.map(s => s.m)); if (!p) return null;
    const near = shots.filter(s => utBars(s.m, p.y - 4, 9).length > 2), from = Math.max(0, near[0].t - d / n - .2), to = Math.min(d - .05, near.at(-1).t + d / n + .2), all = []; let clear = null, last = -1;
    const see = t => { if (t - last < .05) return; last = t; const m = grab(), f = utSee(m, p, t); all.push(f); if (!clear && f.bar.every(Boolean)) clear = m; v.done = .25 + .75 * Math.min(1, (t - from) / (to - from)); };
    shots.length = 0; await seek(from);
    /* 速めに流しながら見る。流せない端末では、少しずつ送って見る */
    let run = false; if (el.requestVideoFrameCallback) {
      el.playbackRate = 4; let on = true, at = performance.now(); const next = (_, x) => { if (!on) return; at = performance.now(); const gap = x.mediaTime - last; if (last >= 0 && gap > .12 && el.playbackRate > 1) el.playbackRate = Math.max(1, el.playbackRate / 1.5); see(x.mediaTime); el.requestVideoFrameCallback(next); };
      try { el.requestVideoFrameCallback(next); await el.play(); while (!el.ended && el.currentTime < to) { await nap(60); await ticks(); if (document.hidden) at = performance.now(); else if (performance.now() - at > 2500) throw 0; else if (el.paused) await el.play(); } run = true; } catch (e) { if (e instanceof Error && ['closed', 'skip'].includes(e.message)) throw e; } finally { on = false; el.pause(); }
    }
    if (!run) for (let t = Math.max(from, last + .15); t < to; t += .18) { await seek(t); see(t); await ticks(); }
    const r = utTell(all, p); if (!r || r.sure < .6) return null;
    const book = await scFaces(), who = clear ? utWho(clear, p, book, ultTeam(v.c)) : p.xs.map(() => '');
    /* 分からなかったカードは、切り抜いて見せて、選んでもらう */
    const ask = []; who.forEach((h, i) => { if (h || !clear || !r.ults.some(u => u.k === i)) return; const a = canvasOf(132, 162), b = canvasOf(UW, UTOP + UBOT); b.getContext('2d').putImageData(clear, 0, 0); a.getContext('2d').drawImage(b, p.xs[i] - 4, p.y - p.bw * 1.38, p.bw + 8, (p.bw + 8) * 162 / 132, 0, 0, 132, 162); ask.push({ k: i, img: a.toDataURL('image/jpeg', .85) }); });
    return { cut: [Math.max(0, r.from - .6), Math.min(d, r.to + 1)].map(x => Math.round(x * 10) / 10), who, ask, ults: r.ults.map(u => ({ s: u.left, k: u.k, about: u.about ? 1 : 0 })) };
  } catch (e) { if (view !== v) throw e; return null; } finally { el.pause(); el.removeAttribute('src'); el.load(); URL.revokeObjectURL(url); }
}
/* 読んだ必殺を、書きかけの記録に入れる。だれか分からない1枚は、選んでから入れる */
async function filmUlts() {
  const v = view; if (v.scan) return; const file = v.film?.file || await filmGet(v.c.id); if (!file || view !== v) return;
  if (!v.pick) keepStage(); Object.assign(v, { scan: 'ult', done: 0, skip: false }); drawKeep(); let r = null;
  try { r = await readUlts(v, file); } catch { return; } finally { v.scan = ''; }
  if (view !== v) return; if (!v.pick) keepStage(); const c = v.c, skip = v.skip;
  if (r) {
    /* 知り合いに動画を見せるときは、戦いの部分だけを送る */
    if (v.film) v.film.cut = r.cut; else if (c.video) Object.assign(c.video, { a: r.cut[0], b: r.cut[1] });
    if (!ultTeam(c).length) { const got = r.who.filter(Boolean); c.team = got.slice(0, 5); c.help = got[5] || ''; }
    Object.assign(v, { uraw: r.ults, uwho: r.who, uask: r.ask.filter(a => ultTeam(c).some(h => !r.who.includes(h))), uopen: true, usel: -1 }); ultFill(v);
  }
  drawKeep(); if (v.uask?.length) $('#sheet [data-a=stuwho]')?.scrollIntoView({ block: 'center' });
  toast(r ? L(`必殺を${r.ults.length}回読みました。手動の英雄を押すと、その分だけになります`, `Read ${r.ults.length} ultimates. Tap your manual heroes to keep only theirs`) : skip ? L('必殺の読み取りをやめました', 'Stopped reading ultimates') : L('必殺のタイミングは読めませんでした。戦いの最後まで写った録画なら読めます', 'Could not read the ultimates. Use a recording that runs to the end of the fight'));
}
const ultFill = v => { v.c.ults = cleanUlts(v.uraw.map(u => [u.s, v.uwho[u.k], u.about]), ultTeam(v.c)); };

/* ---------- 画面 ---------- */
const ultSec = u => L(`${u[0]}秒${u[2] ? 'ごろ' : ''}`, `${u[2] ? '~' : ''}${u[0]}s`);
/* 同じ秒に使ったものは、1行に順番で並べる */
const ultRows = l => l.reduce((a, u) => { if (a.length && a.at(-1)[0][0] === u[0]) a.at(-1).push(u); else a.push([u]); return a; }, []);
/* 手動の英雄を選んであれば、頭にオートの英雄をまとめ、下には手動の必殺だけを並べる */
const ultBox = (c, open) => { if (!c.ults?.length && !c.man) return ''; const l = ultShown(c), auto = ultAuto(c);
  return `<details class="box"${open ? ' open' : ''}><summary>${svg('clock', 18)}${c.man ? L('手動の必殺のタイミング', 'Manual ultimates') : L('必殺のタイミング', 'Ultimate timing')} <small class="muted num">${L(`${l.length}回`, `${l.length}`)}</small></summary>${auto.length ? `<p class="ultauto"><b>${L('オート', 'Auto')}</b>${auto.map(h => `<em>${medal(h)}${nameHTML(shortName(h))}</em>`).join('')}</p>` : ''}${l.length ? `<ol class="ults">${ultRows(l).map(r => `<li><b class="num">${ultSec(r.find(u => !u[2]) || r[0])}</b><span>${r.map(u => `<em>${medal(u[1])}${nameHTML(shortName(u[1]))}</em>`).join('')}</span></li>`).join('')}</ol>` : `<p class="small muted">${L('手動の英雄は、必殺を使っていません', 'No manual ultimates were used')}</p>`}<button type="button" class="btn" data-a="stucopy" data-v="${c.id}">${svg('copy', 18)}${L('文字でコピー', 'Copy as text')}</button></details>`; };
const ultText = c => { const auto = ultAuto(c); return [`${stageName(c)} ${c.no} ${c.man ? L('手動の必殺（残り秒数）', 'Manual ultimates (seconds left)') : L('必殺のタイミング（残り秒数）', 'Ultimate timing (seconds left)')}`, ...(auto.length ? [`${L('オート', 'Auto')} ${auto.map(shortName).join(L('、', ', '))}`] : []), ...ultRows(ultShown(c)).map(r => `${ultSec(r.find(u => !u[2]) || r[0])} ${r.map(u => shortName(u[1])).join(' → ')}`)].join('\n'); };
function ultField(v) {
  const c = v.c, l = c.ults || [], man = cleanMan(c.man, ultTeam(c)), seen = man ? l.filter(u => man.includes(u[1])).length : l.length, team = ultTeam(c), film = v.film || c.video, u = l[v.usel]; if (v.scan || !team.length || !l.length && !film && !v.uopen && !v.uask?.length) return '';
  const pick = (a, h, on) => `<button type="button" class="chip pick" data-a="${a}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${medal(h)}${nameHTML(shortName(h))}</button>`;
  return `<details class="box" data-k="stult"${v.uopen ? ' open' : ''}><summary>${svg('clock', 18)}${L('必殺のタイミング（任意）', 'Ultimate timing (optional)')} ${l.length ? `<small class="muted num">${L(`${seen}回`, `${seen}`)}</small>` : ''}</summary>
    ${(v.uask || []).map((q, i) => `<div class="seen"><img src="${q.img}" alt="${L('下に並ぶカード', 'Card in the bottom row')}"><div><p class="small">${L('必殺を使ったこの英雄はだれ？', 'Who is this?')}</p><div class="offs">${team.filter(h => !v.uwho.includes(h)).map(h => pick(`stuwho" data-v="${i}|${esc(h)}`, h)).join('')}</div></div></div>`).join('')}
    ${l.length ? `<div class="ultman"><p class="small"><b>${L('手動で撃った英雄を押す', 'Tap the heroes you fired manually')}</b><br><span class="muted">${man ? L('ほかの英雄は「オート」とまとめて出ます。もう一度押すと外れます', 'The rest are listed as Auto. Tap again to undo') : L('押した英雄の必殺だけが残ります。押さなければ、全員の分が出ます', 'Only their ultimates stay. With none chosen, all are shown')}</span></p><div class="offs">${team.map(h => pick(`stuman" data-v="${esc(h)}`, h, !!man?.includes(h))).join('')}</div></div>` : ''}
    ${l.length ? `<div class="offs ultedit">${l.map((x, i) => man && !man.includes(x[1]) ? '' : `<button type="button" class="chip pick" data-a="stusel" data-v="${i}" aria-pressed="${v.usel === i}"><b class="num">${ultSec(x)}</b>${medal(x[1])}</button>`).join('')}</div>` : ''}
    ${u ? `<div class="ultnow"><div class="step"><button type="button" class="btn" data-a="stusec" data-v="1" aria-label="${L('1秒早く', 'One second earlier')}">＋</button><b class="num">${u[0]}</b><button type="button" class="btn" data-a="stusec" data-v="-1" aria-label="${L('1秒遅く', 'One second later')}">−</button><span class="small">${L('残り秒数', 'Seconds left')}</span></div><div class="offs">${team.map(h => pick(`stuhero" data-v="${esc(h)}`, h, h === u[1])).join('')}</div><button type="button" class="btn danger" data-a="studel">${svg('trash', 18)}${L('この1回を消す', 'Delete this one')}</button></div>` : l.length ? `<p class="small muted">${L('違うところがあれば、押すと直せます', 'Tap one to correct it')}</p>` : ''}
    <div class="two">${film ? `<button type="button" class="btn" data-a="sturead">${svg('play', 18)}${l.length ? L('読み直す', 'Read again') : L('動画から読む', 'Read from the video')}</button>` : ''}<button type="button" class="btn" data-a="stuadd">${svg('plus', 18)}${L('足す', 'Add')}</button></div></details>`;
}
const findClear = id => [view?.c, shared?.stage, ...db.clears, ...crowd.clears, ...Object.values(crowd.groups).flat()].find(c => c?.id === id && (c.ults?.length || c.man));
/* 直した後は、秒の順に並べ直して、同じものを選んだままにする */
const ultPut = (i, u) => { const v = view, l = v.c.ults; l[i] = u; l.sort((a, b) => b[0] - a[0]); v.usel = l.indexOf(u); v.uopen = true; drawKeep(); };
const ultAct = {
  stucopy: id => { const c = findClear(id); if (c) copy(ultText(c), L('コピーしました', 'Copied')); },
  sturead: () => { keepStage(); view.uopen = true; filmUlts(); }, stustop: () => { view.skip = true; },
  stusel: i => { keepStage(); view.uopen = true; view.usel = view.usel === +i ? -1 : +i; drawKeep(); },
  stusec: n => { keepStage(); const u = view.c.ults[view.usel]; ultPut(view.usel, [Math.max(0, Math.min(99, u[0] + +n)), u[1], 0]); },
  stuhero: h => { keepStage(); const u = view.c.ults[view.usel]; ultPut(view.usel, [u[0], h, u[2]]); },
  studel: () => { keepStage(); view.c.ults.splice(view.usel, 1); view.usel = -1; drawKeep(); },
  stuadd: () => { keepStage(); const c = view.c, l = c.ults ||= []; if (l.length >= ULTMAX) return toast(L(`${ULTMAX}回までです`, `Up to ${ULTMAX}`)); const u = [l[view.usel]?.[0] ?? l.at(-1)?.[0] ?? 89, cleanMan(c.man, ultTeam(c))?.[0] || ultTeam(c)[0], 0]; l.push(u); ultPut(l.length - 1, u); },
  stuman: h => { keepStage(); const v = view, c = v.c, m = c.man || []; c.man = cleanMan(m.includes(h) ? m.filter(x => x !== h) : [...m, h], ultTeam(c)); v.usel = -1; v.uopen = true; drawKeep(); },
  stuwho: x => { keepStage(); const v = view, [i, h] = x.split('|'), q = v.uask[+i]; v.uwho[q.k] = h; v.uask.splice(+i, 1); if (v.uask.length && ultTeam(v.c).every(t => v.uwho.includes(t))) v.uask = []; ultFill(v); drawKeep(); },
};
