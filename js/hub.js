/* みんなの投票と、ステージの記録を集める窓口。
   HUB が空のうちは、投票も記録も端末の中だけに残る。集める場所（server/Code.gs を置いた住所）を HUB に入れると、
   「送る」を押したものだけが送られ、集計がみんなの画面に出る。育成、保存した編成、メモは送らない。 */
'use strict';
let HUB = '';
const GRADES = ['S+', 'S', 'A+', 'A', 'B', 'C'];
/* ティアを付ける場面。分け方は Prydwen のティア表と同じ */
const FIELDS = { a: L('ステージ', 'Stages'), d: L('幻影の域', 'Dream Realm'), e: L('幻影の域 エンドレス', 'Dream Realm Endless'), p: 'PvP' };
const FIELDS_S = { a: L('ステージ', 'Stages'), d: L('幻影', 'Dream'), e: L('エンドレス', 'Endless'), p: 'PvP' };
const HUBKEY = PRE + '.hub', IDKEY = PRE + '.id', NOTEKEY = PRE + '.notes', FEW = 3;   // FEW 人に満たない集計は、参考として薄く出す

/* ---------- 端末の中の投票 ---------- */
const cleanVotes = o => Object.fromEntries(Object.entries(obj(o)).map(([h, v]) => [nowHero(h), Object.fromEntries(Object.entries(obj(v)).filter(([k, g]) => has(FIELDS, k) && GRADES.includes(g)))]).filter(([h, v]) => typeof h === 'string' && Object.keys(v).length));
const flatVotes = o => JSON.stringify(Object.keys(o).sort().map(h => [h, Object.keys(FIELDS).map(k => o[h][k] || '')]));
const nVotes = o => Object.values(o).reduce((n, v) => n + Object.keys(v).length, 0);
/* まだ送っていない、または送った後に変えたか */
const unsent = () => !!HUB && flatVotes(db.votes) !== (db.sent || '[]');
function setVote(h, k, g) {
  const v = db.votes[h] ||= {};
  if (v[k] === g) delete v[k]; else v[k] = g;
  if (!Object.keys(v).length) delete db.votes[h];
  store();
}

/* ---------- 手元の英雄メモ。本人が読み込んだファイルの中身で、この端末にだけ置く。書き出しにも入れない ---------- */
let notes = { by: '', heroes: {} };
const cleanNotes = o => ({ by: str(obj(o).by, 60), heroes: Object.fromEntries(Object.entries(obj(obj(o).heroes)).map(([h, x]) => [nowHero(h), { t: Object.fromEntries(Object.entries(obj(obj(x).t)).filter(([k, g]) => has(FIELDS, k) && GRADES.includes(g))), n: str(obj(x).n, 2000) }]).filter(([h, x]) => h === 'Twins' || has(PIECE, h))) });
function loadNotes() { try { notes = cleanNotes(JSON.parse(localStorage.getItem(NOTEKEY) || '{}')); } catch { /* 読めないときは、ないものとする */ } }
function keepNotes(raw) {
  const c = cleanNotes(raw), n = Object.keys(c.heroes).length; if (!n) return 0;
  try { localStorage.setItem(NOTEKEY, JSON.stringify(c)); } catch { toast(L('保存できませんでした。端末の空きが足りないようです', 'Could not save. The device may be out of space')); return -1; }
  notes = c; return n;
}

/* ---------- 集計を受け取る ---------- */
let crowd = { at: 0, votes: {}, clears: [] };
const cleanCrowd = o => ({ at: +o.at || 0, votes: Object.fromEntries(Object.entries(obj(o.votes)).filter(([h]) => h === 'Twins' || has(PIECE, h)).map(([h, v]) => [h, Object.fromEntries(Object.entries(obj(v)).filter(([k, x]) => has(FIELDS, k) && Array.isArray(x) && x[1] > 0 && x[0] >= 0 && x[0] <= 5 * x[1]))])), clears: (Array.isArray(o.clears) ? o.clears : []).map(cleanClear).filter(Boolean) });
/* 平均をいちばん近い段に直す。0 が S+、5 が C */
const crowdOf = (h, k) => { const x = crowd.votes[h]?.[k]; return x ? { g: GRADES[Math.round(x[0] / x[1])], n: x[1], few: x[1] < FEW } : null; };
let asking = false;
async function hubGet(now) {
  if (!HUB || asking || (!now && Date.now() - crowd.at < 6e5)) return;
  asking = true;
  try {
    const r = await (await fetch(HUB)).json();
    if (!r.ok) throw 0;
    crowd = cleanCrowd({ ...r, at: Date.now() });
    try { localStorage.setItem(HUBKEY, JSON.stringify(crowd)); } catch { /* 空きがなければ、次に開いたときにまた受け取る */ }
    if (['heroes', 'stage'].includes(tab)) redraw();
    if (view?.h && sheet.open) drawKeep();
  } catch { /* 電波がないときは、前に受け取った分を見せる */ }
  asking = false;
}
function loadCrowd() { if (HUB) try { crowd = cleanCrowd(JSON.parse(localStorage.getItem(HUBKEY) || '{}')); } catch { /* 次に受け取る */ } }
/* 入力の途中を消さないように、後ろの画面だけを描き直す */
const redraw = () => { if (document.activeElement?.closest('#app input')) return; const y = scrollY; render(); scrollTo(0, y); };

/* ---------- 送る。押したときだけ ---------- */
function myId() {
  let id = ''; try { id = localStorage.getItem(IDKEY) || ''; } catch { /* 下で作る */ }
  if (!/^[a-f0-9]{32}$/.test(id)) { id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); localStorage.setItem(IDKEY, id); }
  return id;
}
async function hubSend(body) {
  try {
    const r = await (await fetch(HUB, { method: 'POST', body: JSON.stringify({ dev: myId(), ...body }) })).json();
    if (r.ok) { hubGet(true); return r; }
    toast(r.why === 'many' ? L('送れる数を超えています', 'You have sent too many') : L('送れませんでした。もう一度押してください', 'Could not send. Please try again'));
  } catch { toast(L('送れませんでした。電波を確かめて、もう一度押してください', 'Could not send. Check your connection and try again')); }
  return null;
}
let sending = false;
async function once(fn) { if (sending) return; sending = true; document.body.classList.add('sending'); try { await fn(); } finally { sending = false; document.body.classList.remove('sending'); } }
const hubAct = {
  sendvotes: () => once(async () => {
    const now = flatVotes(db.votes);
    if (await hubSend({ votes: db.votes })) { db.sent = now; store(); toast(L('投票しました。ありがとうございます', 'Vote sent. Thank you')); if (view) drawKeep(); redraw(); }
  }),
};
