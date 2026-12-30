/* 英雄のアイコン。faces フォルダに顔がある英雄は顔を、ない英雄は職業の記号を出す。使う人が自分のスクショから取り込んだ顔があれば、それを先に使う。
   faces フォルダの顔の出どころは README に書いた。100体は公式のファン向け素材集に載っている英雄、残り34体は載っていない英雄。権利は開発元、運営会社、コラボ作品の権利者にある。
   取り込んだ顔は端末の中だけに置き、どこにも送らない。 */
'use strict';
const FACEKEY = 'afk-board.faces', FW = 104, FH = 119;
let faces = {};
const cleanFaces = o => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([h, u]) => /^[A-Za-z][\w&'. -]{0,39}$/.test(h) && typeof u === 'string' && u.length < 6e4 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(u)));
function loadFaces() { try { faces = cleanFaces(byHero(JSON.parse(localStorage.getItem(FACEKEY) || '{}'))); } catch { /* 読めないときは記号のまま */ } }
function keepFaces(next) {
  try { localStorage.setItem(FACEKEY, JSON.stringify(next)); faces = next; return true; }
  catch { toast(L('保存できませんでした。端末の空きが足りないようです', 'Could not save. The device may be out of space')); return false; }
}
/* はじめから入っている顔 */
const PICS = new Set('Rolan|Alna|Marene|Athalia|Talene|Dunlingr|Scarlita|Dionel|Baelran|Aliceth|Aurora|Sylphira|Aster|Contess|Phraesto|Gunnar|Mehira|Harak|Reinier|Aneva|Berial|Cryonaia|Kulu|Saida|Lamentis|Frieren|Himmel|Taichi & Agumon|Natsu|Lucy|Pandora|Laios|Marcille|Yamato & Gabumon|Sherlock Holmes|Cassadee|Vala|Rowan|Atalanta|Temesia|Sonja|Cyran|Perseus|Gwyneth|Peggy|Orion|Thane|Valen|Mirael|Marilee|Lucius|Korin|Fay|Walker|Sinbad|Lucca|Hugin|Zanie|Silven|Evie|Estrilda|Lily May|Eironn|Arden|Tasi|Hewynn|Granny Dahnie|Bryon|Florabelle|Lorsan|Indris|Velara|Pang|Ravion|Solise|Pippa|Lyca|Damian|Kafra|Parisa|Ulmus|Lenya|Faramor|Thador|Tilaya|Brutus|Lumont|Smokey & Meerky|Rhys|Shakir|Alsa|Mikola|Zandrok|Nazrik|Galahad|Hepler|Voracia|Odie|Seth|Kruger|Satrana|Koko|Antandra|Soren|Gerda|Kordan|Kazim|Thoran|Carolina|Igor|Cecia|Ludovic|Nara|Hodgkin|Shemira|Daimon|Zorya|Eryndor|Senea|Baden|Tephesia|Niru|Silvina|Salazer|Viperian|Bonnie|Valka|Callan|Isabella|Shadewing|Nerion|Karma|Grizzle|Twins|Elijah|Lailah'.split('|'));
const picOf = id => PICS.has(id) ? `faces/${id.toLowerCase().replace(/[^a-z]/g, '')}.webp` : '';
const faceOf = id => faces[id] || faces[PAIRS[id]] || picOf(id);
const faceless = () => ALLHEROES().filter(h => !faceOf(h));
const jobIcon = id => SPIRITMARK[id]?.[0] || ({ 'サポート': 'jheart', 'タンク': 'jshield', '魔導士': 'jstar', '暗殺者': 'jdagger', '戦士': 'sword', '射手': 'jbow' })[piece(id === 'Twins' ? 'Elijah' : id).job];
const jobRow = () => [['jshield', 'タンク', 'Tank'], ['sword', '戦士', 'Warrior'], ['jdagger', '暗殺者', 'Rogue'], ['jbow', '射手', 'Marksman'], ['jstar', '魔導士', 'Mage'], ['jheart', 'サポート', 'Support']].map(([i, ja, en]) => `<span>${svg(i, 20)}${L(ja, en)}</span>`).join('');

/* 幻霊と楔の絵。ゲームの絵ではなく、このアプリのために描いた記号。[絵, 色, 勢力] */
const SPIRITMARK = {
  'spirit-matter': ['wedge', '#ffcf6b'], 'spirit-power': ['wedge', '#7fe0e6'], 'spirit-graveborn': ['ghost', '#cfe6a8', 'グレイブボーン'],
  'spirit-lightbearer': ['ghost', '#ffd98a', 'ブライト'], 'spirit-mauler': ['ghost', '#ffb59a', 'ババリア'], 'spirit-wilder': ['ghost', '#b5e39b', 'ヴェルディア'],
};
const facOf = id => SPIRITMARK[id] ? SPIRITMARK[id][2] : piece(id === 'Twins' ? 'Elijah' : id).faction;

/* 勢力の記号。ゲームの紋章ではなく、このアプリのために描いた絵 */
const LINE = 'fill="none" stroke="currentColor" stroke-linecap="round"';
const FMARK = {
  'セレスチアル': `<circle cx="12" cy="12" r="5.500"/><path d="M12 1.500v2.500M12 20v2.500M1.500 12H4M20 12h2.500M4.600 4.600l1.800 1.800M17.600 17.600l1.800 1.800M4.600 19.400l1.800-1.800M17.600 6.400l1.800-1.800" ${LINE} stroke-width="2.800"/>`,
  'カタストロフ': '<path d="M14.500 2A10.300 10.300 0 1 0 22 16.500 9 9 0 0 1 14.500 2z"/>',
  'ボイドビジター': `<circle cx="12" cy="12" r="5.500"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-30 12 12)" ${LINE} stroke-width="2.200"/>`,
  'ブライト': '<path d="M12.500 1c1 5 7 7.500 7 14a7.500 7.500 0 0 1-15 0c0-3.300 1.600-5.600 3.300-7.200.2 2.200.9 3.500 2.100 4.200C9.300 8 10 4 12.500 1z"/>',
  'ヴェルディア': '<path d="M21.500 2.500C9.500 2 3 7.500 3.800 16.500L1.800 21l2.400 1.200 1.900-3.700C16 20.500 22.500 13.500 21.500 2.500z"/>',
  'ババリア': '<ellipse cx="4.500" cy="11" rx="2.500" ry="3.200"/><ellipse cx="9.300" cy="5.600" rx="2.500" ry="3.400"/><ellipse cx="14.700" cy="5.600" rx="2.500" ry="3.400"/><ellipse cx="19.500" cy="11" rx="2.500" ry="3.200"/><path d="M12 10.500c3.400 0 6.500 4.300 6.500 7.300 0 2.300-1.700 3.700-3.500 3.700-1.300 0-1.900-.6-3-.6s-1.700.6-3 .6c-1.800 0-3.500-1.400-3.500-3.700 0-3 3.100-7.300 6.500-7.300z"/>',
  'グレイブボーン': '<path fill-rule="evenodd" d="M12 2C6.500 2 2.800 5.800 2.800 10.700c0 3.100 1.500 5.300 3.700 6.600V22h11v-4.700c2.200-1.300 3.700-3.500 3.700-6.600C21.200 5.800 17.500 2 12 2zM8.400 9.200a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zM15.600 9.200a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600z"/>',
};
const facMark = (f, size = 14) => FMARK[f] ? `<svg class="fm" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" style="color:${FACTIONS[f]}" aria-hidden="true">${FMARK[f]}</svg>` : '';
const facRow = () => Object.keys(FMARK).map(f => `<span>${facMark(f, 20)}${facName(f)}</span>`).join('');

/* 英雄の印。右下の丸が勢力。named は、すぐそばに名前を出すとき。名前がないときは、記号でなく名前の最初の2文字を出す */
function medal(h, named) {
  const p = piece(h === 'Twins' ? 'Elijah' : h), u = faceOf(h), color = p.mark ? '#2a3048' : p.color, name = h === 'Twins' ? L('双子', 'EL') : [...p.name].slice(0, 2).join('');
  const j = named && jobIcon(h), fa = facOf(h), m = FMARK[fa] ? `<i class="fb">${facMark(fa)}</i>` : '';
  return `<span class="mk" aria-hidden="true">${u ? `<i class="medal pic" style="--c:${color}"><img src="${u}" alt=""></i>` : j ? `<i class="medal" style="--c:${color}${p.mark ? `;color:${SPIRITMARK[h][1]}` : ''}">${svg(j)}</i>` : hexa(name, color)}${m}</span>`;
}
const shortName = h => h === 'Twins' ? L('双子', 'Twins') : piece(h).name;
/* 2人の名前は「＆」の後で折り返す */
const nameHTML = n => esc(n).replace(/＆/g, '＆<wbr>');
const tagged = (h, r) => `<span class="mi">${r ? card(h, r) : medal(h, true)}<small>${nameHTML(shortName(h))}</small></span>`;

/* ---------- 顔を取り込む画面 ---------- */
const facesSheet = () => open(L('英雄の顔', 'Hero faces'), () => { const n = Object.keys(faces), left = faceless(); return `
  <div class="two"><button type="button" class="btn main" data-a="facepick">${svg('camera', 20)}${L('スクショ', 'Screenshot')}</button><button type="button" class="btn" data-a="restore">${svg('box', 20)}${L('ファイル', 'File')}</button></div>
  <input type="file" id="facefile" accept="image/*" hidden><input type="file" id="file" accept=".json,application/json,text/plain" hidden>
  ${n.length ? `<h3>${L('足した顔', 'Added faces')}　<span class="num">${n.length}</span></h3><div class="faces">${n.map(tagged).join('')}</div><button type="button" class="btn danger" data-a="wipefaces">${svg('trash', 18)}${L('足した顔をすべて消す', 'Clear added faces')}</button>`
    : ''}
  ${left.length ? `<h3>${L('顔がまだない英雄', 'Heroes without a face')}　<span class="num">${left.length}</span></h3><p class="small">${L('この英雄が並んだスクショを選び、顔をタップすると足せます。', 'Choose a screenshot showing them and tap a face to add it.')}</p><div class="faces">${left.map(tagged).join('')}</div>` : ''}
  <p class="muted small">${L('新しい英雄の顔を足したり、顔を替えたりできます。足した顔はこの端末の中だけに保存し、送信しません。', 'Add a face for a new hero, or replace one. Faces you add stay on this device and are never sent.')}</p>`; }, { help: 'faces' });
/* 切り抜く枠。x と y は画像の中の割合、size は画像の幅に対する割合 */
function drawFaces(v) {
  const q = kana(v.q || ''), all = [...OFTEN, ...ALLHEROES().filter(h => !OFTEN.includes(h))];
  const list = all.filter(h => (!v.fac || piece(h === 'Twins' ? 'Elijah' : h).faction === v.fac) && (!q || kana(heroName(h)).includes(q) || h.toLowerCase().includes(q)));
  const box = (p, c) => `<i class="cut ${c}" style="left:${p.x * 100}%;top:${p.y * 100}%;width:${p.size * 100}%"></i>`;
  return `<div class="pane" id="pane"><div class="canvas" data-a="facetap"><img src="${v.url}" alt="${L('選んだスクショ', 'Your screenshot')}">${v.done.map(p => box(p, 'ok')).join('')}${v.at ? box(v.at, '') : ''}</div></div>
  ${v.at ? `<div class="row"><img class="prev" src="${v.img}" alt="${L('切り抜いた顔', 'Cut out face')}"><div class="step grow"><button type="button" class="btn icon" data-a="facesize" data-v="-1" aria-label="${L('枠を小さく', 'Smaller')}">−</button><button type="button" class="btn icon" data-a="facesize" data-v="1" aria-label="${L('枠を大きく', 'Larger')}">＋</button></div><button type="button" class="btn" data-a="facestop">${L('キャンセル', 'Cancel')}</button></div>
    <input type="search" id="fq" placeholder="${L('英雄を検索', 'Search')}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="${L('英雄を検索', 'Search by name')}" value="${esc(v.q || '')}">
    ${facChips('facefac', v.fac || '', L('人気順', 'Popular'))}<div id="fhits">${faceHits(list)}</div>`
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
  wipefaces: () => { if (confirm(L('足した顔をすべて消しますか？元に戻せません。', 'Clear all added faces? This cannot be undone.')) && keepFaces({})) drawSheet(); },
};
document.addEventListener('click', e => {
  const box = e.target.closest?.('.canvas'); if (!box || !view?.bmp) return;
  const r = box.getBoundingClientRect();
  view.at = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, size: view.size }; cutFace(view); redrawFaces();
});
document.addEventListener('input', e => { if (e.target.id !== 'fq') return; view.q = e.target.value; const d = document.createElement('div'); d.innerHTML = drawFaces(view); $('#fhits').innerHTML = d.querySelector('#fhits').innerHTML; });
document.addEventListener('change', e => { if (e.target.id === 'facefile' && e.target.files[0]) startFaces(e.target.files[0]); });
