/* プレイ動画。端末の写真にある録画をそのまま貼り、端末の中（IndexedDB）に残す。どこにもアップロードしない。
   大きいので、書き出すファイルと送るリンクには入れない。送るときは、動画だけを共有の画面に渡す。 */
'use strict';
const FILMMAX = 500e6;   // これより大きい録画は、切り取ってから貼ってもらう
const mb = n => n >= 1e6 ? `${Math.round(n / 1e6)}MB` : `${Math.max(1, Math.round(n / 1e3))}KB`;
const mmss = d => d ? `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}` : '';
const filmDB = () => new Promise((ok, ng) => { const r = indexedDB.open(PRE + '-films', 1); r.onupgradeneeded = () => { r.result.createObjectStore('film'); r.result.createObjectStore('thumb'); }; r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
/* 書き終わったことを確かめてから返す */
async function filmDo(mode, stores, fn) {
  const d = await filmDB();
  try { return await new Promise((ok, ng) => { const t = d.transaction(stores, mode), r = fn(...stores.map(s => t.objectStore(s))); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ng(t.error); }); } finally { d.close(); }
}
const thumbs = {};   // 一度読んだ見出しの絵
async function filmPut(id, f) {
  try { await filmDo('readwrite', ['film', 'thumb'], (a, b) => { a.put(f.file, id); b.put(f.thumb || '', id); }); thumbs[id] = f.thumb || ''; navigator.storage?.persist?.().catch(() => {}); return true; } catch { return false; }
}
const filmGet = id => filmDo('readonly', ['film'], a => a.get(id)).catch(() => null);
const filmDrop = id => { delete thumbs[id]; return filmDo('readwrite', ['film', 'thumb'], (a, b) => { a.delete(id); b.delete(id); }).catch(() => {}); };
const fileOf = (c, f) => new File([f], `AFK_S${c.season}_${c.kind === 'v' ? `V${c.phase}-` : ''}${c.no}.${/quicktime/.test(f.type) ? 'mov' : /webm/.test(f.type) ? 'webm' : 'mp4'}`, { type: f.type || 'video/mp4' });

/* 録画の長さと、見出しにする1コマ。読めない形式でも、動画そのものは残せる */
function peek(file) {
  return new Promise(ok => {
    const v = document.createElement('video'), url = URL.createObjectURL(file), end = r => { clearTimeout(t); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); ok(r); };
    let d = 0; const t = setTimeout(() => end({ d, thumb: '' }), 8000);
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto' });
    v.onloadeddata = () => { d = Number.isFinite(v.duration) ? v.duration : 0; v.currentTime = Math.min(1, d / 2) || .01; };
    v.onseeked = () => { try { const w = 320, h = Math.round(w * v.videoHeight / v.videoWidth), k = document.createElement('canvas'); k.width = w; k.height = h; k.getContext('2d').drawImage(v, 0, 0, w, h); end({ d, thumb: k.toDataURL('image/jpeg', .7) }); } catch { end({ d, thumb: '' }); } };
    v.onerror = () => end({ d: 0, thumb: '' });
    v.src = url; v.load();
  });
}
async function takeFilm(file) {
  if (file.type && !file.type.startsWith('video/')) return toast(L('動画を選んでください', 'Please choose a video'));
  if (file.size > FILMMAX) return toast(L(`動画は${mb(FILMMAX)}までです。写真アプリで短く切り取ってから貼ってください`, `Videos can be up to ${mb(FILMMAX)}. Trim it in your photo app first`));
  const v = view; keepStage(); v.reading = true; drawKeep();
  const p = await peek(file); v.reading = false; v.film = { file, ...p };
  if (view === v) { if (!v.pick) keepStage(); drawKeep(); }
}

/* ---------- 画面の部品 ---------- */
const tile = (thumb, d, id = '') => `<span class="film"${id ? ` data-thumb="${id}"` : ''}>${thumb ? `<img src="${esc(thumb)}" alt="">` : ''}<i>${svg('play', 26)}</i>${d ? `<b class="num">${mmss(d)}</b>` : ''}</span>`;
const filmBtn = c => c.video ? `<button type="button" class="filmbtn" data-a="stfilm" data-v="${c.id}" aria-label="${L('プレイ動画を見る', 'Play the video')}">${tile(thumbs[c.id], c.video.d, c.id)}</button>` : '';
/* 見出しの絵は後から読むので、描いた後に入れる */
function fillThumbs() {
  setTimeout(async () => {
    for (const el of document.querySelectorAll('[data-thumb]')) {
      const id = el.dataset.thumb; if (el.querySelector('img')) continue;
      if (!has(thumbs, id)) thumbs[id] = await filmDo('readonly', ['thumb'], a => a.get(id)).catch(() => '') || '';
      if (thumbs[id] && !el.querySelector('img')) el.insertAdjacentHTML('afterbegin', `<img src="${esc(thumbs[id])}" alt="">`);
    }
  });
}
function filmField(v) {
  const c = v.c, on = v.film || c.video; if (!v.film && c.video) fillThumbs();
  return `<div class="field"><span>${L('プレイ動画', 'Video')}</span>${v.reading ? `<p class="busy" role="status">${L('動画を読んでいます', 'Reading the video')}</p>` : on ? `<div class="filmrow">${tile(v.film ? v.film.thumb : thumbs[c.id], v.film ? v.film.d : c.video.d, v.film ? '' : c.id)}<div><small class="num">${mb(v.film ? v.film.file.size : c.video.s)}</small><button type="button" class="btn" data-a="stfile">${L('選び直す', 'Change')}</button><button type="button" class="btn danger" data-a="stnofilm">${L('外す', 'Remove')}</button></div></div>`
    : `<button type="button" class="btn scanin" data-a="stfile">${svg('play', 22)}${L('端末の動画を貼る', 'Attach a video')}</button>`}<input type="file" id="stfile" accept="video/*" hidden></div>`;
}
const filmSheet = async id => {
  const c = db.clears.find(x => x.id === id), f = await filmGet(id);
  if (!f) return toast(L('この端末に動画がありません。記録を直す画面から貼り直せます', 'The video is not on this device. You can attach it again when editing'));
  const file = fileOf(c, f), url = URL.createObjectURL(file);
  open(`${stageName(c)} ${c.no}`, () => `<video class="shot" src="${url}" controls playsinline autoplay></video><button type="button" class="btn" data-a="stfilmsend">${svg('share', 18)}${L('動画を送る', 'Send the video')}<small class="num">${mb(file.size)}</small></button>`, { url, film: file });
};
const filmAct = {
  stfile: () => $('#stfile').click(), stnofilm: () => { keepStage(); view.film = null; view.c.video = null; drawKeep(); },
  stfilm: filmSheet, stfilmsend: () => view.film && give(view.film),
};
