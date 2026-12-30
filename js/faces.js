/* 英雄のアイコン。はじめは職業の記号を出し、使う人が自分のスクショから取り込んだ顔があれば、それに替える。
   顔の画像はこのアプリには入れていない。取り込んだ顔は端末の中だけに置き、どこにも送らない。 */
'use strict';
const FACEKEY = 'afk-board.faces', FW = 104, FH = 119;
let faces = {};
const cleanFaces = o => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([h, u]) => (h === 'Twins' || Object.hasOwn(PIECE, h)) && typeof u === 'string' && u.length < 6e4 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(u)));
function loadFaces() { try { faces = cleanFaces(JSON.parse(localStorage.getItem(FACEKEY) || '{}')); } catch { /* 読めないときは記号のまま */ } }
function keepFaces(next) {
  try { localStorage.setItem(FACEKEY, JSON.stringify(next)); faces = next; return true; }
  catch { toast(L('保存できませんでした。端末の空きが足りないようです', 'Could not save. The device may be out of space')); return false; }
}
const faceOf = id => faces[id] || faces[PAIRS[id]] || '';
const jobIcon = id => ({ 'サポート': 'jheart', 'タンク': 'jshield', '魔導士': 'jstar', '暗殺者': 'jdagger', '戦士': 'sword', '射手': 'jbow' })[piece(id === 'Twins' ? 'Elijah' : id).job];
const jobRow = () => [['jshield', 'タンク', 'Tank'], ['sword', '戦士', 'Warrior'], ['jdagger', '暗殺者', 'Rogue'], ['jbow', '射手', 'Marksman'], ['jstar', '魔導士', 'Mage'], ['jheart', 'サポート', 'Support']].map(([i, ja, en]) => `<span>${svg(i, 20)}${L(ja, en)}</span>`).join('');

/* 英雄の印。named は、すぐそばに名前を出すとき。名前がないときは、記号でなく名前の最初の2文字を出す */
function medal(h, named) {
  const p = piece(h === 'Twins' ? 'Elijah' : h), u = faceOf(h), color = p.mark ? '#8f6a10' : p.color, name = h === 'Twins' ? L('双子', 'EL') : [...p.name].slice(0, 2).join('');
  if (u) return `<i class="medal pic" style="--c:${color}" aria-hidden="true"><img src="${u}" alt=""></i>`;
  const j = named && jobIcon(h);
  return j ? `<i class="medal" style="--c:${color}" aria-hidden="true">${svg(j)}</i>` : hexa(name, color);
}
const shortName = h => h === 'Twins' ? L('双子', 'Twins') : piece(h).name;
/* 2人の名前は「＆」の後で折り返す */
const nameHTML = n => esc(n).replace(/＆/g, '＆<wbr>');
const tagged = h => `<span class="mi">${medal(h, true)}<small>${nameHTML(shortName(h))}</small></span>`;

/* ---------- 顔を取り込む画面 ---------- */
const facesSheet = () => open(L('英雄の顔', 'Hero faces'), () => { const n = Object.keys(faces); return `
  <div class="two"><button type="button" class="btn main" data-a="facepick">${svg('camera', 20)}${L('スクショ', 'Screenshot')}</button><button type="button" class="btn" data-a="restore">${svg('box', 20)}${L('ファイル', 'File')}</button></div>
  <input type="file" id="facefile" accept="image/*" hidden><input type="file" id="file" accept=".json,application/json,text/plain" hidden>
  ${n.length ? `<h3>${L('取り込んだ顔', 'Added faces')}　<span class="num">${n.length}</span></h3><div class="faces">${n.map(tagged).join('')}</div><button type="button" class="btn danger" data-a="wipefaces">${svg('trash', 18)}${L('顔をすべて消す', 'Clear all faces')}</button>`
    : `<p class="small">${L('英雄が並んだスクショを選び、顔をタップして名前を選ぶと、アイコンが本物の顔に替わります。', 'Choose a screenshot with heroes in it, tap a face and pick the name. The icon then shows that face.')}</p>`}
  <p class="muted small">${L('顔はこの端末の中だけに保存し、送信しません。', 'Faces stay on this device and are never sent.')}</p>`; }, { help: 'faces' });
/* 切り抜く枠。x と y は画像の中の割合、size は画像の幅に対する割合 */
function drawFaces(v) {
  const q = kana(v.q || ''), all = [...OFTEN, ...ALLHEROES().filter(h => !OFTEN.includes(h))];
  const list = all.filter(h => (!v.fac || piece(h === 'Twins' ? 'Elijah' : h).faction === v.fac) && (!q || kana(heroName(h)).includes(q) || h.toLowerCase().includes(q)));
  const box = (p, c) => `<i class="cut ${c}" style="left:${p.x * 100}%;top:${p.y * 100}%;width:${p.size * 100}%"></i>`;
  return `<div class="pane" id="pane"><div class="canvas" data-a="facetap"><img src="${v.url}" alt="${L('選んだスクショ', 'Your screenshot')}">${v.done.map(p => box(p, 'ok')).join('')}${v.at ? box(v.at, '') : ''}</div></div>
  ${v.at ? `<div class="row"><img class="prev" src="${v.img}" alt="${L('切り抜いた顔', 'Cut out face')}"><div class="step grow"><button type="button" class="btn icon" data-a="facesize" data-v="-1" aria-label="${L('枠を小さく', 'Smaller')}">−</button><button type="button" class="btn icon" data-a="facesize" data-v="1" aria-label="${L('枠を大きく', 'Larger')}">＋</button></div><button type="button" class="btn" data-a="facestop">${L('やめる', 'Cancel')}</button></div>
    <input type="search" id="fq" placeholder="${L('名前で探す', 'Search')}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="${L('名前で探す', 'Search by name')}" value="${esc(v.q || '')}">
    ${facChips('facefac', v.fac || '', L('よく使う順', 'Popular'))}<div id="fhits">${faceHits(list)}</div>`
    : `<p class="tip">${svg('tap')}${v.done.length ? L('次の顔をタップ', 'Tap the next face') : L('顔をタップ', 'Tap a face')}</p><button type="button" class="btn main" data-a="faces">${svg('check', 20)}${L('終わる', 'Finish')}</button>`}`;
}
const faceHits = list => `<div class="heroes">${list.slice(0, 60).map(h => `<button type="button" class="hero" data-a="faceput" data-v="${esc(h)}"${faces[h] ? ' data-on' : ''}>${medal(h, true)}<b>${esc(heroName(h))}</b></button>`).join('')}</div>`;
function cutFace(v) {
  const c = document.createElement('canvas'), b = v.bmp, w = v.at.size * b.width, h = w * FH / FW; c.width = FW; c.height = FH;
  const g = c.getContext('2d'); g.fillStyle = '#e9e6e0'; g.fillRect(0, 0, FW, FH); g.imageSmoothingQuality = 'high';
  g.drawImage(b, v.at.x * b.width - w / 2, v.at.y * b.height - h / 2, w, h, 0, 0, FW, FH);
  v.img = c.toDataURL('image/jpeg', .82);
}
/* 画像の見えている位置を変えずに描き直す */
const redrawFaces = () => { const y = $('#pane')?.scrollTop || 0; drawKeep(); if ($('#pane')) $('#pane').scrollTop = y; };
async function startFaces(file) {
  let bmp; try { bmp = await createImageBitmap(file); } catch { return toast(L('この画像は読めませんでした', 'Could not read this image')); }
  if (sheet.open && !view) return;
  open(L('顔をタップ', 'Tap a face'), drawFaces, { bmp, url: URL.createObjectURL(file), done: [], at: null, size: .125, q: '', fac: '', help: 'faces' }, 'full');
}
const faceAct = {
  faces: () => { if (view?.url) URL.revokeObjectURL(view.url); facesSheet(); },
  facepick: () => $('#facefile').click(),
  facesize: d => { const v = view; v.size = Math.min(.9, Math.max(.04, v.size * (d > 0 ? 1.15 : 1 / 1.15))); v.at.size = v.size; cutFace(v); redrawFaces(); },
  facestop: () => { view.at = null; redrawFaces(); },
  facefac: k => { view.fac = k; view.q = $('#fq').value; redrawFaces(); },
  faceput: h => {
    if (!keepFaces({ ...faces, [h]: view.img })) return;
    Object.assign(view, { at: null, q: '', done: [...view.done, view.at] }); redrawFaces(); sheet.scrollTop = 0;
    toast(L(`${heroName(h)}を取り込みました`, `${heroName(h)} added`));
  },
  wipefaces: () => { if (confirm(L('取り込んだ顔をすべて消しますか？元に戻せません。', 'Clear all added faces? This cannot be undone.')) && keepFaces({})) drawSheet(); },
};
document.addEventListener('click', e => {
  const box = e.target.closest?.('.canvas'); if (!box || !view?.bmp) return;
  const r = box.getBoundingClientRect();
  view.at = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, size: view.size }; cutFace(view); redrawFaces();
});
document.addEventListener('input', e => { if (e.target.id !== 'fq') return; view.q = e.target.value; const d = document.createElement('div'); d.innerHTML = drawFaces(view); $('#fhits').innerHTML = d.querySelector('#fhits').innerHTML; });
document.addEventListener('change', e => { if (e.target.id === 'facefile' && e.target.files[0]) startFaces(e.target.files[0]); });
