/* プレイ動画。端末の写真にある録画をそのまま貼り、端末の中（IndexedDB）に残す。
   外に出るのは、知り合いに「動画も見せる」を選んだときの、小さくした写しだけ（js/shrink.js と js/group.js）。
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
const fileOf = (c, f) => new File([f], `Stage_S${c.season}_${c.phase ? `P${c.phase}_` : ''}${c.kind === 'v' ? 'Vanguard' : 'Normal'}_${c.no}.${/quicktime/.test(f.type) ? 'mov' : /webm/.test(f.type) ? 'webm' : 'mp4'}`, { type: f.type || 'video/mp4' });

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
  if (view !== v) return; if (!v.pick) keepStage(); drawKeep();
  if (!v.c.team.length) filmTeam();   // まだ何も選んでいなければ、続けて編成も読む
}
/* 動画から、編成と配置を読む。始まりのほうで「戦闘」を押す前の画面を、終わりのほうで勝った後のダメージの画面を探す */
async function filmTeam() {
  const v = view; if (v.scan) return; if (!v.pick) keepStage(); const file = v.film?.file || await filmGet(v.c.id); if (!file || view !== v) return;
  v.scan = 'film'; v.done = 0; drawKeep(); $('#scanbar')?.scrollIntoView({ block: 'center' });
  const tick = scanTick(v), url = URL.createObjectURL(file), el = document.createElement('video'); let place = null, won = null, fight = null, calm = false;
  const wait = (name, go) => new Promise((ok, ng) => { const t = setTimeout(() => ng(new Error('slow')), 8000); el['on' + name] = () => { clearTimeout(t); ok(); }; el.onerror = () => { clearTimeout(t); ng(new Error('bad')); }; go(); });
  try {
    Object.assign(el, { muted: true, playsInline: true, preload: 'auto' }); await wait('loadeddata', () => { el.src = url; el.load(); });
    const d = el.duration, look = async t => { await wait('seeked', () => { el.currentTime = t; }); await tick(); return viewOf(el, el.videoWidth, el.videoHeight); };
    if (!Number.isFinite(d) || !el.videoWidth) throw new Error('bad');
    /* 同じ画面の縮んだもの（撮った直後の見本など）より、画面いっぱいで、番号と英雄がそろったものを選ぶ */
    const sure = x => x.cards.filter(c => c.h && !c.ask.hero).length, done = () => won && won.size > .9 && won.no && won.art && sure(won) === won.cards.length;
    const keep = x => { if (x && (!won || x.size > won.size * 1.05 || Math.abs(x.size / won.size - 1) < .05 && (!won.no && x.no || !won.art && x.art || x.cards.length > won.cards.length || x.cards.length === won.cards.length && sure(x) > sure(won)))) won = x; return !!x; };
    /* 前から見て、結果の画面、「戦闘」を押す前の画面、戦いの始まりを探す。戦いが見つかったら、そこで止める */
    const end = Math.min(d, 30);
    for (let t = .1, n = 0; t < end && !fight; n++, t += won || n > 8 ? .4 : .5) {
      const o = await look(t); v.done = t / end * .6;
      if (done() ? scTabs(o.px) : keep(await viewWon(o, tick))) { calm = true; continue; }
      if (!place && !won && n < 12 && (place = await viewPlace(o, tick))) { calm = true; continue; }
      if (!scBars(o.px)) { calm = true; continue; }
      if (!calm) continue;   // 戦いの途中から始まる録画では、もう動いているので使わない
      /* 帯が出てから動き出すまでは短いので、少し戻って細かく見る */
      const list = []; let cv = null, most = 0;
      for (let q = Math.max(0, t - .9), from = -1; q < Math.min(d, t + 1) && (from < 0 || q - from < .75); q += .1) { const p = await look(q), f = scBars(p.px); if (!f) continue; if (from < 0) from = q; f.at = q - from; list.push(f); const m = Object.keys(f.mine).length; if (m > most) { most = m; cv = p.cv; }  }
      fight = cv && viewFight(cv, list);
    }
    v.done = .6; if (!place && !fight) for (const t of [.1, .6]) if (t < d && !place) place = await viewPlace(await look(t), tick, true);   // 画面の縦の長さがちがう端末
    /* 結果の画面が前になければ、後ろから戻りながら探す */
    for (let t = d - .15, n = 0, late = 0, got = !!won; !got && t > 0 && n < 50 && late < 5; n++, t -= n < 24 ? .6 : 1.5) { keep(await viewWon(await look(t), tick)); if (won) { late++; if (done() && late > 1) break; } v.done = Math.min(.97, .6 + n / 50 * .37); }
  } catch { if (view !== v) return; } finally { el.removeAttribute('src'); el.load(); URL.revokeObjectURL(url); v.scan = ''; }
  if (view !== v) return; if (!v.pick) keepStage();
  const r = joinRead(joinRead(won, place), fight); if (r) useRead(v, r); else { drawKeep(); toast(L('動画に、結果の画面とリプレイの始まりが見つかりませんでした', 'No result screen or start of a replay was found in the video')); }
  if (v.seen.length) v.later = true; else await filmUlts();   // 続けて、必殺のタイミングも読む。英雄を聞いているときは、答えた後に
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
  return `<div class="field"><span>${L('プレイ動画', 'Video')}</span>${v.reading ? `<p class="busy" role="status">${L('動画を読んでいます', 'Reading the video')}</p>` : on ? `<div class="filmrow">${tile(v.film ? v.film.thumb : thumbs[c.id], v.film ? v.film.d : c.video.d, v.film ? '' : c.id)}<div><small class="num">${mb(v.film ? v.film.file.size : c.video.s)}</small><button type="button" class="btn" data-a="stfile">${L('選び直す', 'Change')}</button><button type="button" class="btn danger" data-a="stnofilm">${L('外す', 'Remove')}</button></div></div>${v.scan ? '' : `<button type="button" class="btn scanin" data-a="stfilmread">${svg('camera', 22)}${L('動画から読み直す', 'Read the video again')}</button>`}`
    : `<button type="button" class="btn scanin" data-a="stfile">${svg('play', 22)}${L('録画を貼って読む', 'Read a recording')}<span class="tag real">${L('おすすめ', 'Best')}</span></button>`}<input type="file" id="stfile" accept="video/*" hidden></div>`;
}
const filmSheet = async id => {
  const c = db.clears.find(x => x.id === id), f = await filmGet(id);
  if (!f) return toast(L('この端末に動画がありません。記録を直す画面から貼り直せます', 'The video is not on this device. You can attach it again when editing'));
  const file = fileOf(c, f), url = URL.createObjectURL(file);
  open(`${stageName(c)} ${c.no}`, () => `<video class="shot" src="${url}" controls playsinline autoplay></video><button type="button" class="btn" data-a="stfilmsend">${svg('share', 18)}${L('動画を送る', 'Send the video')}<small class="num">${mb(file.size)}</small></button>`, { url, film: file });
};
const filmAct = {
  stfile: () => $('#stfile').click(), stnofilm: () => { keepStage(); view.film = null; view.c.video = null; if (view.c.film) view.c.film.old = 1; drawKeep(); },
  stfilmread: filmTeam, stfilm: filmSheet, stfilmsend: () => view.film && give(view.film),
};
