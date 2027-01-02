/* 開発版だけのお試し。server/Code.gs を、この端末の中で動かす。tools/dev.js が組み立てて dev/js/trial.js に置く。本番には入らない。 */
'use strict';
const trialHub = (() => {
  const KEEP = 'afk-dev.trial'; let books = {};
  try { books = JSON.parse(localStorage.getItem(KEEP))?.books || {}; if (!Array.isArray(books.b)) books = {}; } catch { /* 初めから */ }
  const save = () => { try { localStorage.setItem(KEEP, JSON.stringify({ books })); } catch { /* 空きがない */ } };
  const sheetOf = s => ({ setName(n) { s.name = n; return this; }, getName: () => s.name, appendRow(r) { s.rows.push(r.map(x => x instanceof Date ? x.getTime() : x)); return this; }, getDataRange: () => ({ getValues: () => s.rows.map(r => [...r]) }), getRange: (r, c, h, w) => ({ setValues: v => { for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) s.rows[r - 1 + i][c - 1 + j] = v[i][j]; } }), deleteRow: r => s.rows.splice(r - 1, 1) });
  const b = () => books.b ||= [];
  const SpreadsheetApp = { getActiveSpreadsheet: () => ({ insertSheet: name => { b().push({ name, rows: [] }); return sheetOf(b().at(-1)); }, getSheetByName: n => { const s = b().find(x => x.name === n); return s && sheetOf(s); } }) };
  const CacheService = { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) }, LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) };
  const ContentService = { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; } }) }, Logger = { log() {} };
  /* お試しの中だけの目印なので、本物の SHA-256 は使わない */
  /* ドライブのまね。中身はこの端末の IndexedDB に置き、窓口が動く前に読み込んでおく */
  const files = new Map(), props = {}, PropertiesService = { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) }, ScriptApp = { getOAuthToken: () => '' };
  const UrlFetchApp = { fetch: (u, o) => {
    const id = u.match(/files\/([\w-]+)/)?.[1], res = (code, body) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(body || {}), getContent: () => body });
    if (!id) { const n = 't' + crypto.randomUUID(); files.set(n, { dir: JSON.parse(o.payload).mimeType.includes('folder') }); return res(200, { id: n }); }
    if (o.method === 'delete') { files.delete(id); filmDrop('trial:' + id); return res(204); }
    if (!files.has(id)) return res(404); if (o.method === 'patch') { files.get(id).data = o.payload; filmPut('trial:' + id, { file: new Blob([o.payload]) }); return res(200, { id }); }
    if (u.includes('alt=media')) { const [, a, b] = o.headers.Range.match(/(\d+)-(\d+)/); return res(206, files.get(id).data.subarray(+a, +b + 1)); } return res(200, { trashed: false });
  } };
  const warm = async () => { for (const s of b()) for (const r of s.rows) { let f = ''; try { f = JSON.parse(r[6]).f; } catch { continue; } if (f && !files.has(f)) { const x = await filmGet('trial:' + f); if (x) files.set(f, { data: new Uint8Array(await x.arrayBuffer()) }); } } };
  const Utilities = { newBlob: x => ({ getBytes: () => x }), base64Decode: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), base64Encode: x => { let s = ''; for (let i = 0; i < x.length; i += 9e3) s += String.fromCharCode(...x.subarray(i, i + 9e3)); return btoa(s); }, getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 1 }, computeDigest: (_, s) => Array.from({ length: 32 }, (_, i) => { let h = i * 7919 + 17; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h >>> 8 & 255) - 128; }) };
  /** @OnlyCurrentDoc */
/* ステージの記録を受け取る窓口。Google Apps Script に貼って使う。置き方は README の「ステージの記録を集める」。
   受け取ったものは、置いた人の表の「記録」に入る。
   端末の番号（dev）は、自分の分だけを直したり取り下げたりするために使い、返事には入れない。
   記録を隠すときは、表の「記録」で、その行の「隠す」に 1 と入れる。
   知り合いだけの記録は、グループの番号（code）を送ってきた人にだけ返す。番号は59ビットの乱数で、表には元に戻せない形で残す。
   表を置いた人は、知り合いだけの記録の中身も見られる。
   知り合いだけの記録には、小さくした動画を1本付けられる。動画は、置いた人のドライブに作る「AFK Tactica 動画」フォルダに入る。
   動画に共有のリンクは付けない。グループの番号を送ってきた人にだけ、この窓口が中身を読んで返す。
   ドライブで触れるのは、このスクリプトが自分で作ったファイルだけ（server/appsscript.json の drive.file）。 */
/* 投票を集めるときは true にする（js/hub.js の VOTES も） */
var VOTES = false;
/* みんなに公開した記録を受け取り、返すときは true にする（js/group.js の PUBLIC も） */
var PUBLIC = false;
/* 動画の上限。1本の大きさ、1台ごとの本数、全体の本数と大きさ、1時間に増やせる本数 */
var MAXFILM = 6e6, MYFILMS = 12, ALLFILMS = 150, ALLBYTES = 500e6, HOURFILMS = 40, PART = 3e6;
/* 全体の件数と、1時間に増やせる件数。端末の番号は作り直せるので、1台ごとの上限だけでは足りない */
var MAXROWS = 3000, MAXHOUR = 200, MAXSEE = 200;
var CODE = /^[a-hjkmnp-z2-9]{12}$/;
var FIELDS = ['a', 'd', 'e', 'p'], GRADES = ['S+', 'S', 'A+', 'A', 'B', 'C'], MAXCLEAR = 40;
/* 動画のサイトだけを受け取る。ほかの行き先は、知らない人のリンクをみんなに見せることになるので受け取らない */
var SITES = /^https:\/\/((www\.|m\.)?youtube\.com|youtu\.be|(www\.|m\.)?bilibili\.com|b23\.tv|(www\.)?(x|twitter)\.com|(www\.)?twitch\.tv|(www\.)?nicovideo\.jp|(www\.)?tiktok\.com)\/[\w\-.~\/?=&%@#+]{1,250}$/;
var NAME = /^[A-Za-z][\w&'. -]{0,39}$/;

/* 記録を入れる表。このスクリプトを開いた表の中に作る。上の @OnlyCurrentDoc で、使う許可をこの表だけに絞っている */
function sheet_(name) {
  var b = SpreadsheetApp.getActiveSpreadsheet(), s = b.getSheetByName(name); if (s) return s;
  s = b.insertSheet(name); s.appendRow(name === '投票' ? ['端末', '日時', '中身'] : ['番号', '端末', '日時', '隠す', '見せる相手', '中身', '動画']); return s;
}
/* 置いた直後と、貼り直した後に1回だけ押す。表とフォルダを作り、使う許可を求め、動画を入れて読んで消せるかを確かめる */
function setup() {
  sheet_('記録').getRange(1, 7, 1, 1).setValues([['動画']]);
  var id = save_('確認用', Utilities.newBlob([1, 2, 3], 'video/mp4')), n = load_(id, 0, 2).length; if (!gone_(id) || n !== 3) throw new Error('ドライブの確認に失敗しました');
  console.log('準備ができました');
}

/* ---------- 動画を入れるドライブ。許可をこのスクリプトが作ったファイルだけに絞るため、DriveApp は使わない ---------- */
function drive_(path, o) {
  o = o || {}; o.headers = o.headers || {}; o.headers.Authorization = 'Bearer ' + ScriptApp.getOAuthToken(); o.muteHttpExceptions = true;
  return UrlFetchApp.fetch('https://www.googleapis.com/' + path, o);
}
function json_(r) { if (r.getResponseCode() !== 200) throw new Error('drive ' + r.getResponseCode()); return JSON.parse(r.getContentText()); }
function make_(meta) { return json_(drive_('drive/v3/files?fields=id', { method: 'post', contentType: 'application/json', payload: JSON.stringify(meta) })).id; }
function folder_() {
  var k = PropertiesService.getScriptProperties(), id = k.getProperty('folder');
  if (id) { var r = drive_('drive/v3/files/' + id + '?fields=trashed'); if (r.getResponseCode() === 200 && !JSON.parse(r.getContentText()).trashed) return id; if (r.getResponseCode() !== 200 && r.getResponseCode() !== 404) throw new Error('drive'); }
  id = make_({ name: 'AFK Tactica 動画', mimeType: 'application/vnd.google-apps.folder' }); k.setProperty('folder', id); return id;
}
function save_(name, blob) {
  var id = make_({ name: name + '.mp4', mimeType: 'video/mp4', parents: [folder_()] });
  try { json_(drive_('upload/drive/v3/files/' + id + '?uploadType=media&fields=id', { method: 'patch', contentType: 'video/mp4', payload: blob.getBytes() })); } catch (e) { gone_(id); throw e; }
  return id;
}
function load_(id, a, b) { var r = drive_('drive/v3/files/' + id + '?alt=media', { headers: { Range: 'bytes=' + a + '-' + b } }); if (r.getResponseCode() !== 206 && r.getResponseCode() !== 200) throw new Error('drive'); var c = r.getContent(); return c.length > b - a + 1 ? c.slice(a, b + 1) : c; }
/* ゴミ箱に残さず、すぐに消す。もうなければ、消えたものとする */
function gone_(id) { var n = drive_('drive/v3/files/' + id, { method: 'delete' }).getResponseCode(); return n === 204 || n === 200 || n === 404; }
function film_(r) { var f = r[6] && parse_(r[6]); return f && f.f ? f : null; }

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rows_(name) { return sheet_(name).getDataRange().getValues().slice(1); }
function key_(code) { return 'g' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, code).slice(0, 16).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
/* 見せる相手がちょうど同じ記録だけを、新しいものから */
function seen_(list, to, max) {
  var out = [];
  for (var i = list.length - 1; i >= 0 && out.length < max; i--) { var r = list[i], x = r[4] === to && !r[3] && parse_(r[5]); if (x) { x.id = String(r[0]); x.at = new Date(r[2]).getTime(); var f = to !== 'all' && film_(r); if (f) x.film = { s: f.s, d: f.d, v: f.f.slice(-6) }; out.push(x); } }
  return out;
}
function parse_(s) { try { return JSON.parse(s); } catch (e) { return null; } }

/* 止まったときに、置いた場所の中身が分かる画面を出さない */
function safe_(fn) { try { return fn(); } catch (e) { return out_({ ok: false, why: 'stop' }); } }
function doGet() { return safe_(get_); }
function doPost(e) { return safe_(function () { return post_(e); }); }

function get_() {
  var c = CacheService.getScriptCache(), had = c.get('all'); if (had) return ContentService.createTextOutput(had).setMimeType(ContentService.MimeType.JSON);
  var votes = {};
  if (VOTES) rows_('投票').forEach(function (r) {
    var v = parse_(r[2]) || {};
    Object.keys(v).forEach(function (h) { Object.keys(v[h]).forEach(function (k) { var t = votes[h] = votes[h] || {}, x = t[k] = t[k] || [0, 0]; x[0] += GRADES.indexOf(v[h][k]); x[1]++; }); });
  });
  var clears = PUBLIC ? seen_(rows_('記録'), 'all', 400) : [];
  var s = JSON.stringify({ ok: true, votes: votes, clears: clears });
  try { c.put('all', s, 60); } catch (e) { /* 大きすぎるときは、控えずに毎回作る */ }
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

function cleanVotes_(o) {
  var out = {};
  Object.keys(o || {}).slice(0, 400).forEach(function (h) {
    if (!NAME.test(h)) return;
    FIELDS.forEach(function (k) { if (o[h] && GRADES.indexOf(o[h][k]) >= 0) (out[h] = out[h] || {})[k] = o[h][k]; });
  });
  return out;
}
function int_(v, a, b) { return typeof v === 'number' && Math.floor(v) === v && v >= a && v <= b; }
function tiles_(l) { return (Array.isArray(l) ? l : []).filter(function (t, i) { return int_(t, 1, 45) && l.indexOf(t) === i; }).slice(0, 15); }
/* メモは自由に書けるので、知り合いだけのときに限って受け取る */
function cleanClear_(c, all) {
  if (!c || ['n', 'v'].indexOf(c.kind) < 0 || !int_(c.no, 1, 99999) || !int_(c.season, 1, 998) || !Array.isArray(c.team)) return null;
  var team = c.team.filter(function (h, i) { return typeof h === 'string' && NAME.test(h) && c.team.indexOf(h) === i; }), help = typeof c.help === 'string' && NAME.test(c.help) && team.indexOf(c.help) < 0 ? c.help : '', grow = {};
  if (!team.length || team.length > 5 || team.length !== c.team.length) return null;
  team.concat(help || []).forEach(function (h) { var r = c.grow && c.grow[h]; if (r && int_(r.k, -4, 4)) grow[h] = { k: r.k, e: int_(r.e, 0, 29) ? r.e : null, c: typeof r.c === 'string' && /^[A-Za-z]{1,20}$/.test(r.c) ? r.c : null }; });
  var pos = {}; Object.keys(c.pos || {}).slice(0, 12).forEach(function (t) { if (int_(+t, 1, 45) && typeof c.pos[t] === 'string' && NAME.test(c.pos[t])) pos[+t] = c.pos[t]; });
  var x = { season: c.season, kind: c.kind, phase: int_(c.phase, 1, 3) ? c.phase : 0, no: c.no, team: team, help: help, art: typeof c.art === 'string' && /^[A-Za-z]{1,30}$/.test(c.art) ? c.art : '', grow: grow, url: typeof c.url === 'string' && SITES.test(c.url) ? c.url : '', pos: pos, foes: tiles_(c.foes), wed: tiles_(c.wed) };
  if (!all && typeof c.note === 'string' && c.note) x.note = c.note.slice(0, 200);
  return x;
}

function post_(e) {
  var raw = e && e.postData && e.postData.contents; if (!raw || raw.length > MAXFILM * 1.34 + 2000) return out_({ ok: false, why: 'bad' });
  var o = parse_(raw); if (!o || raw.length > 40000 && !o.film || !/^[a-f0-9]{32}$/.test(o.dev)) return out_({ ok: false, why: 'bad' });
  var code = function (x) { return typeof x === 'string' && CODE.test(x); };
  /* 知り合いだけの記録を読む。番号がちがっても「ない」とは言わず、空で返す */
  if (o.see) {
    if (!Array.isArray(o.see) || !o.see.length || o.see.length > 5 || !o.see.every(code)) return out_({ ok: false, why: 'bad' });
    var all = rows_('記録'), got = {}; o.see.forEach(function (x) { got[x] = seen_(all, key_(x), MAXSEE); });
    return out_({ ok: true, groups: got, film: MAXFILM });
  }
  if (o.play) return play_(o, code);
  if (o.film) return put_(o);
  var lock = LockService.getScriptLock(); if (!lock.tryLock(8000)) return out_({ ok: false, why: 'busy' });
  try {
    var sh, list, i, n = 0, hour = 0, had = -1, fresh = function () { CacheService.getScriptCache().remove('all'); };
    if (o.votes && VOTES) {
      var v = cleanVotes_(o.votes); sh = sheet_('投票'); list = rows_('投票');
      for (i = 0; i < list.length && list[i][0] !== o.dev; i++);
      if (i < list.length) sh.getRange(i + 2, 1, 1, 3).setValues([[o.dev, new Date(), JSON.stringify(v)]]); else sh.appendRow([o.dev, new Date(), JSON.stringify(v)]);
      fresh(); return out_({ ok: true });
    }
    sh = sheet_('記録'); list = rows_('記録');
    /* 公開する、知り合いに見せる、中身や相手を変える。id は、前に出した自分の記録 */
    if (o.clear) {
      var c = cleanClear_(o.clear, o.to === 'all'); if (!c || o.to === 'all' && !PUBLIC || o.to !== 'all' && !code(o.to)) return out_({ ok: false, why: 'bad' });
      var body = JSON.stringify(c), to = o.to === 'all' ? 'all' : key_(o.to), now = Date.now();
      for (i = 0; i < list.length; i++) {
        if (now - new Date(list[i][2]).getTime() < 36e5) hour++;
        if (list[i][1] !== o.dev) continue;
        n++; if (String(list[i][0]) === o.id) had = i; else if (!o.id && had < 0 && list[i][4] === to && list[i][5] === body) return out_({ ok: true, id: String(list[i][0]) });
      }
      if (had >= 0) { if (to === 'all' && !cut_(sh, had, list[had])) return out_({ ok: false, why: 'stop' }); sh.getRange(had + 2, 5, 1, 2).setValues([[to, body]]); fresh(); return out_({ ok: true, id: o.id, film: MAXFILM }); }
      if (n >= MAXCLEAR) return out_({ ok: false, why: 'many' });
      if (list.length >= MAXROWS || hour >= MAXHOUR) return out_({ ok: false, why: 'full' });
      var id = 'h' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
      sh.appendRow([id, o.dev, new Date(), '', to, body]); fresh(); return out_({ ok: true, id: id, film: MAXFILM });
    }
    /* 1件を取り下げる。グループから抜けるときは、そのグループに出した自分の分を全部取り下げる */
    if (typeof o.drop === 'string' || code(o.leave)) {
      var g = o.leave && key_(o.leave);
      for (i = list.length - 1; i >= 0; i--) if (list[i][1] === o.dev && (g ? list[i][4] === g : String(list[i][0]) === o.drop)) { if (!cut_(sh, i, list[i])) return out_({ ok: false, why: 'stop' }); sh.deleteRow(i + 2); }
      fresh(); return out_({ ok: true });
    }
    /* 動画だけを取り下げる */
    if (typeof o.nofilm === 'string') {
      for (i = 0; i < list.length; i++) if (list[i][1] === o.dev && String(list[i][0]) === o.nofilm && !cut_(sh, i, list[i])) return out_({ ok: false, why: 'stop' });
      return out_({ ok: true });
    }
    return out_({ ok: false, why: 'bad' });
  } finally { lock.releaseLock(); }
}

/* 動画を消して、表からも外す。消せなければ false を返し、表はそのままにして、もう一度試せるようにする */
function cut_(sh, i, r) { var f = film_(r); if (!f) return true; if (!gone_(f.f)) return false; sh.getRange(i + 2, 7, 1, 1).setValues([['']]); return true; }
function mine_(list, o) { for (var i = 0; i < list.length; i++) if (list[i][1] === o.dev && String(list[i][0]) === o.film.id) return i; return -1; }
/* 自分が知り合いに見せている記録に、動画を1本付ける。前の動画は消す。MP4 でないものは受け取らない */
function put_(o) {
  var m = o.film; if (!m || typeof m.id !== 'string' || typeof m.data !== 'string' || !int_(Math.round(m.d), 1, 600)) return out_({ ok: false, why: 'bad' });
  var bytes; try { bytes = Utilities.base64Decode(m.data); } catch (e) { return out_({ ok: false, why: 'bad' }); }
  if (bytes.length < 1000 || bytes.length > MAXFILM || String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]) !== 'ftyp') return out_({ ok: false, why: 'bad' });
  var list = rows_('記録'), at = mine_(list, o), now = Date.now(), my = 0, all = 0, size = 0, hour = 0; if (at < 0 || list[at][4] === 'all') return out_({ ok: false, why: 'bad' });
  list.forEach(function (r, i) { var f = film_(r); if (!f || i === at) return; all++; size += f.s; if (r[1] === o.dev) my++; if (now - f.t < 36e5) hour++; });
  if (my >= MYFILMS) return out_({ ok: false, why: 'films' });
  if (all >= ALLFILMS || size + bytes.length > ALLBYTES || hour >= HOURFILMS) return out_({ ok: false, why: 'full' });
  var id = save_(m.id, Utilities.newBlob(bytes, 'video/mp4')), lock = LockService.getScriptLock(), kept = false;
  try {
    if (!lock.tryLock(20000)) return out_({ ok: false, why: 'busy' });
    /* 入れている間に取り下げられていたら、付けずに消す */
    var sh = sheet_('記録'); list = rows_('記録'); at = mine_(list, o); if (at < 0 || list[at][4] === 'all' || !cut_(sh, at, list[at])) return out_({ ok: false, why: 'stop' });
    sh.getRange(at + 2, 7, 1, 1).setValues([[JSON.stringify({ f: id, s: bytes.length, d: Math.round(m.d), t: now })]]); kept = true; return out_({ ok: true });
  } finally { lock.releaseLock(); if (!kept) gone_(id); }
}
/* グループの番号が合う記録の動画を、少しずつ返す。番号がちがうときも、ないときも、同じ返事にする */
function play_(o, code) {
  if (typeof o.play !== 'string' || !code(o.code) || !int_(o.from, 0, MAXFILM)) return out_({ ok: false, why: 'bad' });
  var to = key_(o.code), f = null; rows_('記録').forEach(function (r) { if (String(r[0]) === o.play && r[4] === to && !r[3]) f = film_(r); });
  if (!f || o.from >= f.s) return out_({ ok: false, why: 'none' });
  return out_({ ok: true, size: f.s, data: Utilities.base64Encode(load_(f.f, o.from, Math.min(f.s, o.from + PART) - 1)) });
}

  const ask = o => { const r = JSON.parse((o ? doPost({ postData: { contents: JSON.stringify(o) } }) : doGet()).s); save(); return r; };
  if (!books.b) for (const [i, team, help, art, no] of [[1, ['Rolan', 'Frieren', 'Himmel', 'Saida', 'Contess'], '', 'Candleflame', 901], [2, ['Senea', 'Alna', 'Zorya', 'Evie', 'Daimon'], 'Rolan', 'Tidesurge', 915]]) ask({ dev: String(i).repeat(32), to: 'all', clear: { season: 8, kind: i > 1 ? 'v' : 'n', phase: i, no, team, help, art, grow: {}, url: '', pos: {}, foes: [], wed: [] } });
  return async o => { await new Promise(r => setTimeout(r, 250)); await warm(); return ask(o); };
})();
