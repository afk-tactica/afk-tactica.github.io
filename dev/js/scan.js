/* 自分の英雄が並ぶ画面のスクリーンショットを、この端末の中だけで読む。画像はどこにも送らず、保存もしない。
   前半は画像から数字を取り出す計算、後半は確かめる画面。
   1 顔を小さな色の表にして、faces フォルダの顔と重ねる → 2 続けて当たった場所から、カードの並びを知る
   → 3 マスごとに、英雄、枠（ランク）、星（武器）を読む。位置の単位は、顔の絵の幅を 144 とした大きさ */
'use strict';
const SCBOX = [20, 33, 124, 122];   // 顔の絵のうち、比べる範囲。左上と右下
/* 画像の一部を W×H のマスに縮める。1マスは [赤, 緑, 青, 不透明さ] の平均 */
function scShrink({ data: d, width: w, height: h }, W, H, x0 = 0, y0 = 0, x1 = w, y1 = h) {
  const out = new Float32Array(W * H * 4), sx = (x1 - x0) / W, sy = (y1 - y0) / H;
  for (let y = 0; y < H; y++) {
    const a = y0 + y * sy, b = a + sy, ya = Math.max(0, Math.floor(a)), yb = Math.min(h, Math.ceil(b));
    for (let x = 0; x < W; x++) {
      const c = x0 + x * sx, e = c + sx, xa = Math.max(0, Math.floor(c)), xb = Math.min(w, Math.ceil(e)); let r = 0, g = 0, l = 0, al = 0, n = 0;
      for (let v = ya; v < yb; v++) { const wy = Math.min(b, v + 1) - Math.max(a, v); for (let u = xa; u < xb; u++) { const k = wy * (Math.min(e, u + 1) - Math.max(c, u)), i = (v * w + u) * 4, A = d[i + 3] / 255 * k; r += d[i] * A; g += d[i + 1] * A; l += d[i + 2] * A; al += A; n += k; } }
      const o = (y * W + x) * 4; if (al > 0) { out[o] = r / al; out[o + 1] = g / al; out[o + 2] = l / al; } out[o + 3] = n ? al / n : 0;
    }
  }
  return out;
}
/* 顔の絵を tw×th の表にする。左下のアクセサリの印と、絵の透けた所は比べない */
function scTable(pic, tw, th) {
  const s = scShrink(pic, tw, th, ...SCBOX), n = tw * th, v = new Float32Array(n * 3), m = new Uint8Array(n), mu = [0, 0, 0]; let W = 0, e = 0;
  for (let k = 0; k < n; k++) {
    const x = SCBOX[0] + (k % tw + .5) / tw * (SCBOX[2] - SCBOX[0]), y = SCBOX[1] + (Math.floor(k / tw) + .5) / th * (SCBOX[3] - SCBOX[1]);
    m[k] = s[k * 4 + 3] > .8 && Math.hypot(x - 33, y - 110) > 19 ? 1 : 0; W += m[k]; for (let c = 0; c < 3; c++) mu[c] += m[k] * s[k * 4 + c];
  }
  for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) { v[k * 3 + c] = m[k] * (s[k * 4 + c] - mu[c] / W); e += v[k * 3 + c] ** 2; }
  e = Math.sqrt(e) || 1; for (let k = 0; k < n * 3; k++) v[k] /= e; return { v, m, W };
}
/* 表の一覧と、画像の1か所を比べる。似ている度合いは 1 が同じ、0 が無関係。色の散らばりは、比べる範囲が同じ表どうしで使い回す */
function scLikes(T, tw, th) {
  const n = tw * th, N3 = n * 3;
  if (!T.sheet) {   // 全部の表を1本につなぐ
    const seen = new Map(); T.kinds = []; T.kind = new Uint8Array(T.length); T.sheet = new Float32Array(T.length * N3);
    T.forEach((t, i) => { const s = t.m.join(''); if (!seen.has(s)) { seen.set(s, T.kinds.length); T.kinds.push({ N: t.W, off: [...t.m.keys()].filter(k => !t.m[k]).map(k => k * 3) }); } T.kind[i] = seen.get(s); T.sheet.set(t.v, i * N3); });
  }
  const { sheet, kinds, kind } = T, w = new Float32Array(N3), root = new Float32Array(kinds.length), out = new Float32Array(T.length);
  return (g, W, x, y, ids) => scCompare(sheet, kinds, kind, w, root, out, g, W, x, y, tw, th, ids);
}
function scCompare(sheet, kinds, kind, w, root, out, g, W, x, y, tw, th, ids) {
  const N3 = w.length;
  for (let j = 0, k = 0; j < th; j++) for (let i = 0, o = ((y + j) * W + x) * 4; i < tw; i++, o += 4, k += 3) { w[k] = g[o]; w[k + 1] = g[o + 1]; w[k + 2] = g[o + 2]; }
  let A = 0, B = 0, C = 0, Q = 0; for (let t = 0; t < N3; t += 3) { const r = w[t], s = w[t + 1], l = w[t + 2]; A += r; B += s; C += l; Q += r * r + s * s + l * l; }
  for (let u = 0; u < kinds.length; u++) {   // 全体の合計から、比べない所を引く
    const { N, off } = kinds[u]; let a = A, b = B, c = C, q = Q;
    for (let k = 0; k < off.length; k++) { const t = off[k], r = w[t], s = w[t + 1], l = w[t + 2]; a -= r; b -= s; c -= l; q -= r * r + s * s + l * l; }
    const e = q - (a * a + b * b + c * c) / N; root[u] = e > 150 * N ? Math.sqrt(e) : 0;
  }
  for (let h = 0, z = ids ? ids.length : out.length; h < z; h++) {
    const i = ids ? ids[h] : h, r = root[kind[i]]; if (r === 0) { out[i] = 0; continue; }
    let d = 0; for (let k = 0, t = i * N3; k < N3; k += 3, t += 3) d += sheet[t] * w[k] + sheet[t + 1] * w[k + 1] + sheet[t + 2] * w[k + 2];
    out[i] = d / r;
  }
  return out;
}
/* 文字にした見た目（js/looks.js）を、顔の絵と同じ大きさの画像に戻す */
function scLook(text) {
  const s = atob(text), d = new Uint8Array(144 * 165 * 4);
  for (let y = SCBOX[1]; y < SCBOX[3]; y++) for (let x = SCBOX[0]; x < SCBOX[2]; x++) {
    const k = (Math.floor((y + .5 - SCBOX[1]) / (SCBOX[3] - SCBOX[1]) * 17) * 20 + Math.floor((x + .5 - SCBOX[0]) / (SCBOX[2] - SCBOX[0]) * 20)) * 3, o = (y * 144 + x) * 4;
    for (let c = 0; c < 3; c++) d[o + c] = s.charCodeAt(k + c); d[o + 3] = 255;
  }
  return { data: d, width: 144, height: 165 };
}
/* pics は { 英雄: ImageData }。大きさごとの表を作って使い回す */
const scBook = pics => { const ids = Object.keys(pics), kept = {}; return { ids, at: (tw, th) => kept[tw + '_' + th] ||= ids.map(h => scTable(pics[h], tw, th)) }; };
/* 画像全体を粗く探す。fw は顔の絵の幅（画素） */
async function scRough(img, book, fw, cols, tick, most = 60, tw = 8, th = 7) {
  const k = tw / ((SCBOX[2] - SCBOX[0]) / 144 * fw), W = Math.round(img.width * k), H = Math.round(img.height * k), g = scShrink(img, W, H), T = book.at(tw, th), L = scLikes(T, tw, th), hits = [], out = [], near = cols && Uint8Array.from({ length: W }, (_, x) => cols.some(c => Math.abs((c + SCBOX[0] / 144 * fw) * k - x) < 1.2) ? 1 : 0);
  for (let y = 0; y + th <= H; y++, await tick()) for (let x = 0; x + tw <= W; x++) { if (near && !near[x]) continue; const l = L(g, W, x, y); let b = .55, i = -1; for (let n = 0; n < l.length; n++) { const s = l[n]; if (s > b) { b = s; i = n; } } if (i >= 0) hits.push([b, x, y, i]); }
  hits.sort((a, b) => b[0] - a[0]);
  for (const t of hits) if (!out.some(o => Math.abs(o[1] - t[1]) < tw * .7 && Math.abs(o[2] - t[2]) < th * .7)) out.push(t);
  return out.slice(0, most).map(([s, x, y]) => ({ s, x: x / k - SCBOX[0] / 144 * fw, y: y / k - SCBOX[1] / 144 * fw }));
}
/* 1か所を細かく比べる。少しずらしながら、英雄ごとのいちばん良い値を返す。x と y は顔の絵の左上 */
function scFine(img, book, x, y, fw, slide = .05, tw = 20, th = 17, only) {
  const T = book.at(tw, th), f = fw / 144, cw = (SCBOX[2] - SCBOX[0]) * f / tw, ch = (SCBOX[3] - SCBOX[1]) * f / th, p = Math.ceil(slide * fw / cw), W = tw + 2 * p, ox = x + SCBOX[0] * f - p * cw, oy = y + SCBOX[1] * f - p * ch;
  const g = scShrink(img, W, th + 2 * p, ox, oy, ox + W * cw, oy + (th + 2 * p) * ch), best = T.map((_, i) => ({ i, s: 0, x, y, fw })), ids = only || best.map(b => b.i), L = scLikes(T, tw, th);
  for (let b = 0; b <= 2 * p; b++) for (let a = 0; a <= 2 * p; a++) { const l = L(g, W, a, b, only); for (const i of ids) { const s = l[i]; if (s > best[i].s) best[i] = { i, s, x: x + (a - p) * cw, y: y + (b - p) * ch, fw }; } }
  return best;
}
const scTop = list => list.map(b => b).sort((a, b) => b.s - a.s);
/* 決まった場所の平均の色。x と y は顔の絵の左上、a〜d は顔の絵を 144 とした位置 */
function scSpot(img, x, y, f, a, b, c, d, round) {
  const W = 8, s = scShrink(img, W, W, x + a * f, y + b * f, x + c * f, y + d * f), m = [0, 0, 0]; let n = 0;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { if (round && Math.hypot(i - 3.5, j - 3.5) > 4) continue; const o = (j * W + i) * 4; for (let k = 0; k < 3; k++) m[k] += s[o + k]; n++; }
  return m.map(v => v / n);
}

/* 勢力の印の平均の色。英雄が並ぶ画面で測った値 */
const SCFAC = { 'セレスチアル': [243, 206, 145], 'カタストロフ': [159, 80, 177], 'ボイドビジター': [124, 115, 133], 'ブライト': [128, 139, 139], 'ヴェルディア': [155, 212, 180], 'グレイブボーン': [127, 132, 103], 'ババリア': [228, 193, 146] };
/* 星の色。白は+25まで、虹は精錬4。金は精錬2（実物で確認）。紫が精錬1、赤が精錬3なのは、枠の飾り（P1〜P3）と同じ順と見た推定。4つ目は、星の中の色のばらつき */
const SCSTAR = { white: [200, 224, 228, 37], purple: [206, 182, 224, 50], gold: [245, 205, 126, 58], red: [227, 168, 166, 62], rainbow: [222, 202, 170, 120] };
const scFar = (a, b) => Math.hypot(...b.map((v, i) => a[i] - v));
const SCPEN = (() => {   // 星の形のマス（10×10、1マス2）。端のにじむ所は外す
  const p = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 4.2 : 9.5, a = -Math.PI / 2 + i * Math.PI / 5 + .12; return [r * Math.cos(a), r * Math.sin(a)]; }), out = [];
  const has = (x, y) => p.reduce((c, [a, b], i) => { const [d, e] = p[(i + 9) % 10]; return b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a ? !c : c; }, false);
  for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { let n = 0; for (const u of [-.75, -.25, .25, .75]) for (const v of [-.75, -.25, .25, .75]) if (has(i * 2 - 9 + u, j * 2 - 9 + v)) n++; if (n > 11) out.push([i, j]); }
  return out;
})();
/* 星の数と色。星はまん中から左右に並ぶ。x と y は顔の絵の左上。少しずつずらした位置ごとの答えを返す */
function scStarMap(img, x, y, f) {
  const W = 72, H = 22, s = scShrink(img, W, H, x - f, y - 4 * f, x + 143 * f, y + 40 * f);
  const one = (cx, cy) => {
    const a = Math.round(cx - 5), b = Math.round(cy - 5), m = [0, 0, 0], px = [];
    for (const [i, j] of SCPEN) { const o = ((b + j) * W + a + i) * 4; px.push([s[o], s[o + 1], s[o + 2]]); for (let k = 0; k < 3; k++) m[k] += s[o + k] / SCPEN.length; }
    const sp = px.reduce((n, q) => n + Math.abs(q[0] - q[2] - m[0] + m[2]) + Math.abs(q[0] + q[2] - 2 * q[1] - m[0] - m[2] + 2 * m[1]), 0) / px.length, c = [...m, sp];
    return Object.entries(SCSTAR).map(([k, v]) => [k, scFar([c[0], c[1], c[2], c[3] * .5], [v[0], v[1], v[2], v[3] * .5])]).sort((p, q) => p[1] - q[1])[0];
  };
  const out = [];
  for (let dy = 6; dy <= 15; dy++) for (let dx = -1.5; dx <= 1.5; dx += .5) {
    let best = { n: 0, far: 1e9, k: '', dx, dy };
    for (const odd of [0, 1]) {
      const at = q => one(36 + dx + q * 9.6, dy), mid = odd ? [at(0)] : [at(-.5), at(.5)], k = mid[0][0]; if (mid.some(m => m[0] !== k || m[1] > 34)) continue;
      let n = mid.length, far = mid.reduce((a, m) => a + m[1], 0), near = 99; const lim = Math.max(...mid.map(m => m[1])) + 13; let low = 99;   // near と low は、数えなかった場所と数えた場所の余裕。小さいと数が怪しい
      for (let q = odd ? 1 : 1.5; q < 3; q++) { const e = [at(-q), at(q)]; if (e.some(m => m[0] !== k || m[1] > lim)) { near = Math.max(...e.map(m => m[1])) - lim; break; } n += 2; low = Math.min(low, lim - e[0][1], lim - e[1][1]); far += e[0][1] + e[1][1]; }
      far = far / n - n * 4;   // 数が多く続くほうを信じる
      if (far < best.far) best = { n, far, k, near, low, dx, dy };
    }
    out.push(best);
  }
  return out;
}
/* 数えた星が怪しいか。白のほかの星は、いつも6つ並ぶ */
const scDoubt = s => s.k === 'white' ? s.near < 3 || s.n < 6 && s.low < 4.5 : s.n < 6;
const scLeast = l => l.reduce((a, b) => b.far < a.far ? b : a);
const scStars = (img, x, y, f) => scLeast(scStarMap(img, x, y, f));
/* 同じ段のカードは、星の高さもそろっている。段ぜんたいでいちばん合うずれを1つ選び、位置を直して星と枠を読み直す */
function scRowFix(img, row, f) {
  const cards = row.filter(c => c.card); if (!cards.length) return;
  /* 枠の上の両角とまん中が、すぐ上の地の色と同じなら、カードの上が切れている。星は数えない */
  const cut = c => { const up = scSpot(img, c.x, c.y, f, 16, -20, 34, -13); return [[16, 34], [62, 82], [108, 126]].every(([a, b]) => scFar(scSpot(img, c.x, c.y, f, a, -4, b, 3), up) < 16); };
  if (cards.filter(cut).length * 2 > cards.length) { for (const c of cards) { c.cut = c.star.n > 0; c.star = { n: 0, far: 0, k: '', near: 99, low: 99 }; const a = scRankNear(img, c.x, c.y, f, 0); if (a.sure || c.rank.k === null) c.rank = { ...a, guess: null }; } return; }
  const maps = cards.map(c => scStarMap(img, c.x, c.y, f)), sum = maps[0].map((_, i) => maps.reduce((n, m) => n + Math.min(20, m[i].far), 0)), i = sum.indexOf(Math.min(...sum)); if (sum[i] > 0) return;
  const { dx, dy } = maps[0][i]; if (Math.abs(dx) > 1.4) return;   // ずれが大きすぎる段は、1枚ずつ読んだまま
  cards.forEach((c, n) => { c.star = maps[n][i]; c.x += (dx - .5) * 2 * f; c.y += (dy - 11) * 2 * f; const a = scRankNear(img, c.x, c.y, f, c.star.n), b = c.rank; c.rank = !a.sure && b.k === 4 && (b.sure || a.k === null) ? b : a; });
}
/* 枠の飾りから、S+より上のランクを見分ける。sure は、決め手の色がはっきり出ているか */
const SCHUE = {
  red: (r, g, b) => r > 140 && g < .55 * r && b < .45 * r, gold: (r, g, b) => r > 170 && g > .6 * r && g < .92 * r && b < .62 * r, bronze: (r, g, b) => r > 120 && g > .4 * r && g < .68 * r && b < .42 * r,
  purple: (r, g, b) => r > 85 && b > 100 && g < .65 * Math.min(r, b), ice: (r, g, b) => b > r + 22 && b > 150 && g > .6 * b, navy: (r, g, b) => b > r + 15 && b < 150 && g < b * .8,
};
function scHues(img, x, y, f, a, b, c, d) {
  const W = 16, H = 12, s = scShrink(img, W, H, x + a * f, y + b * f, x + c * f, y + d * f), n = {};
  for (const k in SCHUE) { n[k] = 0; for (let i = 0; i < W * H; i++) if (SCHUE[k](s[i * 4], s[i * 4 + 1], s[i * 4 + 2])) n[k] += 1 / W / H; }
  return n;
}

/* ランク。{ k, sure, sig }。k が null なら知らない枠。sig は、同じ枠どうしをまとめるための色の並び */
function scRank(img, x, y, f, stars) {
  const at = (...b) => scHues(img, x, y, f, ...b), L = at(12, -10, 34, 4), R = at(108, -10, 130, 4), low = at(8, 154, 30, 174), tips = [-3, 0, 3].map(d => at(63, 169 + d, 79, 176 + d)), top = at(60, -12, 82, -6), wide = at(54, -24, 88, -8), edge = at(52, 158, 90, 170);
  const sig = [[8, -7, 24, 3], [118, -7, 134, 3], [6, 20, 12, 70], [130, 20, 136, 70], [40, 164, 56, 170], [86, 164, 102, 170], [63, -18, 79, -10]].flatMap(b => scSpot(img, x, y, f, ...b));
  const navy = Math.min(L.navy, R.navy), metal = edge.red + edge.gold + edge.bronze + edge.purple;
  if (low.ice > .4 && (metal > .35 || navy > .12)) return { k: 4, sure: true, sig };          // 青く光る枠
  if (navy < .1 && low.ice > .18 && metal > .55) return { k: 4, sure: true, sig };          // 羽と炎の枠
  if (navy > .12 && metal > .35) {                                                          // 茶色の枠。下の飾りの色で分かれる。上の飾りとも合うときだけ、確かとする
    const most = k => Math.max(...tips.map(t => t[k])), all = Math.min(...tips.map(t => t.gold + t.red + t.bronze + t.purple));
    if (most('purple') > .15) return { k: 1, sure: most('purple') > .25 && low.ice < .3, sig };
    if (all < .25 && top.gold > .2) return { k: null, guess: null, sure: false, sig };   // 冠があるのに、下の飾りが隠れている
    if (all < .25) return { k: 0, sure: top.gold < .08 && top.purple < .08 && low.ice < .1, sig };
    if (tips[1].red > .16) return { k: 3, sure: tips[1].red > .22, sig };
    if (top.gold < .04 && top.red < .04) return { k: 0, sure: false, sig };   // 冠がなければ、下の段の冠が見えているだけ
    return { k: 2, sure: most('gold') > .4 && tips[1].red < .1 && top.gold > .04, sig };
  }
  if (stars === 6 && navy < .12 && metal < .35 && wide.red + wide.gold + wide.bronze > .22) return { k: 4, sure: false, sig };   // 下が隠れた、羽と炎の枠
  /* 飾りのない枠。下地がだいだいなら L+ 以下、白っぽければ M と見当を付けて、人に確かめてもらう */
  const bg = scSpot(img, x, y, f, 118, -4, 132, 8), warm = bg[0] > 180 && bg[0] - bg[2] > 80, pale = Math.min(...bg) > 175;
  return { k: null, guess: metal < .7 && navy < .1 ? warm ? -4 : pale ? -3 : null : null, sure: false, sig };
}
/* 枠の位置が少しずれて読めなかったときは、上下にわずかにずらして見直す。確かな読みがそろったときだけ使う */
function scRankNear(img, x, y, f, stars) {
  const r = scRank(img, x, y, f, stars); if (r.sure) return r;
  const near = [-3, -1.5, 1.5, 3].map(d => scRank(img, x, y + d * f, f, stars)).filter(n => n.sure);
  return near.length && near.every(n => n.k === near[0].k) && (r.k === null || r.k === near[0].k) ? near[0] : r;
}
/* 左下の印から勢力を読む。はっきりしなければ空 */
function scMark(img, x, y, f, lim = 24) {
  const m = scSpot(img, x, y, f, 22, 137, 42, 157, true), l = Object.entries(SCFAC).map(([k, v]) => [k, scFar(v, m)]).sort((a, b) => a[1] - b[1]);
  return l.filter(v => v[1] < lim && v[1] - l[0][1] < 14).map(v => v[0]);   // 近い色が2つあれば、両方を候補にする
}
/* はっきり当たった場所。顔と勢力の印の両方が合った所だけを、並びを知る手がかりにする */
async function scSeeds(img, book, facs, fw, cols, tick, many) {
  const out = [];
  for (const h of await scRough(img, book, fw, cols, tick, many)) {
    await tick();
    const all = scTop(scFine(img, book, h.x, h.y, fw, .09, 16, 14)), a = all[0], id = book.ids[a.i], b = all.find(x => book.ids[x.i] !== id);
    if (a.s > .7 && a.s - b.s > .12 && [1, .95, 1.05].some(m => scMark(img, a.x + (fw - fw * m) / 2, a.y + (fw - fw * m) * .54, fw * m / 144, 40)[0] === facs[id])) out.push({ ...a, h: id });
  }
  const most = Math.max(...out.map(s => s.s)); return out.filter(s => s.s > most - .2);
}
/* 近い数をまとめて、まん中の値の一覧にする */
const scGroups = (list, gap) => { const out = []; for (const v of [...list].sort((a, b) => a - b)) { const g = out.at(-1); if (g && v - g.at(-1) < gap) g.push(v); else out.push([v]); } return out.map(g => g[g.length >> 1]); };
/* とびとびの位置から、間の幅を出して抜けを埋める。ふつうの幅は unit くらい。to があれば、画像の端まで伸ばす */
function scFill(list, min, unit, to) {
  let w0 = Math.min(...list.flatMap(a => list.map(b => b - a)).filter(v => v > min)); if (!Number.isFinite(w0)) return list;
  w0 /= Math.max(1, Math.round(w0 / unit));
  const fits = a => list.filter(v => Math.abs((v - a) / w0 - Math.round((v - a) / w0)) < .13); list = list.map(fits).sort((a, b) => b.length - a.length)[0]; if (list.length < 2) return list;   // 並びから外れた1つを除く
  const d = list.slice(1).map((v, i) => v - list[i]);
  const no = [0]; for (const v of d) no.push(no.at(-1) + Math.max(1, Math.round(v / w0)));
  const n = list.length, mi = no.reduce((a, v) => a + v, 0) / n, mv = list.reduce((a, v) => a + v, 0) / n, w = no.reduce((a, i, k) => a + (i - mi) * (list[k] - mv), 0) / no.reduce((a, i) => a + (i - mi) ** 2, 0), out = [];
  for (let i = 0; i <= no.at(-1); i++) out.push(mv + (i - mi) * w);
  if (to) { while (out[0] - w > to[0]) out.unshift(out[0] - w); while (out.at(-1) + w < to[1]) out.push(out.at(-1) + w); }
  return out;
}
const SCSIZES = [.1636, .18, .148, .2, .134, .22, .12, .108, .245, .098];   // 画像の幅に対する、顔の絵の幅
/* 1枚のカードを読む。x と y は顔の絵の左上のあたり */
function scCell(img, book, facs, x, y, fw, small) {
  const f = fw / 144;
  const fa = small ? [] : scMark(img, x, y, f);   // 小さいカードでは、勢力の印は当てにならないので見ない
  let [star, rank] = small ? scSmall(img, x, y, fw) : (a => [a, scRankNear(img, x, y, f, a.n)])(scStars(img, x, y, f)); const ids = book.ids.map((h, i) => i).filter(i => !fa.length || fa.includes(facs[book.ids[i]]));
  let list = [{ h: '', s: 0 }];
  if (small || fa.length || star.n && rank.k !== null) {
    const all = scFine(img, book, x, y, fw, .05, 20, 17, ids), top = () => scTop(all)[0].s;
    for (const m of [.94, 1.07]) if (top() < .8) { const w = fw * m; for (const b of scFine(img, book, x + (fw - w) / 2, y + (fw - w) * .54, w, .05, 20, 17, ids)) if (b.s > all[b.i].s) all[b.i] = b; }
    const best = {}; for (const b of scTop(all)) if (b.s > 0) best[book.ids[b.i]] ??= b;   // 同じ英雄の顔が2つあれば、良いほう
    list = [...Object.entries(best).map(([h, b]) => ({ h, s: b.s, at: b })), { h: '', s: 0 }];
  }
  const sure = (small || fa.length > 0) && list[0].s > .78 && list[0].s - (list[1]?.s || 0) > .1;   // 知らない衣装が、よその英雄に似るのは .76 まで
  /* 顔がはっきり合ったのに並びから少しずれていれば、顔に合わせて星と枠を読み直す */
  if (sure && !small) { const b = list[0].at, u = b.x - (fw - b.fw) / 2, v = b.y - (fw - b.fw) * .54; if (Math.hypot(u - x, v - y) > fw * .02) { star = scStars(img, u, v, f); rank = scRankNear(img, u, v, f, star.n); } }
  return { x, y, fw, list: list.slice(0, 12), at: list[0].at, sure, fac: fa, star, rank, card: sure && (star.n > 0 || (rank.k ?? rank.guess ?? null) !== null || list[0].s > .72) || fa.length > 0 && (star.n > 0 || rank.sure || rank.guess !== undefined && rank.guess !== null && list[0].s > .4) };
}
/* 同じ大きさのカードが並ぶ1かたまりを読む。hint は前の画像で分かった並び。sizes は試す大きさ。facs は { 英雄: 勢力 }。tick は少し進むたびに呼ばれ、画面を動かす間を作る */
async function scGrid(img, book, facs, hint, tick, sizes) {
  let seeds = [], fw = 0;
  for (const [r, cols] of [...(hint ? [[hint.r, hint.xs.map(v => v * img.width)]] : []), ...sizes.map(r => [r])]) {
    seeds = await scSeeds(img, book, facs, r * img.width, cols, tick); fw = r * img.width;
    if (new Set(seeds.map(s => s.h)).size > 1 && seeds.some(a => seeds.some(b => b !== a && Math.abs(a.y - b.y) < fw * .12 && Math.abs(a.x - b.x) > fw * .85))) break;
    if (cols && seeds.length) break;   // 並びが分かっていれば、1体でも当たれば読める
    seeds = [];
  }
  if (!seeds.length) return null;
  /* 顔の絵の幅を細かく合わせる。最初の見当から離れていたら、合わせた幅で探し直す */
  const guess = fw;
  for (const steps of [[.84, .88, .92, .96, 1, 1.04, 1.08, 1.12, 1.16], [.98, 1, 1.02]]) {
    const tries = steps.map(m => { const w = fw * m, to = seeds.map(s => ({ ...scFine(img, book, s.x + (fw - w) / 2, s.y + (fw - w) * .54, w, .06, 16, 14, [s.i])[s.i], h: s.h })); return { w, to, s: to.reduce((n, t) => n + t.s, 0) }; }).sort((a, b) => b.s - a.s)[0];
    seeds = tries.to; fw = tries.w;
  }
  if (Math.abs(fw / guess - 1) > .04) { const more = await scSeeds(img, book, facs, fw, null, tick); if (more.length > seeds.length) seeds = more; }
  const f = fw / 144, xs = scFill(scGroups([...seeds.map(s => s.x), ...(hint?.xs.map(v => v * img.width) || [])], fw * .3), fw * .85, fw, [-fw * .06, img.width - fw * .94]), ys = scFill(scGroups(seeds.map(s => s.y), fw * .3), fw * 1.15, fw * 1.35, [-fw * .2, img.height - fw * 1.1]), rows = [];
  for (const y of ys) {
    const row = [];
    for (const x of xs) {
      await tick(); row.push(scCell(img, book, facs, x, y, fw));
    }
    scRowFix(img, row, f);
    if (row.some(c => c.sure) || row.filter(c => c.card && c.star.n).length > 1) rows.push(row);
  }
  return { r: fw / img.width, xs: xs.map(v => v / img.width), rows };
}
/* 1枚を読む。いちばん見つけやすい並びを読んだ後、その上と下に、大きさのちがう並びがないかも見る（英雄ホールの「共鳴の手」など） */
async function scPage(img, book, facs, hint, tick = async () => {}) {
  const main = await scGrid(img, book, facs, hint, tick, hint ? SCSIZES.slice(0, 1) : SCSIZES); if (!main || !main.rows.length) return null;
  const fw = main.r * img.width, ys = main.rows.map(r => r[0].y), W = img.width * 4; let side = hint?.side;
  for (const [a, b] of [[0, ys[0] - fw * .15], [ys.at(-1) + fw * 1.35, img.height]].map(p => p.map(v => Math.max(0, Math.round(v))))) {
    if (b - a < fw * 1.4 || hint && !side) continue;
    const part = await scGrid({ data: img.data.subarray(a * W, b * W), width: img.width, height: b - a }, book, facs, side, tick, side ? [] : [1.22, 1.42, .82, .7].map(m => m * main.r).filter(r => r > .09 && r < .3));
    if (part?.rows.length) { for (const c of part.rows.flat()) { c.y += a; if (c.at) c.at = { ...c.at, y: c.at.y + a }; } main.rows.push(...part.rows); side = part; break; }
  }
  main.side = side; return main;
}
/* 編成が1列に並んだ画面（突破した記録、挑戦の履歴、保存した編成など）を読む。いちばん多く当たった段だけを切り出して読むので、マップの上の丸い顔には引かれない */
const SCTEAM = [.096, .104, .12, .087, .135, .15, .078];
async function scTeam(img, book, facs, tick = async () => {}) {
  for (const r of SCTEAM) {
    const fw = r * img.width, seeds = await scSeeds(img, book, facs, fw, null, tick, 220), rows = [];
    for (const s of seeds.sort((a, b) => a.y - b.y)) { const g = rows.find(g => Math.abs(g[0].y - s.y) < fw * .1); if (g) g.push(s); else rows.push([s]); }
    const row = rows.filter(g => new Set(g.map(s => s.h)).size > 1 && g.some(a => g.some(b => { const d = Math.abs(a.x - b.x) / fw / .943, n = Math.round(d); return n && Math.abs(d - n) < .12; }))).sort((a, b) => b.length - a.length || a[0].y - b[0].y)[0]; if (!row) continue;
    const a = Math.max(0, Math.round(row[0].y - fw * .3)), b = Math.min(img.height, Math.round(row[0].y + fw * 1.45)), W = img.width * 4;
    const part = await scGrid({ data: img.data.subarray(a * W, b * W), width: img.width, height: b - a }, book, facs, null, tick, [r]), got = part?.rows.sort((x, y) => y.filter(c => c.card).length - x.filter(c => c.card).length)[0]; if (!got) continue;
    for (const c of got) { c.y += a; if (c.at) c.at = { ...c.at, y: c.at.y + a }; }
    /* 続いて並んだカードだけ。いちばん長く続くところを取る */
    let best = [], run = []; for (const c of [...got, { card: false }]) { if (c.card) run.push(c); else { if (run.length > best.length) best = run; run = []; } }
    if (best.length > 1) return best.slice(0, 6);
  }
  return null;
}
/* 戦った結果の画面（味方と敵の与えたダメージなどの表）を読む。左上の「味方」と「敵」の札で位置と大きさを決め、行の間の細い線で、上の表の行を数える */
function scTabs(img) {
  const { data: d, width: w, height: h } = img, step = Math.max(2, Math.round(w / 220)), on = (x, y) => { const i = (y * w + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2]; return r > 190 && g > 105 && g < 175 && b < 135 ? 1 : b > 165 && r < 160 && g > 115 && b > r + 35 ? 2 : 0; }, runs = [], tabs = [];
  for (let x = 0; x < w * .5; x += step) for (let y = 0, a = 0, k = 0; y <= h; y++) { const c = y < h ? on(x, y) : 0; if (c === k) continue; const n = y - a; if (k && n > w * .03 && n < w * .1) runs.push({ x, a, n, k }); a = y; k = c; }
  for (const r of runs) { const t = tabs.find(t => t.k === r.k && r.x - t.end <= step && Math.abs(r.a - t.a) < 6 && Math.abs(r.n - t.n) < 7); if (t) { t.end = r.x; t.a = Math.min(t.a, r.a); t.n = Math.max(t.n, r.n); } else tabs.push({ ...r, end: r.x }); }
  const good = tabs.filter(t => t.end - t.x > t.n * .15).sort((a, b) => a.a - b.a);
  for (const t of good) while (t.x > 0 && on(t.x - 1, t.a + Math.round(t.n * .9)) === t.k) t.x--;
  for (const t of good) { const u = good.find(u => u.k !== t.k && u.a > t.a + t.n * 3 && Math.abs(u.x - t.x) < t.n * .3 && Math.abs(u.n - t.n) < t.n * .12); if (u) return { x: Math.min(t.x, u.x), y: t.a, to: u.a, s: (t.n + u.n) / 163 }; }
  return null;
}
/* 表の行の間の線。見つかった行の間かくから、大きさ（t.s）も合わせる */
function scSeps(img, t) {
  const { data: d, width: w } = img; let s = t.s; const a = Math.round(t.y + 86 * s), b = Math.round(t.to - 24 * s), line = (y, u, v) => { let n = 0, m = 0; for (let x = Math.round(t.x + u * s); x < t.x + v * s && x < w; x++, n++) { const i = (y * w + x) * 4; m += d[i] + d[i + 1] + d[i + 2]; } return m / n / 3; };
  const p = []; for (let y = a; y < b; y++) p.push(Math.min(line(y, 474, 526), line(y, 844, 899)));
  const g = Math.round(6 * s), sep = []; for (let i = g; i < p.length - g; i++) if (p[i] - Math.max(p[i - g], p[i + g]) > 15 && p[i] >= Math.max(...p.slice(i - g, i + g + 1)) && !(sep.length && a + i - sep.at(-1) < 40 * s)) sep.push(a + i);
  const gaps = sep.slice(1).map((y, i) => y - sep[i]).filter(v => Math.abs(v / 110.7 / s - 1) < .08); if (gaps.length) t.s = gaps.reduce((n, v) => n + v, 0) / gaps.length / 110.7;   // 行の間かくのほうが、札より正確
  return sep;
}
/* foe なら、下の「敵」の表を読む。表の高さは上と同じ。大きさは、行の多い「味方」の表で先に合わせる */
async function scResult(img, book, facs, tick = async () => {}, foe = false) {
  const t = scTabs(img); if (!t) return null;
  const { data: d, width: w } = img; let sep = scSeps(img, t);
  if (foe) { Object.assign(t, { y: t.to, to: Math.min(img.height, 2 * t.to - t.y), up: t.y }); sep = scSeps(img, t); }
  if (!sep.length && !foe) return null;
  const s = t.s, mid = (sep.length ? [...sep.map(y => y - 59 * s), sep.at(-1) + 52 * s] : [t.y + 150 * s]).filter(y => y - 52 * s > t.y + 80 * s && y + 48 * s < t.to - 24 * s), out = [];   // 1体だけの表には線がない
  for (const y of mid) {
    /* 幻霊や楔の行は、地に色が付いている */
    const c = [0, 0, 0]; for (let x = 480; x < 520; x += 4) { const i = (Math.round(y - 32 * s) * w + Math.round(t.x + x * s)) * 4; for (let k = 0; k < 3; k++) c[k] += d[i + k] / 10; } if (Math.max(...c) - Math.min(...c) > 40) continue;   // 後ろの絵が透けて、30くらいまでは色が付く
    await tick(); const one = scCell(img, book, facs, t.x + SCROW.x * s, y + SCROW.y * s, SCROW.fw * s, true);
    if (y > t.to - 90 * s) one.rank = { ...one.rank, k: null, guess: null, sure: false };   // 6行目は枠の下が隠れて、ランクが分からない
    if (one.list[0].s > .5 || foe && one.star.n && one.rank.k !== null) { one.card = true; out.push(one); }   // 敵は、知らない顔でも枠と星が見えれば「だれ？」で残す
  }
  return out.length ? { row: out, tabs: t } : null;
}
/* 敵の表の下にある「1 2 3」の札から、何戦目の結果かを読む。{ n: 全部の数, no: 緑の輪が付いた番号 }。1戦だけの画面にはない */
function scRound(img, t) {
  const { data: d, width: w, height: h } = img, s = t.s, cream = i => d[i] > 236 && d[i + 1] > 222 && d[i + 2] > 205, rows = [];
  for (let y = Math.round(t.to - 10 * s); y < Math.min(h, t.to + 320 * s); y += 2) {
    let a = -1, b = -1, n = 0; for (let x = Math.round(w * .12); x < w * .88; x++) if (cream((y * w + x) * 4)) { if (a < 0) a = x; b = x; n++; }
    if (a >= 0 && Math.abs(a + b - w) < 16 * s && n > (b - a) * .55 && b - a > 150 * s) rows.push({ y, a, b });
  }
  if (rows.length < 20 * s) return null;
  const a = Math.min(...rows.map(r => r.a)), b = Math.max(...rows.map(r => r.b)), y = (rows[0].y + rows.at(-1).y) / 2, n = Math.round((b - a - 15 * s) / 113 / s); if (n < 2 || n > 5) return null;
  const green = Array.from({ length: n }, (_, k) => { const cx = w / 2 + (k - (n - 1) / 2) * 113 * s; let c = 0; for (let v = -60 * s; v <= 60 * s; v += 2) for (let u = -56 * s; u <= 56 * s; u += 2) { const q = Math.hypot(u, v); if (q < 34 * s || q > 54 * s) continue; const i = (Math.round(y + v) * w + Math.round(cx + u)) * 4; if (d[i + 1] > d[i] + 22 && d[i + 1] > d[i + 2] + 22) c++; } return c; }), best = green.indexOf(Math.max(...green));
  return { n, no: green[best] > 60 * s * s && green[best] > 2 * Math.max(0, ...green.filter((_, k) => k !== best)) ? best + 1 : 0 };
}
/* 結果の画面の小さなカードは、顔が大きめで、星と枠が小さめ。それぞれの大きさに合わせて読む */
function scSmall(img, x, y, fw) {
  const u = fw / 83, cx = x + 41.5 * u, cy = y + 45.5 * u; let star = scStars(img, cx - 72 * .505 * u, cy - 48 * u, .505 * u);
  if (star.k === 'rainbow') { if (star.n > 3) star = { ...star, n: 6 }; }   // 虹は両端がにじんで、数だけ少なく見えることがある
  else if (star.far + star.n * 4 > 21 || (star.k === 'purple' || star.k === 'red') && star.n < 6) star = { ...star, n: 0 };   // にじんだ虹の星は、白や紫に見える。合い方が悪ければ、武器は決めない
  const f = .55 * u, rx = cx - (72 * .55 + 1) * u, ry = cy - 42 * u;
  let rank = scRankNear(img, rx, ry, f, star.n);
  /* P3までは、下の飾りの色で決まる。上下のカードの飾りがはみ出して写るので、広くは見ない */
  if (rank.k !== null && rank.k < 4) {
    const m = scHues(img, rx, ry, f, 60, 168, 82, 178), e = scHues(img, rx, ry, f, 26, 168, 56, 178), any = m.gold + m.red + m.bronze, k = m.purple > .15 ? 1 : e.gold > .17 || m.gold > .75 ? 2 : e.red > .045 && m.red > .12 ? 3 : any < .45 || e.gold < .12 && e.red < .03 ? 0 : null;
    rank = { ...rank, k, guess: null, sure: k > 0 || k === 0 && any < .35 };
  }
  return [star, rank];
}
const SCROW = { fw: 83, x: 42, y: -45.5 };   // 結果の画面の、顔の絵の幅と位置
/* 残響の円の中の色を、見本と比べる。sets は見る場所の組。1つの組の中では、いちばん良く合った場所を取る */
function scArtAt(img, looks, r, sets) {
  const N = 10, on = []; for (let i = 0; i < N * N; i++) if (Math.hypot(i % N - 4.5, Math.floor(i / N) - 4.5) < 4.9) on.push(i);
  const vec = at => { const m = [0, 0, 0], v = []; for (const i of on) for (let c = 0; c < 3; c++) m[c] += at(i, c) / on.length; let e = 0; for (const i of on) for (let c = 0; c < 3; c++) { const x = at(i, c) - m[c]; v.push(x); e += x * x; } e = Math.sqrt(e) || 1; return v.map(x => x / e); };
  const T = Object.entries(looks).map(([a, s]) => { const b = atob(s); return [a, vec((i, c) => b.charCodeAt(i * 3 + c))]; });
  for (const spots of sets) {
    const best = {};
    for (const [x, y] of spots) {
      if (x < r) continue; const s = scShrink(img, N, N, x - r, y - r, x + r, y + r), v = vec((i, c) => s[i * 4 + c]);
      for (const [a, t] of T) { let d = 0; for (let k = 0; k < v.length; k++) d += v[k] * t[k]; if (d > (best[a] ?? -1)) best[a] = d; }
    }
    const [a, b] = Object.entries(best).sort((p, q) => q[1] - p[1]); if (a && a[1] > .68 && a[1] - b[1] > .1) return a[0];
  }
  return '';
}
const scAround = (x, y, dx, dy, step) => { const out = []; for (let a = -dx; a <= dx + .01; a += step) for (let b = -dy; b <= dy + .01; b += step) out.push([x + a, y + b]); return out; };
/* 1枚目のカードの左にある残響の札を見分ける。先頭のカードを読み落としていることもあるので、1枚分左も見る */
const scArt = (img, first, looks) => { const { x, y, fw } = first; return scArtAt(img, looks, .215 * fw, [0, .943].map(back => scAround(x - (.63 + back) * fw, y + .605 * fw, .2 * fw, .065 * fw, .03 * fw))); };
/* 結果の画面では、自分の名前の下にある */
const scBannerArt = (img, t, looks) => scArtAt(img, looks, 22 * t.s, [scAround(t.x + (t.up ? 1030 : 237) * t.s, (t.up || t.y) - 77 * t.s, 8 * t.s, 8 * t.s, 2 * t.s)]);   // 敵の分は右側
/* 結果の画面の題から、ステージの番号と種類を読む。{ no, kind }。読めなければ空 */
function scTitle(img, t) {
  const { data: d, width: w } = img, s = t.s, y0 = Math.round(t.y - 300 * s), H = Math.round(70 * s), out = { no: '', kind: '' }; if (y0 < 0) return out;
  const g = new Float32Array(w * H), low = (x, y) => { const i = ((y0 + y) * w + x) * 4; return Math.min(d[i], d[i + 1], d[i + 2]); };
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) g[y * w + x] = low(x, y);
  const all = Float32Array.from(g).sort(), dark = all[Math.floor(all.length * .5)], light = all[Math.floor(all.length * .985)]; if (light - dark < 50) return out;
  const cut = (dark + light) / 2, parts = [];
  for (let x = 0, a = -1; x <= w; x++) {   // 縦に切れ目のある所で分ける
    let on = false; if (x < w) for (let y = 0; y < H && !on; y++) on = g[y * w + x] > cut;
    if (on && a < 0) a = x; else if (!on && a >= 0) { let u = H, v = 0; for (let y = 0; y < H; y++) for (let q = a; q < x; q++) if (g[y * w + q] > cut) { u = Math.min(u, y); v = Math.max(v, y + 1); } parts.push({ a, b: x, u, v }); a = -1; }
  }
  const T = Uint8Array.from(atob(SCDIGITS), c => c.charCodeAt(0)), same = (p, q, n, m) => { let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += p[i] * q[m + i]; b += p[i] ** 2; c += q[m + i] ** 2; } return a / Math.sqrt(b * c || 1); };
  const digit = p => {
    const h = p.v - p.u, r = (p.b - p.a) / h; if (h < 46 * s || h > 62 * s || r < .3 || r > .8) return -1;
    const px = scShrink(img, 10, 14, p.a, y0 + p.u, p.b, y0 + p.v), v = Array.from({ length: 140 }, (_, i) => Math.max(0, Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) - dark)), l = Array.from({ length: 10 }, (_, k) => [same(v, T, 140, k * 140), k]).sort((a, b) => b[0] - a[0]);
    return l[0][0] > .9 && l[0][0] - l[1][0] > .02 ? l[0][1] : -1;
  };
  /* 題のいちばん右に続いた数字 */
  let run = [], last = null;
  for (const p of parts) { const n = digit(p); if (n < 0) { if (p.v - p.u > 40 * s && run.length) run = []; last = null; continue; } if (last && p.a - last.b > 20 * s) run = []; run.push(n); last = p; }
  if (run.length && run.length < 5 && run[0]) out.no = run.join('');
  /* 題の言葉。4画素ずつの粗さで、2画素ずつずらして重ねる */
  const c = 4 * s, R = 15, W = Math.floor(w / c) - 1, maps = []; for (const oy of [0, 2, 4, 6, 8]) for (const ox of [0, 2]) { const m = scShrink({ data: d.subarray(y0 * w * 4, (y0 + H) * w * 4), width: w, height: H }, W, R, ox * s, oy * s, ox * s + W * c, oy * s + R * c); maps.push(Float32Array.from({ length: W * R }, (_, i) => Math.min(m[i * 4], m[i * 4 + 1], m[i * 4 + 2]))); }
  const has = ([n, text]) => {
    const t = Uint8Array.from(atob(text), c => c.charCodeAt(0)), mt = t.reduce((a, v) => a + v, 0) / t.length, st = Math.sqrt(t.reduce((a, v) => a + (v - mt) ** 2, 0)); let best = 0;
    for (const m of maps) for (let x = 0; x + n <= W; x++) { let a = 0, b = 0, e = 0; for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const v = m[j * W + x + i]; a += v; b += v * v; e += v * (t[j * n + i] - mt); } const z = Math.sqrt(b - a * a / (n * R)) * st; if (z) best = Math.max(best, e / z); }
    return best;
  };
  const v = has(SCWORDS.v), g2 = has(SCWORDS.stage); out.kind = v > .7 ? 'v' : g2 > .7 ? 'n' : '';
  return out;
}
/* ==== ここから画面 ==== */
const SKINS = PRE + '.skins', scSame = (a, b) => a.v.reduce((n, v, i) => n + v * b.v[i], 0);
/* 自分で名前を直した顔。衣装ちがいなどを次から読めるように、小さな顔だけをこの端末に覚える */
const cleanSkins = a => (Array.isArray(a) ? a : []).filter(x => x && okHero(x.h) && typeof x.u === 'string' && x.u.length < 2e4 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(x.u)).slice(-60);
const readSkins = () => { try { return cleanSkins(JSON.parse(localStorage.getItem(SKINS) || '[]')); } catch { return []; } };
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
let scPics = null;
async function scFaces() {
  if (!scPics) {
    const one = async (h, u) => { const im = new Image(); im.src = u; await im.decode(); const g = canvasOf(144, 165).getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 144, 165); return [h, g.getImageData(0, 0, 144, 165)]; };
    const all = [...ALLHEROES().filter(picOf).map(h => [h, picOf(h)]), ...readSkins().map(x => [x.h, x.u])];
    const got = (await Promise.all(all.map(([h, u]) => one(h, u).catch(() => null)))).filter(Boolean);
    if (got.length < all.length * .7) throw new Error('faces');   // 電波がなくて顔が足りない
    for (const h of ALLHEROES()) if (LOOKS[h]) got.push([h, scLook(LOOKS[h])]);
    scPics = { ids: got.map(g => g[0]), pics: got.map(g => g[1]) };
  }
  const kept = {}; return { ids: scPics.ids, at: (tw, th) => kept[tw + '_' + th] ||= scPics.pics.map(p => scTable(p, tw, th)) };
}
/* 読んだカード1枚分。k と e は育成と同じ数。ask は、人に確かめてもらうところ */
function scCard(c, cv) {
  const f = c.fw / 144, pic = canvasOf(120, 173), W = 146 * f, H = 210 * f; pic.getContext('2d').drawImage(cv, c.x - f, c.y - 25 * f, W, H, 0, 0, 120, 173);
  const face = canvasOf(72, 83), b = c.at || c; face.getContext('2d').drawImage(cv, b.x, b.y, b.fw, b.fw * 165 / 144, 0, 0, 72, 83);
  const g = canvasOf(144, 165).getContext('2d', { willReadFrequently: true }); g.drawImage(cv, c.x, c.y, c.fw, c.fw * 165 / 144, 0, 0, 144, 165);
  const gold = c.star.k === 'gold', stars = c.star.n, k = c.rank.k ?? (stars ? null : c.rank.guess);
  return { cut: c.cut, h: c.sure ? c.list[0].h : '', list: c.list.filter(x => x.h), sure: c.sure, fac: c.fac[0] || '', k, e: !stars ? null : c.star.k === 'rainbow' ? 29 : c.star.k === 'red' ? 28 : gold || c.star.k === 'purple' ? 26 : (stars - 1) * 5, gold, sig: c.rank.sig, odd: c.rank.k === null,
    ask: { hero: !c.sure, rank: !c.rank.sure || c.cut || stars > 0 && scDoubt(c.star) || !stars && k >= -2 }, img: pic.toDataURL('image/jpeg', .8), face: face.toDataURL('image/jpeg', .8), tab: scTable(g.getImageData(0, 0, 144, 165), 16, 14) };
}
/* 何枚かに写った同じ英雄を1体にまとめる。はっきり読めたほうを残す */
function scMerge(list) {
  const out = [], score = c => !c.ask.hero * 4 + !c.ask.rank * 2 + (c.e !== null);
  for (const c of list) {
    const i = out.findIndex(o => c.h && o.h === c.h || (!c.h || !o.h) && scSame(c.tab, o.tab) > .9); if (i < 0) { out.push(c); continue; }
    const [a, b] = score(c) > score(out[i]) ? [c, out[i]] : [out[i], c];
    if (!a.ask.rank && !b.ask.rank && a.k !== b.k) a.ask.rank = true;   // 2枚で読みがちがう
    out[i] = { ...a, h: a.h || b.h };
  }
  /* 名前がはっきりしないカードからは、ほかで見つかった英雄を候補から外す */
  const taken = new Set(out.filter(c => !c.ask.hero).map(c => c.h));
  for (const c of out) if (c.ask.hero) {
    c.list = c.list.filter(x => !taken.has(x.h)); const [a, b] = c.list;
    if (a && a.s > .55 && a.s - (b?.s || 0) > .08) c.h = a.h;
    if (a && a.s > .7 && a.s - (b?.s || 0) > .2) c.ask.hero = false;   // 似た英雄がほかのカードで決まり、残りとはっきり差がついた
  }
  return out;
}
/* 知らない枠を、同じ見た目どうしにまとめる */
function scKinds(cards) {
  const kinds = [];
  for (const c of cards) if (c.odd) { const g = kinds.find(g => g[0].k === c.k && g[0].sig.reduce((n, v, i) => n + Math.abs(v - c.sig[i]), 0) / c.sig.length < 22); if (g) g.push(c); else kinds.push([c]); }
  return kinds.filter(g => g.length > 1);   // 1体だけなら、ふつうの確認に並べる
}

const scanSheet = () => open(L('スクショで登録', 'Add from screenshots'), () => `<div class="box eg always"><div class="in">${egFigs('hall')}</div></div>
  <ol class="how">${[['menu', L('ゲームの「英雄ホール」を開く', 'Open your hero list in the game')], ['camera', L('上から下まで、何枚かに分けて撮る', 'Take several screenshots, top to bottom')], ['tap', L('まとめて選ぶ。重なって写っても大丈夫', 'Choose them all. Overlaps are fine')]].map(([i, t], n) => `<li>${svg(i, 26)}<span><b class="num">${n + 1}</b> ${t}</span></li>`).join('')}</ol>
  <button type="button" class="btn main go" data-a="scanpick">${svg('camera', 22)}${L('スクショを選ぶ', 'Choose screenshots')}</button>
  <input type="file" id="scanfile" accept="image/*" multiple hidden>
  <p class="muted small">${L('画像はこの端末の中だけで読み、どこにも送りません。', 'The images are read on this device only and never sent.')}</p>`, { help: 'scan' });

const scRankOf = k => k === null ? '' : k > 0 ? 'p' : k;
/* ランクと武器の選び口。id は srank などの後ろに付ける番号 */
const scRadios = (id, k, e, name, gear = true) => `${radios(`srank:${id}`, `${name} ${L('のランク', 'rank')}`, PICKS.slice(1), scRankOf(k))}
  ${k > 0 ? `<div class="more"><b>P</b>${radios(`spara:${id}`, `${name} P`, [1, 2, 3, 4].map(x => [x, x]), k)}</div>` : ''}
  ${gear && k !== null && k >= -2 ? `<div class="more"><b>${L('武器', 'EX')}</b>${radios(`sgear:${id}`, `${name} ${L('武器の+', 'weapon level')}`, [0, 5, 10, 15, 20, 25].map(x => [x, '+' + x]), e > 25 ? 25 : e)}</div>${e >= 25 ? `<div class="more"><b>${L('精錬', 'Refine')}</b>${radios(`sfine:${id}`, `${name} ${L('精錬', 'refine')}`, [0, 1, 2, 3, 4].map(x => [25 + x, x]), e)}</div>` : ''}` : ''}`;
const scGrow = c => c.k === null ? '' : `${RANKNAME[c.k]}${c.k < -2 || c.e === null ? c.cut ? L(' +？', ' +?') : '' : c.e > 25 ? ` ${L('精錬', 'R')}${c.gold && !c.fixed ? L('1〜3', '1-3') : c.e - 25}` : ` +${c.e}`}`;
const scAsks = c => c.ask.hero || c.ask.rank || !c.h || c.k === null;
/* 反映したときの育成。画面に出ていないもの（アクセサリ、読めなかった武器、精錬1〜3のどれか）は、今の入力を残す */
function scNew(c) {
  const old = db.roster[c.h], k = c.k;
  const e = k < -2 ? null : c.e === null ? old?.e ?? null : c.gold && !c.fixed && old?.e > 25 && old.e < 29 ? old.e : c.e;
  return { k, e, c: old?.c ?? null };
}
const scSameGrow = (a, b) => !!a && a.k === b.k && (a.e ?? null) === (b.e ?? null);
function scTile(c, i, v) {
  const old = db.roster[c.h], now = !v.foe2 && c.h && c.k !== null && scNew(c), tag = !now ? '' : !old || old.k === NONE ? L('新規', 'New') : scSameGrow(old, now) ? '' : `${RANKNAME[old.k]}${old.e > 25 ? ` ${L('精錬', 'R')}${old.e - 25}` : old.e ? ` +${old.e}` : ''} →`;
  return `<button type="button" class="got${(v.foe2 ? foeUnsure(c) : scAsks(c)) ? ' ask1' : ''}" data-a="scanopen" data-v="${i}" aria-expanded="${v.on === i}"><img src="${c.img}" alt=""><b>${c.h ? nameHTML(shortName(c.h)) : L('だれ？', 'Who?')}</b><span class="num">${tag ? `<small>${tag}</small> ` : ''}${scGrow(c) || L('ランク？', 'Rank?')}</span></button>${v.on === i ? scEdit(c, i) : ''}`;
}
function scEdit(c, i) {
  const near = [...new Set([c.h, ...c.list.map(x => x.h)])].filter(Boolean).slice(0, 6), name = c.h ? heroName(c.h) : L('この英雄', 'This hero');
  return `<div class="fix"><div class="row"><img src="${c.img}" alt="${L('スクショのカード', 'Card in the screenshot')}"><div class="grow"><b>${c.h ? esc(heroName(c.h)) : L('英雄を選択', 'Choose the hero')}</b>
      <div class="offs">${near.map(h => `<button type="button" class="chip pick" data-a="scanhero" data-v="${i}|${esc(h)}" aria-pressed="${c.h === h}">${medal(h)}${nameHTML(shortName(h))}</button>`).join('')}</div>
      <select data-scan="${i}" aria-label="${L('ほかの英雄', 'More heroes')}"><option value="">${L('ほかの英雄', 'More heroes')}</option>${Object.keys(HEROES).map(f => `<optgroup label="${esc(facName(f))}">${ALLHEROES().filter(h => facOf(h) === f).map(h => `<option value="${esc(h)}">${esc(heroName(h))}</option>`).join('')}</optgroup>`).join('')}</select></div></div>
    ${scRadios(i, c.k, c.gold && !c.fixed ? null : c.e, name)}${c.gold && !c.fixed ? `<div class="more"><b>${L('精錬', 'Refine')}</b>${radios(`sfine:${i}`, `${name} ${L('精錬', 'refine')}`, [1, 2, 3].map(x => [25 + x, x]), '')}</div>` : ''}
    <div class="two"><button type="button" class="btn" data-a="scandrop" data-v="${i}">${svg('trash', 18)}${L('入れない', 'Leave out')}</button><button type="button" class="btn main" data-a="scanok" data-v="${i}">${svg('check', 18)}OK</button></div></div>`;
}
function drawScan(v) {
  if (v.busy) return `<div class="busy" role="status"><p>${L(`${v.at} / ${v.n}枚目を読んでいます`, `Reading ${v.at} of ${v.n}`)}</p><div class="prog"><i id="scanbar" style="width:0"></i></div><p class="muted small">${L('この画面のままお待ちください', 'Please keep this screen open')}</p></div>`;
  const on = v.cards.map((c, i) => [c, i]).filter(([c]) => !c.out), ask = on.filter(([c]) => scAsks(c) && !v.kinds.some(g => g.k === undefined && g.includes(c))), fine = on.filter(([c]) => !scAsks(c));
  const ready = fine.map(([c]) => c), clash = ready.filter(c => db.roster[c.h] && db.roster[c.h].k !== NONE && !scSameGrow(db.roster[c.h], scNew(c))), fresh = ready.filter(c => !db.roster[c.h] || db.roster[c.h].k === NONE), kinds = v.kinds.filter(g => g.k === undefined);
  const grid = list => `<div class="gots">${list.map(([c, i]) => scTile(c, i, v)).join('')}</div>`;
  return `<p class="found"><b class="num">${on.length}</b>${L('体を読みました', on.length === 1 ? ' hero read' : ' heroes read')}${ask.length + kinds.length ? `<span>${L(`確認 ${ask.length + kinds.length}`, `${ask.length + kinds.length} to check`)}</span>` : ''}</p>
    ${v.miss ? `<p class="notice">${L(`${v.miss}枚は、英雄の一覧が見つかりませんでした。`, `No hero list was found in ${v.miss} of the images.`)}</p>` : ''}
    ${kinds.map((g, n) => `<section class="ask"><b>${L(`この枠のランクは？（${g.length}体）`, `Which rank is this frame? (${g.length})`)}</b><div class="kinds">${g.slice(0, 5).map(c => `<img src="${c.img}" alt="${c.h ? esc(heroName(c.h)) : ''}">`).join('')}</div>${radios(`skind:${v.kinds.indexOf(g)}`, L('この枠のランク', 'Rank of this frame'), PICKS.slice(1), scRankOf(g[0].k))}<button type="button" class="btn" data-a="scankind" data-v="${v.kinds.indexOf(g)}"${g[0].k === null ? ' disabled' : ''}>${svg('check', 18)}${L('このランクにする', 'Use this rank')}</button></section>`).join('')}
    ${ask.length ? `<section class="ask"><b>${L('タップして確認', 'Tap to check')}</b>${grid(ask)}</section>` : ''}
    ${fine.length ? grid(fine) : ''}
    <div class="stick">${ready.length ? clash.length ? `<button type="button" class="btn main" data-a="scanput" data-v="all">${L(`読んだ内容に替える（${clash.length + fresh.length}体）`, `Use what was read (${clash.length + fresh.length})`)}</button><button type="button" class="btn" data-a="scanput" data-v="new">${fresh.length ? L(`今の入力を残し、ない英雄だけ足す（${fresh.length}体）`, `Keep mine, add the missing (${fresh.length})`) : L('今の入力のままにする', 'Keep mine')}</button>`
      : fresh.length ? `<button type="button" class="btn main" data-a="scanput" data-v="all">${L(`${fresh.length}体を登録`, `Add ${fresh.length} heroes`)}</button>` : `<button type="button" class="btn main" data-a="close">${L('今の入力と同じです', 'Same as what you have')}</button>` : ''}</div>`;
}
async function startScan(files) {
  const n = files.length; open(L('スクショで登録', 'Add from screenshots'), drawScan, { busy: true, at: 1, n, help: 'scan' }, 'full');
  const mine = view, stop = () => { if (view !== mine) throw new Error('closed'); }, got = []; let miss = 0, hint = null, last = performance.now(), step = 0;
  try {
    const book = await scFaces(), facs = Object.fromEntries(book.ids.map(h => [h, facOf(h)])); stop();
    for (let i = 0; i < n; i++) {
      mine.at = i + 1; drawSheet(); step = 0;
      const tick = async () => { step++; if (performance.now() - last < 60) return; const b = $('#scanbar'); if (b) b.style.width = `${(i + 1 - 1 / (1 + step / 260)) / n * 100}%`; await new Promise(r => setTimeout(r)); last = performance.now(); stop(); };
      let page = null, cv = null;
      try { const im = await createImageBitmap(files[i]), k = Math.min(1, 1320 / im.width); cv = canvasOf(Math.round(im.width * k), Math.round(im.height * k)); const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, cv.width, cv.height); im.close(); page = g.getImageData(0, 0, cv.width, cv.height); } catch { /* 読めない画像 */ }
      const px = page; page = px && (await scPage(px, book, facs, hint, tick) || (hint && !miss ? await scPage(px, book, facs, null, tick) : null)); stop();   // 大きさのちがう画面が混ざったとき
      if (!page || !page.rows.length) { miss++; continue; }
      hint = page; for (const c of page.rows.flat()) if (c.card) got.push(scCard(c, cv));
    }
  } catch (e) { if (view !== mine) return; scanSheet(); return toast(L('読み取りが止まりました。もう一度お試しください', 'Reading stopped. Please try again')); }
  if (!got.length) { scanSheet(); return toast(L('英雄の一覧が見つかりませんでした。カードが並んだ画面を、切り抜かずに使ってください', 'No hero list found. Use uncropped screens showing the hero cards')); }
  const cards = scMerge(got); Object.assign(mine, { busy: false, cards, kinds: scKinds(cards), miss, on: -1 }); drawSheet(); sheet.scrollTop = 0;
}
/* 人が名前を選んだ顔を、次から読めるように覚える */
function scLearn(cards) {
  const learn = cards.filter(c => !c.out && c.named && c.h);
  if (learn.length) try { localStorage.setItem(SKINS, JSON.stringify(cleanSkins([...readSkins(), ...learn.map(c => ({ h: c.h, u: c.face }))]))); scPics = null; } catch { /* 空きがなければ覚えない */ }
}
let scBack = null;   // 反映する前の育成。直後だけ戻せる
Object.assign(autoAct, {
  scan: scanSheet, scanpick: () => $('#scanfile').click(),
  scanopen: i => { view.on = view.on === +i ? -1 : +i; drawKeep(); },
  scanhero: v => { const [i, h] = v.split('|'); scName(+i, h); },
  scandrop: i => { const c = view.cards[+i]; c.out = true; view.on = -1; drawKeep(); },
  scanok: i => { const c = view.cards[+i]; if (!c.h) return toast(L('英雄を選んでください', 'Please choose the hero')); if (c.k === null && !view.foe2) return toast(L('ランクを選んでください', 'Please choose the rank')); c.ask = { hero: false, rank: false }; view.on = -1; drawKeep(); },
  scankind: n => { const g = view.kinds[+n]; g.k = g[0].k; for (const c of g) { c.k = g.k; c.ask.rank = false; } drawKeep(); },
  scanput: how => {
    const list = view.cards.filter(c => !c.out && !scAsks(c) && (how === 'all' || !db.roster[c.h] || db.roster[c.h].k === NONE)), left = view.cards.filter(c => !c.out && scAsks(c)).length;
    if (left && !confirm(L(`確認していない${left}体は入りません。このまま進めますか？`, `${left} unchecked heroes will be left out. Continue?`))) return;
    if (!list.length) return close();
    scBack = JSON.stringify([db.roster, db.rosterAt]);
    for (const c of list) { const r = scNew(c); setHero(c.h, r.k, r.e, r.c); }
    scLearn(view.cards);
    result = null; if (!store()) { [db.roster, db.rosterAt] = JSON.parse(scBack); return; }
    navigator.storage?.persist?.().catch(() => {}); close(); toast(L(`${list.length}体の育成を入れました`, `${list.length} heroes added`), 'scanback');
  },
  scanback: () => { if (!scBack) return; [db.roster, db.rosterAt] = JSON.parse(scBack); scBack = null; result = null; store(); render(); $('#toast').classList.remove('on'); },
});
/* 名前を決める。同じ英雄が別のカードにあれば、そちらを聞き直す */
function scName(i, h) {
  const c = view.cards[i]; for (const o of view.cards) if (o !== c && o.shot === c.shot && o.h === h) { o.h = ''; o.ask.hero = true; }
  c.h = h; c.named = c.list[0]?.h !== h || !c.sure; c.ask.hero = false; drawKeep();
}
document.addEventListener('change', e => {
  const t = e.target; if (t.id === 'scanfile') { if (t.files.length) startScan([...t.files]); return; }
  if (t.dataset?.scan && t.value) return scName(+t.dataset.scan, t.value);
  const [kind, i] = (t.type === 'radio' ? t.name : '').split(':'); if (!['srank', 'spara', 'sgear', 'sfine', 'skind'].includes(kind)) return;
  if (kind === 'skind') { const g = view.kinds[+i]; for (const c of g) c.k = t.value === 'p' ? 1 : +t.value; return drawKeep(); }
  const c = view.cards[+i];
  if (kind === 'srank') c.k = t.value === 'p' ? c.k > 0 ? c.k : 1 : +t.value; else if (kind === 'spara') c.k = +t.value; else { c.e = +t.value; c.fixed = true; }
  if (kind === 'srank' || kind === 'spara') { c.ask.rank = false; for (const g of view.kinds) { const n = g.indexOf(c); if (n >= 0) g.splice(n, 1); } view.kinds = view.kinds.filter(g => g.length); c.odd = false; }
  drawKeep();
});
