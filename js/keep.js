/* アプリを更新しても、端末に入れた内容を残すための仕組み。
   1. 名前や目印を変えた英雄、マップなどは、data.js の RENAMED を見て新しい目印に直す
   2. 今の版が知らないもの（新しい版で足した英雄など）は捨てずに db.kept へ預け、読めるようになった版で元に戻す
   3. 版が変わった最初の1回だけ、更新前の内容をまるごと控える（BEFORE）
   4. 開いたままの画面が古いときは、更新の案内を出す */
'use strict';
const BEFORE = PRE + '.before', BROKEN = PRE + '.broken';
const has = (o, k) => !!o && Object.hasOwn(o, k), obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
const nowName = (kind, v) => { for (let i = 0; i < 9 && has(RENAMED[kind], v); i++) v = RENAMED[kind][v]; return v; };
/* 一覧にない英雄として手で足した名前（c:名前）は、その英雄が一覧に入ったら置き換える */
const nowHero = id => {
  if (typeof id !== 'string') return id;
  const own = id.startsWith('c:') && id.slice(2).trim().toLowerCase();
  return nowName('hero', own ? Object.values(PIECE).find(p => !p.mark && [p.ja, p.id, enName(p.id)].some(n => n.toLowerCase() === own))?.id || id : id);
};
const byHero = o => Object.fromEntries(Object.entries(obj(o)).map(([h, r]) => [nowHero(h), r]));
const formNow = f => {
  if (!f || typeof f !== 'object') return f;
  const side = o => Object.fromEntries(Object.entries(obj(o)).map(([t, h]) => [t, nowHero(h)])), s = f.spare && typeof f.spare === 'object' ? f.spare : null, was = has(MODES, nowName('mode', f.modeWas)) ? f.modeWas : '';
  return { ...f, map: nowName('map', f.map), ally: side(f.ally), foe: side(f.foe), art: nowName('art', f.art), foeArt: nowName('art', f.foeArt), mode: nowName('mode', was || f.mode), modeWas: was ? '' : f.modeWas, ...(s && { spare: { ally: side(s.ally), foe: side(s.foe), art: nowName('art', s.art), foeArt: nowName('art', s.foeArt) } }) };
};
/* 読み込む前の手直し。預けておいたものも、ここで一緒に戻す */
function carry(raw) {
  raw = obj(raw);
  const k = obj(raw.kept), roster = byHero(raw.roster), a = obj(raw.auto), saved = Array.isArray(raw.saved) ? raw.saved : [], ids = new Set(saved.map(f => f?.id));
  for (const [h, r] of Object.entries(byHero(k.roster))) {
    if (!roster[h]) roster[h] = r;
    else for (const x of ['e', 'c']) roster[h] = { ...roster[h], [x]: roster[h][x] ?? r[x] };
  }
  return {
    ...raw, roster, votes: byHero(raw.votes), saved: [...saved, ...(Array.isArray(k.saved) ? k.saved : []).filter(f => !ids.has(f?.id))].map(formNow), draft: raw.draft && formNow(raw.draft),
    ...(raw.auto && { auto: { ...a, mode: nowName('mode', a.mode), map: nowName('map', a.map), maps: Array.isArray(a.maps) ? a.maps.map(m => nowName('map', m)) : a.maps, foes: Array.isArray(a.foes) ? a.foes.map(t => Array.isArray(t) ? t.map(nowHero) : t) : a.foes, grow: Array.isArray(a.grow) ? a.grow.map(byHero) : a.grow, off: Array.isArray(a.off) ? a.off.map(nowHero) : a.off } }),
  };
}
/* 今の版で読めなかったものを選ぶ。roster と saved は、読めた分 */
function leftover(raw, roster, saved) {
  const k = { roster: {}, saved: [] }, ids = new Set(saved.map(f => f.id));
  for (const [h, r] of Object.entries(obj(raw.roster))) {
    if (!r || typeof r !== 'object' || !(raw.rosterV >= 3)) continue;
    const c = roster[h];
    if (!c || (r.k >= -2 && r.e != null && c.e === null) || (r.c && c.c === null)) k.roster[h] = r;
  }
  for (const f of raw.saved || []) if (f && okId(f.id) && f.map && !ids.has(f.id)) k.saved.push(f);
  return k;
}
/* 更新前の控え。1つ前の版の内容だけを持つ */
const before = () => { try { const b = JSON.parse(localStorage.getItem(BEFORE)); return b && typeof b.data === 'string' && Object.keys(JSON.parse(b.data)).length ? b : null; } catch { return null; } };
function keepBefore(text, app) {
  try { localStorage.setItem(BEFORE, JSON.stringify({ at: Date.now(), app: app || 0, data: text })); } catch { /* 空きがなければ控えは作らない。本体には触らない */ }
}
/* 今の内容と入れ替えるので、もう一度押せば戻る */
function swapBefore() {
  const b = before(), now = localStorage.getItem(KEY); if (!b) return;
  if (!confirm(L('更新前の内容に戻しますか？今の内容と入れ替わります。もう一度押すと元に戻ります。', 'Go back to the data from before the update? It swaps with what you have now, so you can swap again.'))) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(b.data), app: VERSION }));
    keepBefore(now, VERSION); location.reload();
  } catch { toast(L('戻せませんでした', 'Could not go back')); }
}
/* 開いたままの画面に、新しい版が出ていないかを見る。戻ってきたときに、10分に1回まで */
let lookedAt = Date.now();
async function lookNewer() {
  if (document.hidden || Date.now() - lookedAt < 6e5) return;
  lookedAt = Date.now();
  try {
    const n = +(await (await fetch('sw.js', { cache: 'no-store' })).text()).match(/afk-(?:board|dev)-(\d+)/)[1];
    if (n > VERSION) $('#newer').hidden = false;
  } catch { /* 電波がないときは、次に開いたときに見る */ }
}
document.addEventListener('visibilitychange', lookNewer);
/* 別のタブで入れた内容を、古い内容で消さないように読み直す */
window.addEventListener('storage', e => { if (e.key !== KEY || !e.newValue || sheet.open) return; load(); result = null; render(); });
