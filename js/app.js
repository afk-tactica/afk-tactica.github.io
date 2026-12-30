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
for (const [faction, list] of Object.entries(HEROES)) for (const [id, name, job] of list) PIECE[id] = { id, ja: name, name: L(name, enName(id)), faction, job: JOBS[job], color: FACTIONS[faction] };
for (const [id, name, mark] of SPIRITS) PIECE[id] = { id, ja: name, name: L(name, enName(id)), faction: '幻霊', color: FACTIONS['幻霊'], mark };
const piece = id => Object.hasOwn(PIECE, id) ? PIECE[id] : { id, name: id.replace(/^c:/, ''), faction: '追加', color: FACTIONS['追加'] };
const isSpirit = id => piece(id).faction === '幻霊';
const heroCount = side => new Set(Object.values(side).filter(id => !isSpirit(id)).map(id => PAIRS[id] || id)).size;

/* ---------- 保存 ---------- */
const KEY = 'afk-board.v1';
const newDraft = map => ({ id: null, name: '', note: '', map, ally: {}, foe: {}, art: '', foeArt: '' });
const db = { saved: [], maps: [], recent: [], draft: null, backupAt: 0, roster: {}, rosterAt: 0, rosterV: 3, auto: null, looks: [] };
let storageOk = true;
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw) {
      const c = clean(raw);
      Object.assign(db, c, { recent: Array.isArray(raw.recent) ? raw.recent.filter(x => typeof x === 'string').slice(0, 9) : [], backupAt: +raw.backupAt || 0, roster: cleanRoster(raw.roster, raw.rosterV), rosterAt: +raw.rosterAt || 0, auto: cleanAuto(raw.auto), looks: cleanLooks(raw.looks) });
      const d = raw.draft && cleanForm(raw.draft, db.maps);
      if (d) db.draft = Object.assign(core(d), { id: db.saved.some(f => f.id === raw.draft.id) ? raw.draft.id : null });
    }
  } catch { storageOk = false; }
  db.auto ||= newAuto();
  db.draft ||= newDraft(thisWeek()?.maps[0] || 'arena-1');
}
function store() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); storageOk = true; return true; }
  catch { storageOk = false; toast(L('保存できませんでした。空き容量かプライベートブラウズを確かめてください', 'Could not save. Check free space or private browsing')); return false; }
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
  return { id: m.id, name: str(m.name, 40) || L('自作の盤面', 'Custom map'), ally, foe, buff: tileList(m.buff).filter(t => ally.includes(t) || foe.includes(t)), block: tileList(m.block).filter(t => !ally.includes(t) && !foe.includes(t)) };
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
  if (i >= 0) return L(`殿堂アリーナ 今週の第${i + 1}`, `Supreme Arena, this week no. ${i + 1}`);
  const n = nextWeek(), j = n ? n.maps.indexOf(id) : -1;
  if (j >= 0) return L(`殿堂アリーナ ${md(n.from)}からの第${j + 1}`, `Supreme Arena from ${md(n.from)}, no. ${j + 1}`);
  return L(`${mapOf(id).ally.length}マス`, `${mapOf(id).ally.length} tiles`);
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
const lines = name => LANG === 'en' && !SPLIT[name] && /[\s]/.test(name) ? name.replace(/^(\S+ of|\S+ &|\S+) /, '$1|').split('|') : (SPLIT[name] || (wide(name) > (LANG === 'en' ? 9 : 6) ? [...name].slice(0, Math.ceil([...name].length / 2)).join('') + '|' + [...name].slice(Math.ceil([...name].length / 2)).join('') : name)).split('|');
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
      out.push(`<g${tap}${o.tap ? ` aria-label="${t === 'A1' ? L('味方', 'Ally') : L('敵', 'Enemy')} ${L('アーティファクト', 'artifact')} ${a || L('なし', 'none')}"` : ''}><polygon points="${hex(cx, cy, 48)}" fill="#4d4647" stroke="#e0b04c" stroke-width="2.5" stroke-dasharray="${a ? 'none' : '7 6'}"/>`
        + (a ? lines(a).map((l, i, z) => label(l, cx, cy + (i - (z.length - 1) / 2) * 21, 20, 78, 'fill="#ffd98a" font-weight="600"')).join('')
          : `<path d="M${cx} ${cy - 20}l15 15-15 25-15-25zM${cx - 15} ${cy - 5}h30" fill="none" stroke="#e6cf9c" stroke-width="3" stroke-linejoin="round"/>`) + '</g>');
      continue;
    }
    const k = kindOf(m, t), id = (k === 'ally' || k === 'foe') ? f[k][t] : null, p = id && piece(id);
    const no = k === 'ally' || k === 'foe' ? slotNo(m, k, t) : '';
    if (!k) { if (!o.mini || o.edit) out.push(`<g${o.edit ? tap : ''}><polygon points="${hex(cx, cy, 48)}" fill="transparent" stroke="#7b7271" stroke-width="1.5"/></g>`); continue; }
    if (k === 'block') { out.push(`<g${o.edit ? tap : ''}><polygon points="${hex(cx, cy, 48)}" fill="#564e4f" stroke="#6b6162" stroke-width="2"/></g>`); continue; }
    const on = sel && sel.t === t && sel.side === k, near = sel && (t === fr || t === bk);
    const edge = on ? '#ffd23e' : p && p.mark ? '#ffcf6b' : k === 'ally' ? (p ? '#fffaf0' : '#e8dfcb') : (p ? '#ffd9d6' : '#e08c90');
    let g = `<polygon points="${hex(cx, cy, 47)}" fill="${p ? p.color : k === 'ally' ? '#a59a87' : '#a4595f'}" stroke="${edge}" stroke-width="${on ? 8 : p ? 4 : 2.5}"/>`;
    if (near && !on) g += `<polygon points="${hex(cx, cy, 39)}" fill="none" stroke="#ffd23e" stroke-width="3" stroke-dasharray="8 6"/>`;
    if (!o.mini) {
      if (p) {
        const ls = lines(p.name);
        g += label(String(no), cx, cy - 31, 16, 40, 'fill="#fff" fill-opacity=".85"') + ls.map((l, i) => label(l, cx, cy + 2 + (i - (ls.length - 1) / 2) * 22, 21, 76, `fill="${p.mark ? '#f3d88f' : '#fff'}" font-weight="700"`)).join('');
      } else g += label(String(no), cx, cy, 25, 60, `fill="#fff"`);
      const tag = near && !on ? (t === fr ? L('前', 'front') : L('後', 'back')) : buff.includes(t) ? '★' : '';
      if (tag) g += label(tag, cx, cy + 32, 16, 40, `fill="${near ? '#ffe48a' : '#ffe2a3'}" font-weight="600"`);
    }
    const aria = `${k === 'ally' ? L('味方', 'Ally') : L('敵', 'Enemy')} ${no} ${p ? p.name : L('空き', 'empty')}`;
    out.push(`<g${tap}${o.tap ? ` aria-label="${esc(aria)}"` : ''}>${g}</g>`);
  }
  if (!o.mini) for (const side of ['ally', 'foe']) for (const t of Object.keys(f[side]).map(Number)) {
    const n = markTarget(f, side, t);
    if (!n) continue;
    const [ax, ay] = XY(t), [bx, by] = XY(n), D = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / D, uy = (by - ay) / D, mx = (ax + bx) / 2, my = (ay + by) / 2;
    const q = (a, b) => (mx + ux * a - uy * b).toFixed(1) + ',' + (my + uy * a + ux * b).toFixed(1);
    out.push(`<polygon points="${q(13, 0)} ${q(-9, 10)} ${q(-9, -10)}" fill="#ffcf6b" stroke="#3d3233" stroke-width="3" pointer-events="none"/>`);
  }
  const top = o.top || 0, body = out.join('');
  if (o.inner) return body;
  const floor = o.edit || o.tap || !o.mini ? '' : ' mini';
  return `<svg class="board${floor}" viewBox="0 ${top} 630 ${728 - top}" ${FONT}${o.tap ? ` role="group" aria-label="${L('盤面', 'Board')}"` : ' aria-hidden="true"'}>${body}</svg>`;
}

/* 書き出し用の1枚 */
function exportSVG(f) {
  const m = mapOf(f.map), withFoe = Object.keys(f.foe).length || f.foeArt, W = 1080, k = 1040 / 630;
  const top = withFoe ? 0 : Math.max(0, Math.min(...m.ally.map(t => POS[t].r)) * 78 - 6), head = 170, H = Math.round(head + (728 - top) * k + 24);
  const t = (s, x, y, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
  const title = titleOf(f), fit = wide(title) * 50 > 850 ? 'textLength="850" lengthAdjust="spacingAndGlyphs"' : '';
  return { W, H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${FONT}><rect width="${W}" height="${H}" fill="#f0ece2"/><rect y="${head - 14}" width="${W}" height="${H}" fill="#6a6263"/>`
    + t(title, 36, 76, 50, '#46382f', `font-weight="700" ${fit}`) + t([m.name, f.art].filter(Boolean).join('　'), 36, 132, 32, '#7a675c')
    + t(L('前方 ↗', 'Front ↗'), 1044, 72, 32, '#4a7d3e', 'text-anchor="end" font-weight="600"')
    + `<g transform="translate(20 ${head - top * k}) scale(${k})"><clipPath id="c"><rect x="0" y="${top}" width="630" height="728"/></clipPath><g clip-path="url(#c)">${boardSVG(f, { inner: true })}</g></g></svg>` };
}
async function exportPNG(f) {
  const { svg, W, H } = exportSVG(f), img = new Image();
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  c.getContext('2d').drawImage(img, 0, 0, W, H);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('image')), 'image/png'));
}

/* ---------- 文字 ---------- */
function titleOf(f) {
  if (f.name) return f.name;
  const n = Object.keys(f.ally).map(Number).filter(t => !isSpirit(f.ally[t])).sort((a, b) => a - b).map(t => piece(f.ally[t]).name);
  return n.length ? n.slice(0, 2).join(L('・', ' / ')) + (n.length > 2 ? L('ほか', ' +') : '') : L('名前のない編成', 'Untitled');
}
function toText(f) {
  const m = mapOf(f.map), side = k => slots(m, k).map((t, i) => f[k][t] && `${i + 1} ${piece(f[k][t]).name}`).filter(Boolean);
  const out = [titleOf(f), `${L('盤面', 'Map')} ${m.name}`];
  if (f.art) out.push(f.art);
  out.push(...side('ally'));
  if (Object.keys(f.foe).length || f.foeArt) out.push('', L('相手', 'Enemy') + (f.foeArt ? ' ' + f.foeArt : ''), ...side('foe'));
  return out.join('\n');
}
/* 「7 セレネ」「セレネ7」「7のセレネ」のような文字から、盤面を作る */
const NAMES = Object.values(PIECE).flatMap(p => [[p.ja, p.id], [enName(p.id).replace(/&/g, '＆'), p.id], [p.id.replace(/&/g, '＆'), p.id]]).filter(([n]) => !n.startsWith('spirit-')).concat(Object.entries(ALIASES)).sort((a, b) => b[0].length - a[0].length);
function fromText(text, base) {
  const src = text.normalize('NFKC').replace(/&/g, '＆'), low = src.toLowerCase();
  const all = [...MAPS, ...db.maps].sort((a, b) => b.name.length - a.name.length);
  const hit = all.find(m => { const i = low.indexOf(m.name.normalize('NFKC').toLowerCase()); return i >= 0 && !/[ivx]/.test(low[i + m.name.length] || ''); });
  const f = { ...newDraft(hit ? hit.id : base.map) }, m = mapOf(f.map), skipped = [];
  let side = 'ally', n = 0;
  for (const line of src.split('\n')) {
    if (/^\s*(相手|敵|enemy)/i.test(line)) side = 'foe';
    const art = ARTIFACTS.find(a => line.toLowerCase().includes(a.toLowerCase()));
    if (art) f[side === 'ally' ? 'art' : 'foeArt'] ||= art;
    for (const token of line.split(/[、,/|;]|\s{2,}|と(?=\d)/)) {
      const name = NAMES.find(([x]) => /^[A-Z]/.test(x) ? new RegExp(`(^|[^A-Za-z])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z]|$)`, 'i').test(token) : token.includes(x)), own = !name && token.match(/^\s*(\d{1,2})\s+([^\s\d].{0,19})\s*$/);
      if (!name && !own) continue;
      /* 番号は名前のすぐ隣にあるものだけ。「第1 ジョリーンの編成」のような題名は拾わない */
      const re = name && name[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const no = name ? token.match(new RegExp(`(?:^|[\\s(。])(\\d{1,2})\\s*(?:番?[のにはが])?\\s*${re}(?!の編成|型|軸|ほか)`, 'i')) || token.match(new RegExp(`${re}\\s*[をがはに]?\\s*(\\d{1,2})(?!\\d)`, 'i')) : own;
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
let tab = 'auto', sel = null, undo = [], toastTimer = 0;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const savedOf = d => d.id && db.saved.find(f => f.id === d.id);
const record = f => { const c = { w: 0, l: 0, d: 0 }; f.battles.forEach(b => c[b.res]++); return c; };
const recText = f => { const c = record(f); return f.battles.length ? `${c.w}-${c.l}${c.d ? '-' + c.d : ''}` : ''; };
const RES = { w: L('勝ち', 'Win'), l: L('負け', 'Loss'), d: L('引分', 'Draw') };
const UNDO = svg('undo'), CLOSE = svg('close');

function toast(msg, undoable) {
  const el = $('#toast');
  el.textContent = msg;
  if (undoable) { const b = document.createElement('button'); b.type = 'button'; b.dataset.a = 'undo'; b.textContent = L('元に戻す', 'Undo'); b.style.cssText = 'border:0;background:none;color:#a8d99a;font-weight:700;min-height:32px;padding:0 4px;white-space:nowrap'; el.append(b); }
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
/* 画面を替える。盤面はタブを持たず、開いた画面に戻る。スマホの「戻る」でも戻れるように、盤面だけ履歴に足す */
let from = 'auto', fromY = 0;
history.scrollRestoration = 'manual'; history.replaceState(null, '');
function show(v, y = 0) {
  const was = tab;
  if (v === 'board' && was !== 'board') { from = was; fromY = scrollY; history.pushState({ board: 1 }, ''); }
  tab = v; sel = null; render(); scrollTo(0, y);
  if (was === 'board' && v !== 'board' && history.state?.board) history.back();
}
addEventListener('popstate', () => { if (tab === 'board' && !history.state?.board) { close(); show(from, fromY); } });
function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.v === (tab === 'board' ? from : tab) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  app.innerHTML = { board: boardPage, auto: autoPage, roster: rosterPage, list: listPage }[tab]();
}

const pips = (n, cls) => `<span class="dots ${cls}" role="img" aria-label="${cls === 'foe' ? L('敵', 'Enemy') : L('味方', 'Ally')} ${n}/5">${Array.from({ length: Math.max(5, n) }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;
function boardPage() {
  const d = db.draft, m = mapOf(d.map), s = savedOf(d), dirty = !s || !same(s, d);
  if (sel && !d[sel.side][sel.t]) sel = null;
  let strip;
  if (sel) {
    const id = d[sel.side][sel.t], p = piece(id), mk = markTarget(d, sel.side, sel.t);
    strip = `<div class="row">${hexa([...p.name].slice(0, 2).join(''), p.mark ? '#8f6a10' : p.color)}<div class="grow"><b class="name">${esc(p.name)}</b><p class="small muted">${p.mark ? (mk ? `▶ ${esc(piece(d[sel.side][mk]).name)}` : L('印の付く英雄がいません', 'No hero to mark')) : L('動かす先をタップ', 'Tap a tile to move')}</p></div>
      <button type="button" class="btn icon" data-a="replace" aria-label="${L('替える', 'Replace')}">${svg('swap')}</button><button type="button" class="btn icon" data-a="remove" aria-label="${L('外す', 'Remove')}">${svg('trash')}</button></div>`;
  } else {
    const n = heroCount(d.ally), e = heroCount(d.foe);
    strip = `<div class="row"><div class="grow">${n || e ? pips(n, 'ally') + (e ? pips(e, 'foe') : '') : `<span class="tip">${svg('tap')}${L('マスをタップ', 'Tap a tile')}</span>`}</div>${info('board')}
      <button type="button" class="btn" data-a="art" data-v="ally">${d.art || L('アーティファクト', 'Artifact')}</button></div>`;
  }
  const saved = s && !dirty, b = (a, i, t, x = '') => `<button type="button" class="btn${a === 'save' ? ' main' : ''}" data-a="${a}"${x}>${svg(i)}<span>${t}</span></button>`;
  return `<header class="top slim"><div class="row"><button type="button" class="btn icon" data-a="back" aria-label="${L('戻る', 'Back')}">${svg('back', 24)}</button><button type="button" class="mapbtn grow" data-a="maps" aria-label="${esc(`${L('盤面を選ぶ', 'Choose map')} ${m.name}`)}"><b>${esc(m.name)}</b><small>${esc(s ? titleOf(s) : mapSub(m.id))}${s && dirty ? ' ●' : ''}</small></button>
    <button type="button" class="btn icon" data-a="undo" aria-label="${L('1つ戻す', 'Undo')}"${undo.length ? '' : ' disabled'}>${UNDO}</button>${menuBtn()}</div></header>
    ${boardSVG(d, { tap: true, sel })}
    <div class="strip">${strip}</div>
    <div class="acts">${b('save', saved ? 'check' : 'mark', saved ? L('保存済み', 'Saved') : L('保存', 'Save'), saved ? ' disabled' : '')}${b('battle', 'sword', L('勝敗', 'Result'))}${b('export', 'share', L('書き出し', 'Export'), ' data-v=""')}${b('more', 'more', L('その他', 'More'))}</div>${owned() ? '' : `<div class="stack" style="margin-top:12px">${firstNote()}</div>`}`;
}

const homeNote = () => ios && !installed ? `<p class="notice row">${svg('share', 26)}<span>${L('先に、共有から<b>ホーム画面に追加</b>してください。Safariで入れた内容は引き継がれません。', 'First, use Share, then <b>Add to Home Screen</b>. Data entered in Safari does not carry over.')}</span></p>` : '';
function listPage() {
  const items = [...db.saved].sort((a, b) => b.updatedAt - a.updatedAt);
  return `${headBar(L('保存', 'Saved'), 'list')}<div class="stack">${homeNote()}
    ${items.length ? `<ul class="cards">${items.map(f => { const c = record(f); return `<li><button type="button" class="card" data-a="open" data-v="${f.id}">${boardSVG(f, { mini: true })}
      <div><h2>${esc(titleOf(f))}</h2><span class="medals">${[...new Set(slots(mapOf(f.map), 'ally').map(t => f.ally[t]).filter(id => id && !isSpirit(id)).map(id => PAIRS[id] || id))].slice(0, 6).map(id => PIECE[id] || id === 'Twins' ? medal(id) : hexa([...piece(id).name].slice(0, 2).join(''), piece(id).color)).join('')}</span>${c.w + c.l ? wl(c.w, c.l, L('勝敗', 'Record')) : ''}</div></button></li>`; }).join('')}</ul>`
      : `<div class="empty"><i class="medal big none">${svg('mark', 34)}</i><p>${L('まだありません', 'Nothing saved yet')}</p><button type="button" class="btn main" data-a="tab" data-v="auto">${L('編成を組む', 'Build teams')}</button></div>`}<button type="button" class="btn" data-a="tab" data-v="board">${svg('plus', 18)}${L('自分で並べる', 'Place by hand')}</button>${owned() ? '' : firstNote()}</div>`;
}

/* ---------- 下から出る画面 ---------- */
let view = null;   // { draw, ... } 今開いている画面の状態
function open(title, draw, state = {}, cls = '') {
  view = { title, draw, cls, help: { drawFoe: 'foe', drawShot: 'shot' }[draw.name], ...state };
  drawSheet();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
function drawSheet() {
  if ($('#toast').parentElement === sheet) document.body.append($('#toast'));
  sheet.className = view.cls;
  sheet.innerHTML = `<div class="sheethead"><button type="button" class="btn ghost icon" data-a="close" aria-label="${L('閉じる', 'Close')}">${CLOSE}</button><h2 id="sheet-title">${esc(view.title)}${view.help ? info(view.help) : ''}</h2></div><div class="body">${view.draw(view)}</div>`;
}
const close = () => { if (sheet.open) sheet.close(); };
sheet.addEventListener('close', () => { if (view?.url) URL.revokeObjectURL(view.url); view = null; document.body.append($('#toast')); render(); });
sheet.addEventListener('click', e => { if (e.target === sheet) close(); });

/* 英雄を選ぶ */
const kana = s => s.normalize('NFKC').toLowerCase().replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/[\s＆&・]/g, '');
const pickHero = (side, t) => open(`${side === 'ally' ? L('味方', 'Ally') : L('敵', 'Enemy')} ${slotNo(mapOf(db.draft.map), side, t)}`, drawPick, { side, t, q: '', fac: '' }, 'full');
function drawPick(v) {
  return `<div class="find"><input type="search" id="q" placeholder="${L('名前で探す', 'Search')}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="${L('名前で探す', 'Search by name')}" value="${esc(v.q)}">
    ${facChips('fac', v.fac, L('すべて', 'All'), ['幻霊'])}</div>
    <div id="hits">${pickHits(v)}</div>`;
}
function pickHits(v) {
  const d = db.draft, m = mapOf(d.map), on = id => Object.keys(d[v.side]).find(t => d[v.side][t] === id);
  const btn = p => { const t = on(p.id); return `<button type="button" class="hero" data-a="put" data-v="${esc(p.id)}"${t ? ' data-on' : ''}>${hexa([...p.name].slice(0, 2).join(''), p.mark ? '#8f6a10' : p.color)}<b>${esc(p.name)}</b>${t ? `<span>${svg('check', 14)} ${slotNo(m, v.side, t)}</span>` : ''}</button>`; };
  const q = kana(v.q), all = Object.values(PIECE);
  let list = all.filter(p => (!v.fac || p.faction === v.fac) && (!q || kana(p.ja).includes(q) || kana(p.name).includes(q) || p.id.toLowerCase().startsWith(q)));
  const own = v.q.trim(), exact = all.some(p => kana(p.name) === q);
  let html = '';
  if (!q && !v.fac && db.recent.length) html += `<h3>${L('最近', 'Recent')}</h3><div class="heroes" style="margin:6px 0 14px">${db.recent.map(id => btn(piece(id))).join('')}</div><h3 style="margin-bottom:6px">${L('すべて', 'All')}</h3>`;
  html += `<div class="heroes">${list.map(btn).join('')}</div>`;
  if (own && !exact) html += `<p style="margin-top:14px"></p><button type="button" class="btn" data-a="put" data-v="${esc('c:' + own.slice(0, 20))}">${svg('plus', 18)}${esc(own.slice(0, 20))}</button>`;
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
const pickArt = side => open(side === 'ally' ? L('アーティファクト', 'Artifact') : L('敵のアーティファクト', 'Enemy artifact'), v => {
  const now = db.draft[v.side === 'ally' ? 'art' : 'foeArt'];
  return `<div class="arts seg" style="grid-auto-flow:row">${ARTIFACTS.map(a => `<button type="button" data-a="setart" data-v="${a}" aria-pressed="${a === now}">${a}</button>`).join('')}</div>${now ? `<button type="button" class="btn ghost" data-a="setart" data-v="">${L('外す', 'Remove')}</button>` : ''}`;
}, { side });

/* 盤面を選ぶ */
const EMPTY = { ally: {}, foe: {}, art: '', foeArt: '' };
const pickMap = () => open(L('盤面', 'Maps'), () => {
  const card = (id, name) => `<button type="button" class="map" data-a="setmap" data-v="${id}" aria-pressed="${(tab === 'auto' ? autoMaps()[mapSlot] || autoMaps()[0] : db.draft.map) === id}">${boardSVG(EMPTY, { map: mapOf(id), mini: true })}${esc(name)}</button>`;
  const w = thisWeek(), n = nextWeek();
  const week = (x, t) => `<h3>${t}</h3><div class="maps">${x.maps.map((id, i) => card(id, `${i + 1}`)).join('')}</div>`;
  const all = `<h3>${L('すべて', 'All')}</h3><div class="maps">${MAPS.map(m => card(m.id, m.name)).join('')}</div>`;
  if (tab === 'auto') return `${all}${db.maps.length ? `<h3>${L('自作', 'Custom')}</h3><div class="maps">${db.maps.map(m => card(m.id, m.name)).join('')}</div>` : ''}`;
  return `${w ? week(w, L(`殿堂アリーナ 今週（${md(w.from)}〜）`, `Supreme Arena, this week (${md(w.from)}~)`)) : ''}${n ? week(n, L(`殿堂アリーナ 次の週（${md(n.from)}〜）`, `Supreme Arena, next week (${md(n.from)}~)`)) : ''}
    ${db.maps.length ? `<h3>${L('自作', 'Custom')}</h3><div class="maps">${db.maps.map(m => card(m.id, m.name)).join('')}</div>` : ''}
    <button type="button" class="btn" data-a="newmap">${svg('plus', 18)}${L('盤面を作る', 'Make a map')}</button>
    ${db.maps.some(m => m.id === db.draft.map) ? `<button type="button" class="btn" data-a="editmap">${L('今の盤面を直す', 'Edit this map')}</button>` : ''}
    ${all}`;
}, { help: 'maps' }, 'full');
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
  if (moved || lost) toast(lost ? L(`${moved}体を動かし、${lost}体を外しました`, `${moved} moved, ${lost} removed`) : L(`${moved}体を近いマスに動かしました`, `${moved} moved to the nearest tiles`), true);
}
const dist = (a, b) => { const [x, y] = XY(a), [u, w] = XY(b); return Math.hypot(x - u, y - w); };

/* 盤面を作る */
const BRUSH = { ally: L('味方', 'Ally'), foe: L('敵', 'Enemy'), buff: L('強化', 'Buff'), block: L('障害', 'Block'), '': L('消す', 'Erase') };
const editMap = m => open(m.name ? L('盤面を直す', 'Edit map') : L('盤面を作る', 'Make a map'), v => `
  <label class="field">${L('名前', 'Name')}<input type="text" id="mapname" maxlength="40" placeholder="${L('頂上リーグ 第1', 'Supreme League 1')}" value="${esc(v.m.name)}"></label>
  <div class="seg">${Object.entries(BRUSH).map(([k, n]) => `<button type="button" data-a="brush" data-v="${k}" aria-pressed="${v.brush === k}">${n}</button>`).join('')}</div>
  <label class="check"><input type="checkbox" id="mirror"${v.mirror ? ' checked' : ''}>${L('反対側も同じ形', 'Mirror to the other side')}</label>
  <div>${boardSVG(EMPTY, { map: v.m, tap: true, edit: true, noArt: true })}</div>
  <button type="button" class="btn main" data-a="savemap">${L('この盤面を使う', 'Use this map')}</button>
  ${db.maps.some(x => x.id === v.m.id) ? `<button type="button" class="btn danger" data-a="delmap">${svg('trash', 18)}${L('削除', 'Delete')}</button>` : ''}`,
{ m: { buff: [], block: [], ...structuredClone(m) }, brush: 'ally', mirror: true, help: 'edit' }, 'full');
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
const saveSheet = after => open(L('保存', 'Save'), v => { const s = savedOf(db.draft); return `${homeNote()}
  <label class="field">${L('名前', 'Name')}<input type="text" id="fname" maxlength="60" placeholder="${esc(titleOf({ ...db.draft, name: '' }))}" value="${esc(db.draft.name)}"></label>
  <label class="field">${L('メモ', 'Note')}<textarea id="fnote" maxlength="2000" >${esc(db.draft.note)}</textarea></label>
  ${s ? `<button type="button" class="btn main" data-a="dosave">${L('上書き', 'Overwrite')}</button><button type="button" class="btn" data-a="dosave" data-v="new">${L('別の編成として保存', 'Save as new')}</button>`
    : `<button type="button" class="btn main" data-a="dosave" data-v="new">${L('保存', 'Save')}</button>`}`; }, { after, help: 'save' });
function doSave(asNew) {
  const d = db.draft, after = view.after;
  if (!Object.keys(d.ally).length && !Object.keys(d.foe).length) return toast(L('英雄を1体以上置いてから保存してください', 'Place at least one hero first'));
  d.name = $('#fname').value.trim(); d.note = $('#fnote').value.trim();
  const old = savedOf(d), before = JSON.stringify(db.saved);
  let f;
  if (asNew || !old) { f = { ...core(d), id: uid(), battles: [], updatedAt: Date.now() }; db.saved.push(f); d.id = f.id; }
  else { f = old; Object.assign(f, core(d), { updatedAt: Date.now() }); }
  if (!store()) { db.saved = JSON.parse(before); d.id = old ? old.id : null; return; }
  navigator.storage?.persist?.().catch(() => {});
  sel = null;
  close(); render();
  if (after === 'battle') openForm(f.id, true); else toast(L('保存しました', 'Saved'));
}

/* 保存した編成の画面 */
const formOf = id => db.saved.find(f => f.id === id);
const openForm = (id, adding) => open(titleOf(formOf(id)), v => { const f = formOf(v.id); return `
  <div>${boardSVG(f)}</div>
  ${f.note ? `<p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(f.note)}</p>` : ''}
  <div class="two"><button type="button" class="btn" data-a="edit">${svg('board', 18)}${L('盤面で開く', 'Open')}</button><button type="button" class="btn" data-a="export" data-v="${f.id}">${svg('share', 18)}${L('書き出し', 'Export')}</button></div>
  <h3 id="bt">${L('対戦', 'Battles')}　<span class="num">${recText(f)}</span></h3>${record(f).w + record(f).l ? wl(record(f).w, record(f).l, L('勝敗', 'Record')) : ''}
  ${v.adding ? `<div class="body" style="padding:14px;border:1px solid var(--line);border-radius:12px">
    <div class="seg">${Object.entries(RES).map(([k, n]) => `<button type="button" data-a="res" data-v="${k}" aria-pressed="${v.res === k}">${n}</button>`).join('')}</div>
    <label class="field">${L('相手', 'Enemy')}<input type="text" id="who" maxlength="60" value="${esc(v.who || '')}"></label>
    <label class="field">${L('メモ', 'Note')}<textarea id="memo" maxlength="1000">${esc(v.memo || '')}</textarea></label>
    <label class="field">${L('日付', 'Date')}<input type="date" id="bdate" value="${v.date || today()}"></label>
    <div class="two"><button type="button" class="btn ghost" data-a="noadd">${L('やめる', 'Cancel')}</button><button type="button" class="btn main" data-a="addbattle">${L('記録する', 'Record')}</button></div></div>`
    : `<button type="button" class="btn main" data-a="adding">${svg('sword', 18)}${L('勝敗を記録', 'Record a battle')}</button>`}
  ${f.battles.length ? `<ul class="battles">${[...f.battles].sort((a, b) => b.date.localeCompare(a.date)).map(b => `<li><span class="num muted">${md(b.date)}</span><span class="${b.res}">${RES[b.res]}</span><div>${esc(b.who || '–')}${b.memo ? `<br><span class="muted">${esc(b.memo)}</span>` : ''}</div><button type="button" class="btn ghost icon" style="border:0" data-a="delbattle" data-v="${b.id}" aria-label="${md(b.date)} ${L('の記録を消す', 'delete record')}">${CLOSE}</button></li>`).join('')}</ul>` : ''}
  <button type="button" class="btn danger" data-a="delform">${svg('trash', 18)}${L('削除', 'Delete')}</button>`; }, { id, adding, help: 'form' }, 'full');
const keepBattle = () => { if ($('#who')) Object.assign(view, { who: $('#who').value, memo: $('#memo').value, date: $('#bdate').value }); };

/* 書き出し */
async function exportSheet(id) {
  const f = id ? formOf(id) : db.draft;
  if (!Object.keys(f.ally).length && !Object.keys(f.foe).length) return toast(L('英雄を置くと書き出せます', 'Place a hero first'));
  open(L('書き出し', 'Export'), v => `${v.url ? `<img class="shot" src="${v.url}" alt="${esc(titleOf(f))}">` : `<p class="muted">${v.fail ? L('画像を作れませんでした。文字は使えます。', 'The image failed. The text still works.') : L('画像を作っています。', 'Making the image')}</p>`}
    ${v.url ? `<div class="two"><button type="button" class="btn main" data-a="shareimg">${svg('share', 18)}${L('画像', 'Image')}</button><button type="button" class="btn" data-a="copytext">${svg('text', 18)}${L('文字', 'Text')}</button></div>` : `<button type="button" class="btn" data-a="copytext">${svg('text', 18)}${L('文字', 'Text')}</button>`}
    <label class="field"><textarea readonly aria-label="${L('文字の編成', 'Team as text')}" id="ftext" rows="9">${esc(toText(f))}</textarea></label>`, { f, help: 'share' });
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
  toast(L('文字をコピーしました', 'Copied'));
}

/* その他 */
const moreSheet = () => open(L('その他', 'More'), () => `<nav class="menu">${[['counter', '', 'sword', L('置いた敵に強い編成を組む', 'Build against these enemies')], ['textsheet', '', 'text', L('文字から並べる', 'Place from text')], ['fresh', '', 'fresh', L('新しい編成', 'New team')], ['clear', 'foe', 'close', L('敵を空にする', 'Clear enemies')], ['clear', 'all', 'trash', L('全部空にする', 'Clear all')]].map(([a, v, i, t]) => `<button type="button" data-a="${a}" data-v="${v}">${svg(i, 26)}<b>${t}</b></button>`).join('')}</nav>
  <p class="muted small">▶ ${L('幻霊の印が付く見込みの英雄。ゲームの表示を優先してください。', 'The hero a phantimal is likely to mark. Trust the game if it differs.')}</p>`);
const textSheet = () => open(L('文字から並べる', 'Place from text'), () => `
  <textarea id="intext" rows="9" aria-label="${L('番号と名前', 'Numbers and names')}" placeholder="${L('盤面 Supreme Arena XIV&#10;Healwind&#10;2 エリア&#10;3 ジョリーン&#10;4 ライラ', 'Map Supreme Arena XIV&#10;Healwind&#10;2 Elijah&#10;3 Marene&#10;4 Lailah')}"></textarea>
  <button type="button" class="btn main" data-a="dotext">${L('並べる', 'Place')}</button>`, { help: 'text' });
function doText() {
  const r = fromText($('#intext').value, db.draft);
  if (!r.n) return toast(L('番号と英雄の名前が見つかりませんでした', 'No numbers and names found'));
  sel = null;
  change(d => Object.assign(d, r.f));
  close();
  toast(L(`${r.n}マスに並べました`, `${r.n} tiles placed`) + (r.skipped.length ? ` ${L('置けなかったもの', 'Skipped')} ${[...new Set(r.skipped)].slice(0, 4).join(L('、', ', '))}` : ''), true);
}

/* バックアップ */
const backupSheet = () => open(L('バックアップ', 'Backup'), () => `
  <div class="stats">${[['mark', db.saved.length, L('編成', 'Teams')], ['person', Object.keys(db.roster).length, L('英雄', 'Heroes')], ['board', db.maps.length, L('自作の盤面', 'Custom maps')]].map(([i, n, t]) => `<div>${svg(i, 26)}<b class="num">${n}</b><small>${t}</small></div>`).join('')}</div>
  <p class="small">${L('データはこの端末の中だけにあります。機種変更の前に書き出してください。', 'Your data lives only on this device. Export it before you change phones.')}${db.backupAt ? `<br><span class="muted">${L('前回', 'Last')} ${new Date(db.backupAt).toLocaleDateString(L('ja-JP', 'en-US'))}</span>` : ''}</p>
  <div class="two"><button type="button" class="btn main" data-a="dobackup"${db.saved.length || db.maps.length || Object.keys(db.roster).length ? '' : ' disabled'}>${svg('share', 18)}${L('書き出す', 'Export')}</button><button type="button" class="btn" data-a="restore">${svg('box', 18)}${L('読み込む', 'Import')}</button></div>
  <input type="file" id="file" accept=".json,application/json,text/plain" hidden>
  <p class="muted small">${L('読み込んでも、今ある編成は消えません。', 'Importing keeps the teams you already have.')}</p>`, { help: 'backup' });
async function doBackup() {
  const file = new File([JSON.stringify({ app: 'afk-board', version: 1, savedAt: new Date().toISOString(), saved: db.saved, maps: db.maps, roster: db.roster, rosterAt: db.rosterAt, rosterV: 3 }, null, 1)], `${L('編成ボード', 'afk-board')}_${today()}.json`, { type: 'application/json' });
  if (await give(file)) { db.backupAt = Date.now(); store(); if (view) drawSheet(); toast(L('書き出しました', 'Exported')); }
}
async function restore(file) {
  let raw;
  try { raw = JSON.parse(await file.text()); if (raw.app !== 'afk-board') throw 0; } catch { return toast(L('編成ボードのファイルではないようです', 'This is not a Team Board file')); }
  const keep = JSON.stringify([db.saved, db.maps, db.roster, db.rosterAt]), c = clean(raw), grown = cleanRoster(raw.roster, raw.rosterV), take = Object.keys(grown).length && (!Object.keys(db.roster).length || +raw.rosterAt > db.rosterAt);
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
  toast((add || upd ? L(`編成を${add}件追加、${upd}件更新しました`, `${add} teams added, ${upd} updated`) : L('新しい編成はありませんでした', 'No new teams')) + (take ? L('。育成も読み込みました', '. Heroes imported') : ''));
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
  tab: v => show(v), back: () => show(from, fromY),
  close, maps: pickMap, setmap: v => { if (tab !== 'auto') return setMap(v); if (db.auto.mode === 'other') db.auto.maps[mapSlot] = v; else db.auto.map = v; result = null; store(); close(); }, art: pickArt,
  setart: v => { const k = view.side === 'ally' ? 'art' : 'foeArt'; change(d => { d[k] = v; }); close(); },
  undo: () => { const s = undo.pop(); if (!s) return; db.draft = JSON.parse(s); if (db.draft.id && !savedOf(db.draft)) db.draft.id = null; sel = null; store(); $('#toast').classList.remove('on'); render(); },
  replace: () => pickHero(sel.side, sel.t),
  remove: () => { const s = sel; sel = null; change(d => { delete d[s.side][s.t]; }); },
  fac: v => { view.fac = v; view.q = $('#q').value; drawSheet(); sheet.scrollTop = 0; },
  put,
  save: () => saveSheet(),
  dosave: v => doSave(v === 'new'),
  battle: () => { const s = savedOf(db.draft); if (s && same(s, db.draft)) openForm(s.id, true); else { saveSheet('battle'); toast(L('先に編成を保存します', 'Save the team first')); } },
  open: v => openForm(v),
  edit: () => { const f = formOf(view.id); sel = null; change(d => Object.assign(d, core(f))); show('board'); close(); toast(L('盤面に開きました', 'Opened on the board'), true); },
  adding: () => { view.adding = true; drawKeep(); $('#bt').scrollIntoView({ block: 'start' }); sheet.scrollTop -= 60; },
  noadd: () => { Object.assign(view, { adding: false, res: '', who: '', memo: '', date: '' }); drawKeep(); },
  res: v => { keepBattle(); view.res = v; drawKeep(); },
  addbattle: () => {
    keepBattle();
    if (!view.res) return toast(L('勝ち、負け、引き分けのどれかを選んでください', 'Choose win, loss or draw'));
    const f = formOf(view.id), b = { id: uid(), res: view.res, date: view.date || today(), who: view.who.trim(), memo: view.memo.trim() };
    f.battles.push(b);
    if (!store()) { f.battles.pop(); return; }
    act.noadd(); toast(L('記録しました', 'Recorded'));
  },
  delbattle: v => { if (!confirm(L('この対戦の記録を消しますか？', 'Delete this battle?'))) return; const f = formOf(view.id); f.battles = f.battles.filter(b => b.id !== v); store(); drawKeep(); },
  delform: () => { const f = formOf(view.id); if (!confirm(L(`「${titleOf(f)}」と対戦の記録${f.battles.length}件を削除しますか？元に戻せません。`, `Delete "${titleOf(f)}" and its ${f.battles.length} battles? This cannot be undone.`))) return; db.saved = db.saved.filter(x => x !== f); if (db.draft.id === f.id) db.draft.id = null; store(); close(); toast(L('削除しました', 'Deleted')); },
  export: v => exportSheet(v), shareimg: () => give(view.file), copytext: copyText,
  more: moreSheet, textsheet: textSheet, dotext: doText,
  fresh: () => { sel = null; change(d => Object.assign(d, newDraft(d.map))); close(); toast(L('新しい編成です', 'New team'), true); },
  clear: v => { sel = null; change(d => { d.foe = {}; d.foeArt = ''; if (v === 'all') { d.ally = {}; d.art = ''; } }); close(); toast(L('空にしました', 'Cleared'), true); },
  backup: backupSheet, dobackup: doBackup, restore: () => $('#file').click(),
  newmap: () => editMap({ id: 'my-' + uid(), name: '', ally: [], foe: [] }),
  editmap: () => editMap(mapOf(db.draft.map)),
  brush: v => { keepMapForm(); view.brush = v; drawKeep(); },
  savemap: () => {
    keepMapForm();
    const m = cleanMap({ ...view.m, name: view.m.name.trim() });
    if (!m.ally.length) return toast(L('味方のマスを1つ以上作ってください', 'Add at least one ally tile'));
    const i = db.maps.findIndex(x => x.id === m.id);
    if (i < 0) db.maps.push(m); else db.maps[i] = m;
    if (db.draft.map === m.id) db.draft.map = 'arena-1';
    setMap(m.id);
  },
  delmap: () => {
    const id = view.m.id, n = db.saved.filter(f => f.map === id).length;
    if (n) return toast(L(`${n}件の編成で使っています。先に編成を削除してください`, `${n} teams use this map. Delete them first`));
    if (!confirm(L('この盤面を削除しますか？', 'Delete this map?'))) return;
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

if (LANG === 'en') document.title = 'Team Board';
$('#tabs').innerHTML = [['auto', 'hex', L('組む', 'Build')], ['list', 'mark', L('保存', 'Saved')]].map(([v, i, t]) => `<button type="button" data-a="tab" data-v="${v}">${svg(i, 24)}<span>${t}</span></button>`).join('');
load();
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
