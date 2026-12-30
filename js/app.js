/* 編成ボード。データはこの端末の中だけに保存し、どこにも送らない。 */
'use strict';

/* ---------- 盤面の形 ---------- */
const POS = {};   // マス → { x, r }（x は半マス単位、r は上からの行）
const AT = {};    // 'x,r' → マス
ROWS.forEach((row, r) => row.tiles.forEach((t, i) => {
  if (t === null) return;
  const x = row.x + i * 2;
  POS[t] = { x, r };
  AT[x + ',' + r] = t;
}));
const TILES = Object.keys(POS).filter(t => /^\d+$/.test(t)).map(Number);
/* 味方は右上が前。敵は向きが逆になる */
const DIR = { front: [1, -1], back: [-1, 1] };
const step = (t, [dx, dr], side) => {
  const s = side === 'foe' ? -1 : 1, p = POS[t];
  const n = AT[(p.x + dx * s) + ',' + (p.r + dr * s)];
  return typeof n === 'number' ? n : null;
};

/* ---------- 英雄 ---------- */
const PIECE = {};
for (const [faction, list] of Object.entries(HEROES)) for (const [id, name, job] of list) PIECE[id] = { id, name, faction, job: JOBS[job], color: FACTIONS[faction] };
for (const [id, name, mark] of SPIRITS) PIECE[id] = { id, name, faction: '幻霊', job: mark === 'front' ? '印は前の英雄' : '印は後ろの英雄', color: FACTIONS['幻霊'], mark };
const piece = id => Object.hasOwn(PIECE, id) ? PIECE[id] : { id, name: id.replace(/^c:/, ''), faction: '追加', job: '自分で追加', color: FACTIONS['追加'] };
const isSpirit = id => piece(id).faction === '幻霊';
const heroCount = side => new Set(Object.values(side).filter(id => !isSpirit(id)).map(id => PAIRS[id] || id)).size;

/* ---------- 保存 ---------- */
const KEY = 'afk-board.v1';
const newDraft = map => ({ id: null, name: '', note: '', map, ally: {}, foe: {}, art: '', foeArt: '' });
const db = { saved: [], maps: [], recent: [], draft: null, backupAt: 0, roster: {}, rosterAt: 0, auto: null, looks: [] };
let storageOk = true;
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw) {
      const c = clean(raw);
      Object.assign(db, c, { recent: Array.isArray(raw.recent) ? raw.recent.filter(x => typeof x === 'string').slice(0, 9) : [], backupAt: +raw.backupAt || 0, roster: cleanRoster(raw.roster), rosterAt: +raw.rosterAt || 0, auto: cleanAuto(raw.auto), looks: cleanLooks(raw.looks) });
      const d = raw.draft && cleanForm(raw.draft, db.maps);
      if (d) db.draft = Object.assign(core(d), { id: db.saved.some(f => f.id === raw.draft.id) ? raw.draft.id : null });
    }
  } catch { storageOk = false; }
  db.auto ||= newAuto();
  db.draft ||= newDraft(thisWeek()?.maps[0] || 'arena-1');
}
function store() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); storageOk = true; return true; }
  catch { storageOk = false; toast('この端末に保存できませんでした。空き容量か、プライベートブラウズを確かめてください'); return false; }
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const core = f => ({ id: f.id ?? null, name: f.name, note: f.note, map: f.map, ally: { ...f.ally }, foe: { ...f.foe }, art: f.art, foeArt: f.foeArt });
const same = (a, b) => ['ally', 'foe'].every(k => { const x = Object.entries(a[k]), y = b[k]; return x.length === Object.keys(y).length && x.every(([t, id]) => y[t] === id); }) && ['map', 'art', 'foeArt'].every(k => a[k] === b[k]);

/* 読み込んだデータは、形を確かめてから使う */
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const okId = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
const tileList = v => [...new Set((Array.isArray(v) ? v : []).filter(t => TILES.includes(t)))].sort((a, b) => a - b);
function cleanMap(m) {
  if (!m || !okId(m.id) || !m.id.startsWith('my-')) return null;
  const ally = tileList(m.ally), foe = tileList(m.foe).filter(t => !ally.includes(t));
  return { id: m.id, name: str(m.name, 40) || '自作の盤面', ally, foe, buff: tileList(m.buff).filter(t => ally.includes(t) || foe.includes(t)), block: tileList(m.block).filter(t => !ally.includes(t) && !foe.includes(t)) };
}
function cleanForm(f, maps) {
  if (!f || typeof f !== 'object' || !(MAPS.some(m => m.id === f.map) || maps.some(m => m.id === f.map))) return null;
  const side = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([t, id]) => TILES.includes(+t) && typeof id === 'string' && id).map(([t, id]) => [+t, id.slice(0, 40)]));
  const art = v => ARTIFACTS.includes(v) ? v : '';
  return {
    id: okId(f.id) ? f.id : uid(), name: str(f.name, 60), note: str(f.note, 2000), map: f.map,
    ally: side(f.ally), foe: side(f.foe), art: art(f.art), foeArt: art(f.foeArt), updatedAt: +f.updatedAt || 0,
    battles: (Array.isArray(f.battles) ? f.battles : []).filter(b => b && ['w', 'l', 'd'].includes(b.res)).map(b => ({ id: okId(b.id) ? b.id : uid(), res: b.res, date: /^\d{4}-\d\d-\d\d$/.test(b.date) ? b.date : today(), who: str(b.who, 60), memo: str(b.memo, 1000) })),
  };
}
function clean(raw) {
  const maps = (Array.isArray(raw.maps) ? raw.maps : []).map(cleanMap).filter(Boolean);
  return { maps, saved: (Array.isArray(raw.saved) ? raw.saved : []).map(f => cleanForm(f, maps.concat(db.maps))).filter(Boolean) };
}

/* ---------- 盤面の一覧と週 ---------- */
const mapOf = id => MAPS.find(m => m.id === id) || db.maps.find(m => m.id === id) || MAPS[0];
const foeTiles = m => m.foe || m.ally.map(t => 46 - t);
const buffTiles = m => m.foe ? m.buff : (m.buff || []).flatMap(t => [t, 46 - t]);
const kindOf = (m, t) => m.ally.includes(t) ? 'ally' : foeTiles(m).includes(t) ? 'foe' : (m.block || []).includes(t) ? 'block' : '';
const slots = (m, side) => side === 'ally' ? [...m.ally].sort((a, b) => a - b) : [...foeTiles(m)].sort((a, b) => b - a);
const slotNo = (m, side, t) => slots(m, side).indexOf(+t) + 1;
const weekStart = w => Date.parse(w.from + 'T09:00:00+09:00');
const thisWeek = (now = Date.now()) => WEEKS.find(w => weekStart(w) <= now && now < weekStart(w) + 7 * 864e5);
const nextWeek = (now = Date.now()) => WEEKS.find(w => weekStart(w) > now);
const md = s => s.slice(5).split('-').map(Number).join('/');
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
function mapSub(id) {
  const w = thisWeek(), i = w ? w.maps.indexOf(id) : -1;
  if (i >= 0) return `殿堂アリーナ 今週の第${i + 1}`;
  const n = nextWeek(), j = n ? n.maps.indexOf(id) : -1;
  if (j >= 0) return `殿堂アリーナ ${md(n.from)}からの第${j + 1}`;
  return `味方${mapOf(id).ally.length}マス`;
}

/* ---------- 盤面の絵 ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FONT = `font-family="-apple-system, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', sans-serif"`;
const XY = t => [POS[t].x * 45, POS[t].r * 78 + 52];
const hex = (cx, cy, R) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 3 * i + Math.PI / 2; return (cx + R * Math.cos(a)).toFixed(1) + ',' + (cy + R * Math.sin(a)).toFixed(1); }).join(' ');
const wide = s => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? .6 : 1), 0);
function label(s, x, y, size, max, attrs) {
  const fit = wide(s) * size > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : '';
  return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central"${fit} ${attrs}>${esc(s)}</text>`;
}
const lines = name => (SPLIT[name] || (wide(name) > 6 ? [...name].slice(0, Math.ceil([...name].length / 2)).join('') + '|' + [...name].slice(Math.ceil([...name].length / 2)).join('') : name)).split('|');
/* 幻霊の印が付く見込みの英雄。前は右上、右、左上の順、後ろは左下、左、右下の順 */
function markTarget(f, side, t) {
  const m = piece(f[side][t]).mark;
  if (!m) return null;
  const dirs = m === 'front' ? [[1, -1], [2, 0], [-1, -1]] : [[-1, 1], [-2, 0], [1, 1]];
  for (const d of dirs) { const n = step(t, d, side); if (n && f[side][n] && !isSpirit(f[side][n])) return n; }
  return null;
}
function boardSVG(f, o = {}) {
  const m = o.map || mapOf(f.map), buff = buffTiles(m), out = [], sel = o.sel;
  const fr = sel ? step(sel.t, DIR.front, sel.side) : null, bk = sel ? step(sel.t, DIR.back, sel.side) : null;
  for (const t of [...TILES, 'A1', 'A2']) {
    const [cx, cy] = XY(t), tap = o.tap ? ` data-t="${t}" role="button" tabindex="0"` : '';
    if (typeof t === 'string') {
      if (o.mini || o.noArt) continue;
      const a = t === 'A1' ? f.art : f.foeArt;
      out.push(`<g${tap}${o.tap ? ` aria-label="${t === 'A1' ? '味方' : '敵'}のアーティファクト ${a || 'なし'}"` : ''}><polygon points="${hex(cx, cy, 48)}" fill="#0b0e17" stroke="#8b7440" stroke-width="2.5" stroke-dasharray="${a ? 'none' : '7 6'}"/>`
        + (a ? lines(a).map((l, i, z) => label(l, cx, cy + (i - (z.length - 1) / 2) * 21, 20, 78, 'fill="#dcb761" font-weight="600"')).join('')
          : label('アーティ', cx, cy - 10, 16, 78, 'fill="#a08a58"') + label('ファクト', cx, cy + 10, 16, 78, 'fill="#a08a58"')) + '</g>');
      continue;
    }
    const k = kindOf(m, t), id = (k === 'ally' || k === 'foe') ? f[k][t] : null, p = id && piece(id);
    const no = k === 'ally' || k === 'foe' ? slotNo(m, k, t) : '';
    if (!k) { if (!o.mini || o.edit) out.push(`<g${o.edit ? tap : ''}><polygon points="${hex(cx, cy, 48)}" fill="#0b0e17" stroke="#1c2333" stroke-width="2"/></g>`); continue; }
    if (k === 'block') { out.push(`<g${o.edit ? tap : ''}><polygon points="${hex(cx, cy, 48)}" fill="#1b2130" stroke="#262e41" stroke-width="2"/></g>`); continue; }
    const on = sel && sel.t === t && sel.side === k, near = sel && (t === fr || t === bk);
    const edge = on ? '#ff5caa' : p && p.mark ? '#dcb761' : k === 'ally' ? (p ? '#eef1f7' : '#7d8aa5') : (p ? '#ff9d92' : '#8a4b48');
    let g = `<polygon points="${hex(cx, cy, 47)}" fill="${p ? p.color : k === 'ally' ? '#121827' : '#1d1219'}" stroke="${edge}" stroke-width="${on ? 8 : p ? 4 : 2.5}"/>`;
    if (near && !on) g += `<polygon points="${hex(cx, cy, 39)}" fill="none" stroke="#ff5caa" stroke-width="3" stroke-dasharray="8 6"/>`;
    if (!o.mini) {
      if (p) {
        const ls = lines(p.name);
        g += label(String(no), cx, cy - 31, 16, 40, 'fill="#fff" fill-opacity=".85"') + ls.map((l, i) => label(l, cx, cy + 2 + (i - (ls.length - 1) / 2) * 22, 21, 76, `fill="${p.mark ? '#f3d88f' : '#fff'}" font-weight="700"`)).join('');
      } else g += label(String(no), cx, cy, 25, 60, `fill="${k === 'ally' ? '#a3aec4' : '#a8706c'}"`);
      const tag = near && !on ? (t === fr ? '前' : '後') : buff.includes(t) ? '強化' : '';
      if (tag) g += label(tag, cx, cy + 32, 16, 40, `fill="${near ? '#ffa3cf' : '#dcb761'}" font-weight="600"`);
    }
    const aria = `${k === 'ally' ? '味方' : '敵'}の${no} ${p ? p.name : '空き'}`;
    out.push(`<g${tap}${o.tap ? ` aria-label="${esc(aria)}"` : ''}>${g}</g>`);
  }
  if (!o.mini) for (const side of ['ally', 'foe']) for (const t of Object.keys(f[side]).map(Number)) {
    const n = markTarget(f, side, t);
    if (!n) continue;
    const [ax, ay] = XY(t), [bx, by] = XY(n), D = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / D, uy = (by - ay) / D, mx = (ax + bx) / 2, my = (ay + by) / 2;
    const q = (a, b) => (mx + ux * a - uy * b).toFixed(1) + ',' + (my + uy * a + ux * b).toFixed(1);
    out.push(`<polygon points="${q(13, 0)} ${q(-9, 10)} ${q(-9, -10)}" fill="#dcb761" stroke="#0b0e17" stroke-width="3" pointer-events="none"/>`);
  }
  const top = o.top || 0, body = out.join('');
  if (o.inner) return body;
  return `<svg class="board" viewBox="0 ${top} 630 ${728 - top}" ${FONT}${o.tap ? ' role="group" aria-label="盤面"' : ' aria-hidden="true"'}>${body}</svg>`;
}

/* 書き出し用の1枚 */
function exportSVG(f) {
  const m = mapOf(f.map), withFoe = Object.keys(f.foe).length || f.foeArt, W = 1080, k = 1040 / 630;
  const top = withFoe ? 0 : Math.max(0, Math.min(...m.ally.map(t => POS[t].r)) * 78 - 6), head = 170, H = Math.round(head + (728 - top) * k + 24);
  const t = (s, x, y, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
  const title = titleOf(f), fit = wide(title) * 50 > 850 ? 'textLength="850" lengthAdjust="spacingAndGlyphs"' : '';
  return { W, H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${FONT}><rect width="${W}" height="${H}" fill="#0b0e17"/>`
    + t(title, 36, 76, 50, '#eef1f7', `font-weight="700" ${fit}`) + t([m.name, f.art && `アーティファクト ${f.art}`].filter(Boolean).join('　'), 36, 132, 32, '#a3aec4')
    + t('前方 ↗', 1044, 72, 32, '#ff5caa', 'text-anchor="end" font-weight="600"')
    + `<g transform="translate(20 ${head - top * k}) scale(${k})"><clipPath id="c"><rect x="0" y="${top}" width="630" height="728"/></clipPath><g clip-path="url(#c)">${boardSVG(f, { inner: true })}</g></g></svg>` };
}
async function exportPNG(f) {
  const { svg, W, H } = exportSVG(f), img = new Image();
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  c.getContext('2d').drawImage(img, 0, 0, W, H);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('画像を作れません')), 'image/png'));
}

/* ---------- 文字 ---------- */
function titleOf(f) {
  if (f.name) return f.name;
  const n = Object.keys(f.ally).map(Number).filter(t => !isSpirit(f.ally[t])).sort((a, b) => a - b).map(t => piece(f.ally[t]).name);
  return n.length ? n.slice(0, 2).join('・') + (n.length > 2 ? 'ほか' : '') : '名前のない編成';
}
function toText(f) {
  const m = mapOf(f.map), side = k => slots(m, k).map((t, i) => f[k][t] && `${i + 1} ${piece(f[k][t]).name}`).filter(Boolean);
  const out = [titleOf(f), `盤面 ${m.name}`];
  if (f.art) out.push(f.art);
  out.push(...side('ally'));
  if (Object.keys(f.foe).length || f.foeArt) out.push('', '相手' + (f.foeArt ? ' ' + f.foeArt : ''), ...side('foe'));
  return out.join('\n');
}
/* 「7 セレネ」「セレネ7」「7のセレネ」のような文字から、盤面を作る */
const NAMES = Object.values(PIECE).map(p => [p.name, p.id]).concat(Object.entries(ALIASES)).sort((a, b) => b[0].length - a[0].length);
function fromText(text, base) {
  const src = text.normalize('NFKC').replace(/&/g, '＆'), low = src.toLowerCase();
  const all = [...MAPS, ...db.maps].sort((a, b) => b.name.length - a.name.length);
  const hit = all.find(m => { const i = low.indexOf(m.name.normalize('NFKC').toLowerCase()); return i >= 0 && !/[ivx]/.test(low[i + m.name.length] || ''); });
  const f = { ...newDraft(hit ? hit.id : base.map) }, m = mapOf(f.map), skipped = [];
  let side = 'ally', n = 0;
  for (const line of src.split('\n')) {
    if (/^\s*(相手|敵)/.test(line)) side = 'foe';
    const art = ARTIFACTS.find(a => line.toLowerCase().includes(a.toLowerCase()));
    if (art) f[side === 'ally' ? 'art' : 'foeArt'] ||= art;
    for (const token of line.split(/[、,/|;]|\s{2,}|と(?=\d)/)) {
      const name = NAMES.find(([x]) => token.includes(x)), own = !name && token.match(/^\s*(\d{1,2})\s+([^\s\d].{0,19})\s*$/);
      if (!name && !own) continue;
      /* 番号は名前のすぐ隣にあるものだけ。「第1 ジョリーンの編成」のような題名は拾わない */
      const re = name && name[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const no = name ? token.match(new RegExp(`(?:^|[\\s(。])(\\d{1,2})\\s*(?:番?[のにはが])?\\s*${re}(?!の編成|型|軸|ほか)`)) || token.match(new RegExp(`${re}\\s*[をがはに]?\\s*(\\d{1,2})(?!\\d)`)) : own;
      if (!no) continue;
      const t = slots(m, side)[+no[1] - 1], id = name ? name[1] : 'c:' + own[2].trim();
      if (!t || f[side][t]) { skipped.push(name ? name[0] : own[2]); continue; }
      for (const k in f[side]) if (f[side][k] === id) delete f[side][k];
      f[side][t] = id; n++;
    }
  }
  return { f, n, skipped, found: !!hit };
}

/* ---------- 画面 ---------- */
const $ = s => document.querySelector(s);
const app = $('#app'), sheet = $('#sheet');
let tab = 'board', sel = null, undo = [], toastTimer = 0;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const savedOf = d => d.id && db.saved.find(f => f.id === d.id);
const record = f => { const c = { w: 0, l: 0, d: 0 }; f.battles.forEach(b => c[b.res]++); return c; };
const recText = f => { const c = record(f); return f.battles.length ? `${c.w}勝${c.l}敗${c.d ? c.d + '分' : ''}` : '対戦の記録なし'; };
const RES = { w: '勝ち', l: '負け', d: '引き分け' };
const UNDO = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4 4 8l4 4"/><path d="M4 8h10a6 6 0 0 1 0 12H8"/></svg>';
const CLOSE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

function toast(msg, undoable) {
  const el = $('#toast');
  el.textContent = msg;
  if (undoable) { const b = document.createElement('button'); b.type = 'button'; b.dataset.a = 'undo'; b.textContent = '元に戻す'; b.style.cssText = 'border:0;background:none;color:#b00060;font-weight:700;min-height:32px;padding:0 4px;white-space:nowrap'; el.append(b); }
  /* 画面を開いている間は、その中に出さないと隠れてしまう */
  (sheet.open ? sheet : document.body).append(el);
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), undoable ? 6000 : 3500);
}
function change(fn) {
  undo.push(JSON.stringify(db.draft));
  if (undo.length > 40) undo.shift();
  fn(db.draft);
  store(); render();
}
function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.v === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  app.innerHTML = { board: boardPage, auto: autoPage, roster: rosterPage, list: listPage }[tab]();
}

function boardPage() {
  const d = db.draft, m = mapOf(d.map), s = savedOf(d), dirty = !s || !same(s, d);
  if (sel && !d[sel.side][sel.t]) sel = null;
  let strip;
  if (sel) {
    const id = d[sel.side][sel.t], p = piece(id), who = t => { if (!t || kindOf(m, t) !== sel.side) return 'マスなし'; const x = d[sel.side][t]; return `${slotNo(m, sel.side, t)} ${x ? piece(x).name : '空き'}`; };
    const mk = markTarget(d, sel.side, sel.t);
    strip = `<div class="row"><div class="grow"><span class="name">${slotNo(m, sel.side, sel.t)} ${esc(p.name)}</span></div>
      <button type="button" class="btn" data-a="replace">替える</button><button type="button" class="btn" data-a="remove">外す</button></div>
      <p>真ん前は${esc(who(step(sel.t, DIR.front, sel.side)))}、真後ろは${esc(who(step(sel.t, DIR.back, sel.side)))}。${p.mark ? (mk ? `印は${esc(piece(d[sel.side][mk]).name)}に付く見込み。` : '印が付く英雄がいません。') : ''}</p>
      <p class="muted">動かす先のマスをタップ（英雄がいれば入れ替え）</p>`;
  } else {
    const n = heroCount(d.ally), e = heroCount(d.foe);
    strip = `<div class="row"><div class="grow"><span class="name num">味方 ${n}/5</span>${e ? `<span class="muted num">　敵 ${e}/5</span>` : ''}</div>
      <button type="button" class="btn" data-a="art" data-v="ally">${d.art || 'アーティファクト'}</button></div>
      ${n > 5 ? '<p class="muted">6体以上います。5体までの戦いでは減らしてください。</p>' : n ? '' : '<p class="muted">番号のマスをタップ。赤いマスは敵です。</p>'}`;
  }
  return `<div class="row"><button type="button" class="mapbtn grow" data-a="maps"><b>${esc(m.name)}</b><span class="small muted">${esc(mapSub(m.id))}${s ? '　' + esc(titleOf(s)) + (dirty ? '（変更あり）' : '') : ''}</span></button>
    <button type="button" class="btn icon" data-a="undo" aria-label="1つ戻す"${undo.length ? '' : ' disabled'}>${UNDO}</button></div>
    ${boardSVG(d, { tap: true, sel })}
    <div class="strip">${strip}</div>
    <div class="acts"><button type="button" class="btn main" data-a="save"${s && !dirty ? ' disabled' : ''}>${s && !dirty ? '保存済み' : '保存'}</button>
      <button type="button" class="btn" data-a="battle">勝敗を記録</button><button type="button" class="btn" data-a="export" data-v="">書き出し</button><button type="button" class="btn" data-a="more">その他</button></div>`;
}

const homeNote = () => ios && !installed ? `<p class="notice">保存する前に、このページをホーム画面に追加してください。Safariの<b>共有</b>ボタンから<b>ホーム画面に追加</b>を選びます。Safariで保存した編成は、ホーム画面のアプリには出てきません。</p>` : '';
function listPage() {
  const items = [...db.saved].sort((a, b) => b.updatedAt - a.updatedAt);
  return `<div class="row head"><h1 class="grow">保存した編成</h1><button type="button" class="btn" data-a="backup">バックアップ</button></div>${homeNote()}
    ${items.length ? `<ul class="cards">${items.map(f => `<li><button type="button" class="card" data-a="open" data-v="${f.id}">${boardSVG(f, { mini: true })}
      <div><h2>${esc(titleOf(f))}</h2><p class="muted">${esc(mapOf(f.map).name)}${f.art ? '　' + f.art : ''}</p><p class="muted">${esc(slots(mapOf(f.map), 'ally').map(t => f.ally[t]).filter(id => id && !isSpirit(id)).map(id => piece(id).name).join('、'))}</p><p class="rec num">${recText(f)}</p></div></button></li>`).join('')}</ul>`
      : `<div class="empty"><p>まだ保存した編成はありません。</p><p class="muted small">盤面で英雄を並べて「保存」を押すと、ここに並びます。</p><button type="button" class="btn main" data-a="tab" data-v="board">盤面を開く</button></div>`}`;
}

/* ---------- 下から出る画面 ---------- */
let view = null;   // { draw, ... } 今開いている画面の状態
function open(title, draw, state = {}, cls = '') {
  view = { title, draw, cls, ...state };
  drawSheet();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
function drawSheet() {
  if ($('#toast').parentElement === sheet) document.body.append($('#toast'));
  sheet.className = view.cls;
  sheet.innerHTML = `<div class="sheethead"><button type="button" class="btn ghost icon" data-a="close" aria-label="閉じる">${CLOSE}</button><h2 id="sheet-title">${esc(view.title)}</h2></div><div class="body">${view.draw(view)}</div>`;
}
const close = () => { if (sheet.open) sheet.close(); };
sheet.addEventListener('close', () => { if (view?.url) URL.revokeObjectURL(view.url); view = null; document.body.append($('#toast')); render(); });
sheet.addEventListener('click', e => { if (e.target === sheet) close(); });

/* 英雄を選ぶ */
const kana = s => s.normalize('NFKC').toLowerCase().replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/[\s＆&・]/g, '');
const pickHero = (side, t) => open(side === 'ally' ? `味方の${slotNo(mapOf(db.draft.map), side, t)}に置く` : `敵の${slotNo(mapOf(db.draft.map), side, t)}に置く`, drawPick, { side, t, q: '', fac: '' }, 'full');
function drawPick(v) {
  return `<div class="find"><input type="search" id="q" placeholder="名前で探す（ひらがなでも可）" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="名前で探す" value="${esc(v.q)}">
    <div class="chips">${['', ...Object.keys(HEROES), '幻霊'].map(k => `<button type="button" data-a="fac" data-v="${k}" aria-pressed="${v.fac === k}">${k ? `<i style="background:${k === '幻霊' ? '#dcb761' : FACTIONS[k]}"></i>` : ''}${k || 'すべて'}</button>`).join('')}</div></div>
    <div id="hits">${pickHits(v)}</div>`;
}
function pickHits(v) {
  const d = db.draft, m = mapOf(d.map), on = id => Object.keys(d[v.side]).find(t => d[v.side][t] === id);
  const btn = p => { const t = on(p.id); return `<button type="button" class="hero" style="--c:${p.mark ? '#dcb761' : p.color}" data-a="put" data-v="${esc(p.id)}"${t ? ' data-on' : ''}><b>${esc(p.name)}</b><span>${t ? `${slotNo(m, v.side, t)}に配置中` : esc(p.job)}</span></button>`; };
  const q = kana(v.q), all = Object.values(PIECE);
  let list = all.filter(p => (!v.fac || p.faction === v.fac) && (!q || kana(p.name).includes(q) || p.id.toLowerCase().startsWith(q)));
  const own = v.q.trim(), exact = all.some(p => kana(p.name) === q);
  let html = '';
  if (!q && !v.fac && db.recent.length) html += `<h3>最近使った英雄</h3><div class="heroes" style="margin:6px 0 14px">${db.recent.map(id => btn(piece(id))).join('')}</div><h3 style="margin-bottom:6px">すべて</h3>`;
  html += `<div class="heroes">${list.map(btn).join('')}</div>`;
  if (own && !exact) html += `<p class="muted small" style="margin:14px 0 6px">${list.length ? '新しい英雄なら、この名前で置けます。' : '一覧にない名前です。新しい英雄なら、この名前のまま置けます。'}</p><button type="button" class="btn" data-a="put" data-v="${esc('c:' + own.slice(0, 20))}">「${esc(own.slice(0, 20))}」を置く</button>`;
  return html;
}
function put(id) {
  const { side, t } = view;
  sel = null;
  change(d => { for (const k in d[side]) if (d[side][k] === id) delete d[side][k]; d[side][t] = id; });
  db.recent = [id, ...db.recent.filter(x => x !== id)].slice(0, 9);
  store(); close();
}

/* アーティファクト */
const pickArt = side => open(side === 'ally' ? '味方のアーティファクト' : '敵のアーティファクト', v => {
  const now = db.draft[v.side === 'ally' ? 'art' : 'foeArt'];
  return `<div class="arts seg" style="grid-auto-flow:row">${ARTIFACTS.map(a => `<button type="button" data-a="setart" data-v="${a}" aria-pressed="${a === now}">${a}</button>`).join('')}</div>${now ? '<button type="button" class="btn ghost" data-a="setart" data-v="">外す</button>' : ''}`;
}, { side });

/* 盤面を選ぶ */
const EMPTY = { ally: {}, foe: {}, art: '', foeArt: '' };
const pickMap = () => open('盤面を選ぶ', () => {
  const card = (id, name) => `<button type="button" class="map" data-a="setmap" data-v="${id}" aria-pressed="${db.draft.map === id}">${boardSVG(EMPTY, { map: mapOf(id), mini: true })}${esc(name)}</button>`;
  const w = thisWeek(), n = nextWeek();
  const week = (x, t) => `<h3>${t}</h3><div class="maps">${x.maps.map((id, i) => card(id, `第${i + 1}`)).join('')}</div>`;
  return `${w ? week(w, `殿堂アリーナ 今週（${md(w.from)}から）`) : ''}${n ? week(n, `殿堂アリーナ 次の週（${md(n.from)}から）`) : ''}
    ${db.maps.length ? `<h3>自分で作った盤面</h3><div class="maps">${db.maps.map(m => card(m.id, m.name)).join('')}</div>` : ''}
    <button type="button" class="btn" data-a="newmap">新しい盤面を作る</button>
    ${db.maps.some(m => m.id === db.draft.map) ? '<button type="button" class="btn" data-a="editmap">今の自作の盤面を直す</button>' : ''}
    <h3>すべての盤面</h3><div class="maps">${MAPS.map(m => card(m.id, m.name)).join('')}</div>`;
}, {}, 'full');
function setMap(id) {
  if (id === db.draft.map) return close();
  let moved = 0, lost = 0;
  sel = null;
  change(d => {
    d.map = id;
    const m = mapOf(id);
    for (const side of ['ally', 'foe']) {
      const ok = slots(m, side), out = Object.keys(d[side]).map(Number).filter(t => !ok.includes(t));
      for (const t of out) {
        const p = d[side][t]; delete d[side][t];
        const free = ok.filter(x => !d[side][x]).sort((a, b) => dist(a, t) - dist(b, t))[0];
        if (free) { d[side][free] = p; moved++; } else lost++;
      }
    }
  });
  close();
  if (moved || lost) toast(`マスが合わない${moved + lost}体を${lost ? '動かすか外しました' : '近いマスに動かしました'}`, true);
}
const dist = (a, b) => { const [x, y] = XY(a), [u, w] = XY(b); return Math.hypot(x - u, y - w); };

/* 盤面を作る */
const BRUSH = { ally: '味方', foe: '敵', buff: '強化', block: '置けない', '': '消す' };
const editMap = m => open(m.name ? '盤面を直す' : '盤面を作る', v => `
  <label class="field">盤面の名前<input type="text" id="mapname" maxlength="40" placeholder="頂上リーグ 第1" value="${esc(v.m.name)}"></label>
  <div class="seg">${Object.entries(BRUSH).map(([k, n]) => `<button type="button" data-a="brush" data-v="${k}" aria-pressed="${v.brush === k}">${n}</button>`).join('')}</div>
  <label class="check"><input type="checkbox" id="mirror"${v.mirror ? ' checked' : ''}>反対側にも同じ形を作る</label>
  <div>${boardSVG(EMPTY, { map: v.m, tap: true, edit: true, noArt: true })}</div>
  <button type="button" class="btn main" data-a="savemap">この盤面を使う</button>
  ${db.maps.some(x => x.id === v.m.id) ? '<button type="button" class="btn danger" data-a="delmap">この盤面を削除</button>' : ''}`,
{ m: { buff: [], block: [], ...structuredClone(m) }, brush: 'ally', mirror: true }, 'full');
function paint(t) {
  const { m, brush, mirror } = view, OPP = { ally: 'foe', foe: 'ally' };
  const set = (t, b) => {
    if (b === 'buff') { if (m.ally.includes(t) || m.foe.includes(t)) m.buff = m.buff.includes(t) ? m.buff.filter(x => x !== t) : [...m.buff, t]; return; }
    for (const k of ['ally', 'foe', 'buff', 'block']) m[k] = m[k].filter(x => x !== t);
    if (b) m[b].push(t);
  };
  const b = brush && brush !== 'buff' && m[brush].includes(t) ? '' : brush;
  set(t, b);
  if (mirror && t !== 23) set(46 - t, OPP[b] || b);
  keepMapForm(); drawKeep();
}
const keepMapForm = () => { view.m.name = $('#mapname').value; view.mirror = $('#mirror').checked; };
const drawKeep = () => { const y = sheet.scrollTop; drawSheet(); sheet.scrollTop = y; };

/* 保存する */
const saveSheet = after => open('編成を保存', v => { const s = savedOf(db.draft); return `${homeNote()}
  <label class="field">編成の名前<input type="text" id="fname" maxlength="60" placeholder="${esc(titleOf({ ...db.draft, name: '' }))}" value="${esc(db.draft.name)}"></label>
  <label class="field">メモ<textarea id="fnote" maxlength="2000" placeholder="狙い、アクセサリ、試したいこと">${esc(db.draft.note)}</textarea></label>
  ${s ? `<button type="button" class="btn main" data-a="dosave">「${esc(titleOf(s))}」に上書き</button><button type="button" class="btn" data-a="dosave" data-v="new">別の編成として保存</button>${s.battles.length ? '<p class="muted small">上書きしても、これまでの勝敗は残ります。並びを変えて成績を分けたいときは、別の編成として保存してください。</p>' : ''}`
    : '<button type="button" class="btn main" data-a="dosave" data-v="new">保存</button>'}`; }, { after });
function doSave(asNew) {
  const d = db.draft, after = view.after;
  if (!Object.keys(d.ally).length && !Object.keys(d.foe).length) return toast('英雄を1体以上置いてから保存してください');
  d.name = $('#fname').value.trim(); d.note = $('#fnote').value.trim();
  const old = savedOf(d), before = JSON.stringify(db.saved);
  let f;
  if (asNew || !old) { f = { ...core(d), id: uid(), battles: [], updatedAt: Date.now() }; db.saved.push(f); d.id = f.id; }
  else { f = old; Object.assign(f, core(d), { updatedAt: Date.now() }); }
  if (!store()) { db.saved = JSON.parse(before); d.id = old ? old.id : null; return; }
  navigator.storage?.persist?.().catch(() => {});
  sel = null;
  close(); render();
  if (after === 'battle') openForm(f.id, true); else toast('保存しました');
}

/* 保存した編成の画面 */
const formOf = id => db.saved.find(f => f.id === id);
const openForm = (id, adding) => open(titleOf(formOf(id)), v => { const f = formOf(v.id); return `
  <div>${boardSVG(f)}</div>
  ${f.note ? `<p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(f.note)}</p>` : ''}
  <div class="two"><button type="button" class="btn" data-a="edit">盤面で開く</button><button type="button" class="btn" data-a="export" data-v="${f.id}">書き出し</button></div>
  <h3 id="bt">対戦の記録　<span class="num">${f.battles.length ? recText(f) : 'まだなし'}</span></h3>
  ${v.adding ? `<div class="body" style="padding:14px;border:1px solid var(--line);border-radius:12px">
    <div class="seg">${Object.entries(RES).map(([k, n]) => `<button type="button" data-a="res" data-v="${k}" aria-pressed="${v.res === k}">${n}</button>`).join('')}</div>
    <label class="field">相手<input type="text" id="who" maxlength="60" placeholder="相手の名前や編成の型" value="${esc(v.who || '')}"></label>
    <label class="field">メモ<textarea id="memo" maxlength="1000" placeholder="負けた理由、次に変えること">${esc(v.memo || '')}</textarea></label>
    <label class="field">日付<input type="date" id="bdate" value="${v.date || today()}"></label>
    <div class="two"><button type="button" class="btn ghost" data-a="noadd">やめる</button><button type="button" class="btn main" data-a="addbattle">記録する</button></div></div>`
    : '<button type="button" class="btn main" data-a="adding">勝敗を記録</button>'}
  ${f.battles.length ? `<ul class="battles">${[...f.battles].sort((a, b) => b.date.localeCompare(a.date)).map(b => `<li><span class="num muted">${md(b.date)}</span><span class="${b.res}">${b.res === 'd' ? '引分' : RES[b.res]}</span><div>${esc(b.who || '相手の記録なし')}${b.memo ? `<br><span class="muted">${esc(b.memo)}</span>` : ''}</div><button type="button" class="btn ghost icon" style="border:0" data-a="delbattle" data-v="${b.id}" aria-label="${md(b.date)}の記録を消す">${CLOSE}</button></li>`).join('')}</ul>` : ''}
  <button type="button" class="btn danger" data-a="delform">この編成を削除</button>`; }, { id, adding }, 'full');
const keepBattle = () => { if ($('#who')) Object.assign(view, { who: $('#who').value, memo: $('#memo').value, date: $('#bdate').value }); };

/* 書き出し */
async function exportSheet(id) {
  const f = id ? formOf(id) : db.draft;
  if (!Object.keys(f.ally).length && !Object.keys(f.foe).length) return toast('英雄を置くと書き出せます');
  open('書き出し', v => `${v.url ? `<img class="shot" src="${v.url}" alt="${esc(titleOf(f))}の配置図">` : `<p class="muted">${v.fail ? '画像を作れませんでした。文字は使えます。' : '画像を作っています。'}</p>`}
    ${v.url ? `<div class="two"><button type="button" class="btn main" data-a="shareimg">画像を${v.can ? '送る・保存' : '保存'}</button><button type="button" class="btn" data-a="copytext">文字をコピー</button></div>` : '<button type="button" class="btn" data-a="copytext">文字をコピー</button>'}
    <label class="field">文字の編成<textarea readonly id="ftext" rows="9">${esc(toText(f))}</textarea></label>
    <p class="muted small">この文字は「その他」の「文字から並べる」に貼ると、盤面に戻せます。</p>`, { f });
  const mine = view;
  try {
    const blob = await exportPNG(f);
    if (view !== mine) return;
    mine.file = new File([blob], titleOf(f).replace(/[\\/:*?"<>|\s]+/g, '_') + '.png', { type: 'image/png' });
    mine.url = URL.createObjectURL(blob); mine.can = !!navigator.canShare?.({ files: [mine.file] });
  } catch { mine.fail = true; }
  if (view === mine) drawKeep();
}
async function give(file) {
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  return true;
}
async function copyText() {
  const el = $('#ftext');
  try { await navigator.clipboard.writeText(el.value); } catch { el.focus(); el.select(); document.execCommand('copy'); }
  toast('文字をコピーしました');
}

/* その他 */
const moreSheet = () => open('その他', () => `
  <button type="button" class="btn" data-a="textsheet">文字から並べる</button>
  <button type="button" class="btn" data-a="counter">置いた敵に強い編成を組む</button>
  <button type="button" class="btn" data-a="fresh">新しい編成を始める</button>
  <button type="button" class="btn" data-a="clear" data-v="foe">敵だけ空にする</button>
  <button type="button" class="btn" data-a="clear" data-v="all">盤面を空にする</button>
  <button type="button" class="btn" data-a="backup">バックアップ</button>
  <p class="muted small">金の矢印は、幻霊の印が付く見込みの英雄です。ゲームの表示と違うときは、ゲームを優先してください。</p>
  <p class="muted small">このアプリは個人が作った非公式のファンツールで、AFKジャーニーの運営会社とは関係ありません。入力した内容は、この端末の外に送りません。</p>`);
const textSheet = () => open('文字から並べる', () => `
  <p class="muted small">番号と英雄の名前を貼り付けます。盤面の名前がなければ、今の盤面に置きます。</p>
  <textarea id="intext" rows="9" placeholder="盤面 Supreme Arena XIV&#10;Healwind&#10;2 エリア&#10;3 ジョリーン&#10;4 ライラ"></textarea>
  <button type="button" class="btn main" data-a="dotext">盤面に並べる</button>`);
function doText() {
  const r = fromText($('#intext').value, db.draft);
  if (!r.n) return toast('番号と英雄の名前が見つかりませんでした');
  sel = null;
  change(d => Object.assign(d, r.f));
  close();
  toast(`${r.n}マスに並べました` + (r.skipped.length ? `。置けなかったもの ${[...new Set(r.skipped)].slice(0, 4).join('、')}` : ''), true);
}

/* バックアップ */
const backupSheet = () => open('バックアップ', () => `
  <p>編成と育成はこのiPhoneの中だけにあります。機種変更やデータの削除に備えて、ときどきファイルに書き出してください。</p>
  <p class="muted small num">編成 ${db.saved.length}件、育成 ${Object.keys(db.roster).length}体、自作の盤面 ${db.maps.length}件。${db.backupAt ? `前回の書き出しは${new Date(db.backupAt).toLocaleDateString('ja-JP')}。` : 'まだ書き出していません。'}</p>
  <button type="button" class="btn main" data-a="dobackup"${db.saved.length || db.maps.length || Object.keys(db.roster).length ? '' : ' disabled'}>ファイルに書き出す</button>
  <button type="button" class="btn" data-a="restore">ファイルから読み込む</button>
  <input type="file" id="file" accept=".json,application/json,text/plain" hidden>
  <p class="muted small">読み込んでも、今ある編成は消えません。同じ編成や育成があれば、新しいほうを残します。</p>`.replace('このiPhone', ios ? 'このiPhone' : 'この端末'));
async function doBackup() {
  const file = new File([JSON.stringify({ app: 'afk-board', version: 1, savedAt: new Date().toISOString(), saved: db.saved, maps: db.maps, roster: db.roster, rosterAt: db.rosterAt }, null, 1)], `編成ボード_${today()}.json`, { type: 'application/json' });
  if (await give(file)) { db.backupAt = Date.now(); store(); if (view) drawSheet(); toast('書き出しました'); }
}
async function restore(file) {
  let raw;
  try { raw = JSON.parse(await file.text()); if (raw.app !== 'afk-board') throw 0; } catch { return toast('編成ボードのファイルではないようです'); }
  const keep = JSON.stringify([db.saved, db.maps, db.roster, db.rosterAt]), c = clean(raw), grown = cleanRoster(raw.roster), take = Object.keys(grown).length && (!Object.keys(db.roster).length || +raw.rosterAt > db.rosterAt);
  let add = 0, upd = 0;
  for (const m of c.maps) { const i = db.maps.findIndex(x => x.id === m.id); if (i < 0) db.maps.push(m); }
  for (const f of c.saved) {
    const i = db.saved.findIndex(x => x.id === f.id);
    if (i < 0) { db.saved.push(f); add++; continue; }
    const old = db.saved[i], newer = f.updatedAt > old.updatedAt ? f : old, ids = new Set(newer.battles.map(b => b.id)), other = newer === f ? old : f;
    const extra = other.battles.filter(b => !ids.has(b.id));
    if (newer === f || extra.length) upd++;
    db.saved[i] = { ...newer, battles: [...newer.battles, ...extra] };
  }
  if (take) { db.roster = grown; db.rosterAt = +raw.rosterAt || Date.now(); result = null; }
  if (!store()) { [db.saved, db.maps, db.roster, db.rosterAt] = JSON.parse(keep); return; }
  drawSheet();
  toast((add || upd ? `編成を${add}件追加、${upd}件更新しました` : '新しい編成はありませんでした') + (take ? '。育成も読み込みました' : ''));
}

/* ---------- 押したとき ---------- */
function tapTile(v) {
  if (view?.brush !== undefined) return paint(+v);
  if (v === 'A1' || v === 'A2') return pickArt(v === 'A1' ? 'ally' : 'foe');
  const t = +v, d = db.draft, side = kindOf(mapOf(d.map), t);
  if (side !== 'ally' && side !== 'foe') { sel = null; return render(); }
  if (sel && sel.side === side && sel.t !== t) {
    const from = sel.t; sel = null;
    return change(d => { const a = d[side][from], b = d[side][t]; d[side][t] = a; if (b) d[side][from] = b; else delete d[side][from]; });
  }
  if (sel && sel.t === t) { sel = null; return render(); }
  if (d[side][t]) { sel = { side, t }; return render(); }
  sel = null;
  pickHero(side, t);
}
const act = {
  ...autoAct,
  tab: v => { tab = v; sel = null; render(); scrollTo(0, 0); },
  close, maps: pickMap, setmap: setMap, art: pickArt,
  setart: v => { const k = view.side === 'ally' ? 'art' : 'foeArt'; change(d => { d[k] = v; }); close(); },
  undo: () => { const s = undo.pop(); if (!s) return; db.draft = JSON.parse(s); if (db.draft.id && !savedOf(db.draft)) db.draft.id = null; sel = null; store(); $('#toast').classList.remove('on'); render(); },
  replace: () => pickHero(sel.side, sel.t),
  remove: () => { const s = sel; sel = null; change(d => { delete d[s.side][s.t]; }); },
  fac: v => { view.fac = v; view.q = $('#q').value; drawSheet(); sheet.scrollTop = 0; },
  put,
  save: () => saveSheet(),
  dosave: v => doSave(v === 'new'),
  battle: () => { const s = savedOf(db.draft); if (s && same(s, db.draft)) openForm(s.id, true); else { saveSheet('battle'); toast('先に編成を保存します'); } },
  open: v => openForm(v),
  edit: () => { const f = formOf(view.id); sel = null; change(d => Object.assign(d, core(f))); tab = 'board'; close(); scrollTo(0, 0); toast('盤面に開きました', true); },
  adding: () => { view.adding = true; drawKeep(); $('#bt').scrollIntoView({ block: 'start' }); sheet.scrollTop -= 60; },
  noadd: () => { Object.assign(view, { adding: false, res: '', who: '', memo: '', date: '' }); drawKeep(); },
  res: v => { keepBattle(); view.res = v; drawKeep(); },
  addbattle: () => {
    keepBattle();
    if (!view.res) return toast('勝ち、負け、引き分けのどれかを選んでください');
    const f = formOf(view.id), b = { id: uid(), res: view.res, date: view.date || today(), who: view.who.trim(), memo: view.memo.trim() };
    f.battles.push(b);
    if (!store()) { f.battles.pop(); return; }
    act.noadd(); toast('記録しました');
  },
  delbattle: v => { if (!confirm('この対戦の記録を消しますか？')) return; const f = formOf(view.id); f.battles = f.battles.filter(b => b.id !== v); store(); drawKeep(); },
  delform: () => { const f = formOf(view.id); if (!confirm(`「${titleOf(f)}」と対戦の記録${f.battles.length}件を削除しますか？元に戻せません。`)) return; db.saved = db.saved.filter(x => x !== f); if (db.draft.id === f.id) db.draft.id = null; store(); close(); toast('削除しました'); },
  export: v => exportSheet(v), shareimg: () => give(view.file), copytext: copyText,
  more: moreSheet, textsheet: textSheet, dotext: doText,
  fresh: () => { sel = null; change(d => Object.assign(d, newDraft(d.map))); close(); toast('新しい編成です', true); },
  clear: v => { sel = null; change(d => { d.foe = {}; d.foeArt = ''; if (v === 'all') { d.ally = {}; d.art = ''; } }); close(); toast('空にしました', true); },
  backup: backupSheet, dobackup: doBackup, restore: () => $('#file').click(),
  newmap: () => editMap({ id: 'my-' + uid(), name: '', ally: [], foe: [] }),
  editmap: () => editMap(mapOf(db.draft.map)),
  brush: v => { keepMapForm(); view.brush = v; drawKeep(); },
  savemap: () => {
    keepMapForm();
    const m = cleanMap({ ...view.m, name: view.m.name.trim() });
    if (!m.ally.length) return toast('味方のマスを1つ以上作ってください');
    const i = db.maps.findIndex(x => x.id === m.id);
    if (i < 0) db.maps.push(m); else db.maps[i] = m;
    if (db.draft.map === m.id) db.draft.map = 'arena-1';
    setMap(m.id);
  },
  delmap: () => {
    const id = view.m.id, n = db.saved.filter(f => f.map === id).length;
    if (n) return toast(`この盤面は${n}件の編成で使っています。先に編成を削除してください`);
    if (!confirm('この盤面を削除しますか？')) return;
    undo = undo.filter(s => JSON.parse(s).map !== id);
    db.draft = newDraft('arena-1'); db.maps = db.maps.filter(m => m.id !== id); store(); close();
  },
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-t]');
  if (t) return tapTile(t.dataset.t);
  const b = e.target.closest('[data-a]');
  if (b && !b.disabled) act[b.dataset.a]?.(b.dataset.v ?? '');
});
document.addEventListener('keydown', e => { const t = e.target.closest?.('[data-t]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tapTile(t.dataset.t); } });
document.addEventListener('input', e => { if (e.target.id === 'q') { view.q = e.target.value; $('#hits').innerHTML = view.foe ? foeHits(view) : pickHits(view); } });
document.addEventListener('change', e => { if (e.target.id === 'file' && e.target.files[0]) { restore(e.target.files[0]); e.target.value = ''; } });

load();
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
