/* 「戦闘」を押す前の配置画面のスクリーンショットを、この端末の中だけで読む。画像はどこにも送らず、保存もしない。
   英雄の頭の上の「Lv.」の札を探し、札の左の印から勢力を見分ける。英雄の名前は人が選び、
   選んだ答えから色の特徴（数字）だけを覚えて、次から候補の順番に使う。 */
'use strict';
const near3 = (d, i, r, g, b, t) => Math.abs(d[i] - r) <= t && Math.abs(d[i + 1] - g) <= t && Math.abs(d[i + 2] - b) <= t;

/* 札の地の色（こげ茶）が横に続き、上に金の縁、下にだいだいの文字がある場所を探す */
function findTags({ data: d, width: W, height: H }) {
  const s = W / 1320, min = Math.round(48 * s), hits = [];
  const at = (x, y) => (y * W + x) * 4, orange = i => d[i] > 170 && d[i] - d[i + 2] > 70 && d[i] > d[i + 1] + 25;
  for (let y = Math.round(H * .14); y < H * .64; y++) {
    let run = 0, gap = 0;
    for (let x = 0; x <= W; x++) {
      if (x < W && near3(d, at(x, y), 68, 53, 49, 14)) { run += gap + 1; gap = 0; continue; }
      if (run && x < W && gap < 2 && near3(d, at(x, y), 68, 53, 49, 30)) { gap++; continue; }   // 圧縮のにじみは少しまたぐ
      if (run >= min) hits.push({ x: x - run - gap, y, w: run });
      run = gap = 0;
    }
  }
  /* 縦に重なる線を1つの札にまとめる */
  const tags = [];
  for (const h of hits) {
    const t = tags.find(t => h.y - t.y1 <= 6 * s && Math.min(t.x + t.w, h.x + h.w) - Math.max(t.x, h.x) > 30 * s);
    if (t) { t.y1 = h.y; if (h.w > t.w) { t.x = h.x; t.w = h.w; } } else tags.push({ x: h.x, y: h.y, y1: h.y, w: h.w });
  }
  const inside = t => tags.some(u => u !== t && u.w > t.w && Math.abs(u.y - t.y) < 24 * s && t.x > u.x && t.x < u.x + u.w);
  /* にじみで2つに切れた札をつなぐ */
  for (const a of tags) for (const b of tags) if (a !== b && a.w && b.w && Math.abs(a.y - b.y) < 6 * s && b.x > a.x && b.x - (a.x + a.w) < 14 * s) { a.w = Math.max(a.w, b.x + b.w - a.x); b.w = 0; }
  return tags.filter(t => t.w && !inside(t)).map(t => ({ ...t, icon: { x: t.x - 16 * s, y: t.y + 17 * s } })).filter(t => {
    if (t.w > 230 * s) return false;
    let text = 0, edge = 0;
    for (let y = t.y; y < Math.min(H, t.y + 40 * s); y++) for (let x = t.x; x < Math.min(W, t.x + 95 * s); x += 2) if (orange(at(x, y))) text++;
    for (let x = t.x + Math.round(4 * s); x < t.x + 56 * s; x += 2) for (let k = 1; k <= 9 * s; k++) { const i = at(x, Math.max(0, t.y - k)); if (d[i] - d[i + 2] > 40 && d[i] > 85) { edge++; break; } }
    return text > 120 * s * s && edge > 16 * s;
  });
}
/* 勢力の印のまん中あたりの色。白、黄、緑、青、紫、赤の割合 */
function markColor({ data: d, width: W, height: H }, t) {
  const s = W / 1320, cx = t.icon.x, cy = t.icon.y, R = 13 * s, n = [0, 0, 0]; let c = 0, white = 0, gold = 0;
  for (let y = Math.round(cy - R); y <= cy + R; y++) for (let x = Math.round(cx - R); x <= cx + R; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H || (x - cx) ** 2 + (y - cy) ** 2 > R * R) continue;
    const i = (y * W + x) * 4, a = d[i], g = d[i + 1], b = d[i + 2]; c++; n[0] += a; n[1] += g; n[2] += b;
    if (Math.min(a, g, b) > 200) white++; if (a > 190 && a - b > 70) gold++;
  }
  return [...n.map(v => v / Math.max(1, c)), 255 * white / Math.max(1, c), 255 * gold / Math.max(1, c)];
}
/* 下の数字は、印のまん中の色を測った値。英雄の一覧の札で測ったものを含む */
const MARKS = { 'セレスチアル': [[243, 209, 143, 75, 155]], 'カタストロフ': [[179, 86, 187, 0, 0]], 'ボイドビジター': [[132, 122, 151, 0, 32], [125, 109, 121, 0, 45]], 'ブライト': [[134, 155, 150, 0, 45], [140, 146, 134, 0, 57]], 'ヴェルディア': [[151, 206, 176, 63, 0]], 'グレイブボーン': [[135, 141, 107, 0, 4]], 'ババリア': [[232, 182, 143, 85, 134]] };
function factionOf(c) {
  const list = Object.entries(MARKS).map(([f, vs]) => ({ f, d: Math.min(...vs.map(v => Math.hypot(...v.map((x, i) => (x - c[i]) * (i > 2 ? .4 : 1))))) })).sort((a, b) => a.d - b.d);
  return list[0].d < 48 && list[1].d - list[0].d > 12 ? list[0].f : '';   // 迷うときは決めつけない
}
/* 札の下の英雄の姿から、色の割合を数字にする（上下2段、各色4段階） */
function lookOf({ data: d, width: W, height: H }, t) {
  const s = W / 1320, v = Array(128).fill(0), cx = t.x + 35 * s, top = t.y + 48 * s;
  for (let k = 0; k < 2; k++) for (let y = top + k * 75 * s; y < top + (k + 1) * 75 * s; y += 2) for (let x = cx - 55 * s; x < cx + 55 * s; x += 2) {
    const X = Math.round(x), Y = Math.round(y); if (X < 0 || X >= W || Y >= H) continue;
    const i = (Y * W + X) * 4; v[k * 64 + (d[i] >> 6) * 16 + (d[i + 1] >> 6) * 4 + (d[i + 2] >> 6)]++;
  }
  const n = v.reduce((a, b) => a + b, 0) || 1; return v.map(x => Math.round(x / n * 999));
}
const lookGap = (a, b) => a.reduce((n, x, i) => n + Math.abs(x - b[i]), 0) / 999;   // 0 が同じ、2 が全くちがう
const cleanLooks = a => (Array.isArray(a) ? a : []).filter(x => x && okHero(x.h) && Array.isArray(x.v) && x.v.length === 128 && x.v.every(Number.isFinite)).slice(-200);

async function readShot(file) {
  const im = await createImageBitmap(file), k = Math.min(1, 1320 / im.width), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
  const id = g.getImageData(0, 0, c.width, c.height), s = c.width / 1320, tags = findTags(id).sort((a, b) => a.y - b.y);
  /* 敵は画面の上、味方は下。間がいちばん空いているところで分ける */
  let cut = c.width * .76, gap = 0;
  for (let i = 1; i < tags.length; i++) { const d = tags[i].y - tags[i - 1].y, mid = (tags[i].y + tags[i - 1].y) / 2; if (d > gap && d > 150 * s && mid > c.width * .6 && mid < c.width * .95) { gap = d; cut = mid; } }
  const crop = t => { const o = document.createElement('canvas'); o.width = 132; o.height = 162; o.getContext('2d').drawImage(c, t.x + 35 * s - 88 * s, t.y - 10 * s, 176 * s, 216 * s, 0, 0, 132, 162); return o.toDataURL('image/jpeg', .85); };
  const foes = tags.filter(t => t.y < cut).sort((a, b) => a.x - b.x).slice(0, 6).map(t => ({ fac: factionOf(markColor(id, t)), look: lookOf(id, t), img: crop(t), h: '', all: false }));
  return { foes, mine: tags.length - foes.length };
}

/* 読み取りの画面 */
function shotRank(x) {
  const fac = h => piece(h === 'Twins' ? 'Elijah' : h).faction, best = {};
  for (const l of db.looks) if (!x.fac || fac(l.h) === x.fac) { const d = lookGap(l.v, x.look); if (d < (best[l.h] ?? .9)) best[l.h] = d; }
  const known = Object.keys(best).sort((a, b) => best[a] - best[b]), rest = [...OFTEN, ...ALLHEROES().filter(h => !OFTEN.includes(h))].filter(h => (!x.fac || fac(h) === x.fac) && !(h in best));
  return { list: [...known, ...rest], sure: known.length && best[known[0]] < .35 ? known[0] : '' };
}
function drawShot(v) {
  if (v.busy) return `<p class="busy" role="status">${L('画像を読んでいます', 'Reading the image')}</p>`;
  return `${v.foes.map((x, i) => { const { list } = shotRank(x), show = x.all ? list : list.slice(0, 6); if (x.h && !show.includes(x.h)) show.unshift(x.h);
      return `<div class="seen"><img src="${x.img}" alt="${L('敵', 'Enemy')} ${i + 1}"><div>${x.fac ? `<p class="small fac">${facMark(x.fac, 16)}${facName(x.fac)}</p>` : ''}<div class="offs">${show.map(h => `<button type="button" class="chip" data-a="shotpick" data-v="${i}|${esc(h)}" aria-pressed="${x.h === h}">${esc(heroName(h))}</button>`).join('')}<button type="button" class="chip" data-a="shotall" data-v="${i}" aria-label="${x.all && !x.fac ? L('閉じる', 'Close') : L('ほかの英雄', 'More heroes')}">${x.all && !x.fac ? svg('close', 16) : svg('more', 16)}</button></div></div></div>`; }).join('')}
    <button type="button" class="btn main" data-a="shotdone">${svg('check', 20)}${L('決定', 'Done')}</button>
    <p class="muted small">${L('画像は端末の中だけで読み、保存も送信もしません。', 'The image is read on this device only, never saved or sent.')}</p>`;
}
async function startShot(file, i) {
  open(L('敵の英雄を選択', 'Choose the enemy heroes'), drawShot, { busy: true, i }, 'full');
  const mine = view;
  let r = null;
  try { r = await readShot(file); } catch { /* 読めない画像 */ }
  if (view !== mine) return;
  if (!r || !r.foes.length) { foeSheet(i); return toast(L('英雄の札が見つかりませんでした。英雄が立ち止まっている配置画面を、切り抜かずに使ってください', 'No heroes found. Use an uncropped placement screen with heroes standing still')); }
  for (const x of r.foes) { const { sure } = shotRank(x); if (sure) { x.h = sure; x.auto = true; } }
  Object.assign(view, { busy: false, foes: r.foes }); drawSheet();
}
Object.assign(autoAct, {
  shot: () => $('#shotfile').click(),
  shotpick: v => { const [i, h] = v.split('|'), x = view.foes[+i]; x.h = x.h === h ? '' : h; x.auto = false; drawKeep(); },
  shotall: i => { const x = view.foes[+i]; if (!x.all) x.all = true; else { if (x.fac) x.fac = ''; else x.all = false; } drawKeep(); },
  shotdone: () => {
    const got = view.foes.filter(x => x.h), team = [...new Set(got.map(x => x.h))].slice(0, 5), i = view.i;
    if (!team.length) return toast(L('英雄を1体以上選んでください', 'Choose at least one hero'));
    for (const x of got) if (!x.auto) db.looks.push({ h: x.h, v: x.look });
    db.looks = db.looks.slice(-200); db.auto.foes[i] = team; db.auto.grow[i] = {}; db.auto.arts[i] = ''; result = null; store(); close();
    toast(L(`相手を${team.length}体入れました`, `${team.length} enemies added`));
  },
});
document.addEventListener('change', e => { if (e.target.id === 'shotfile' && e.target.files[0]) { const f = [...e.target.files].slice(0, 5); e.target.value = ''; startFoeShots(f, view.i); } });
