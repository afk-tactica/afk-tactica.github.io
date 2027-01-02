/* 開発版だけのお試し。server/Code.gs を、この端末の中で動かす。tools/dev.js が組み立てて dev/js/trial.js に置く。本番には入らない。 */
'use strict';
const trialHub = (() => {
  const KEEP = 'afk-dev.trial'; let books = {}, props = {};
  try { ({ books, props } = JSON.parse(localStorage.getItem(KEEP)) || { books, props }); } catch { /* 初めから */ }
  const save = () => { try { localStorage.setItem(KEEP, JSON.stringify({ books, props })); } catch { /* 空きがない */ } };
  const sheetOf = s => ({ setName(n) { s.name = n; return this; }, getName: () => s.name, appendRow(r) { s.rows.push(r.map(x => x instanceof Date ? x.getTime() : x)); return this; }, getDataRange: () => ({ getValues: () => s.rows.map(r => [...r]) }), getRange: (r, c, h, w) => ({ setValues: v => { for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) s.rows[r - 1 + i][c - 1 + j] = v[i][j]; } }), deleteRow: r => s.rows.splice(r - 1, 1) });
  const bookOf = (id, b = books[id]) => ({ getSheets: () => b.map(sheetOf), insertSheet: name => { b.push({ name, rows: [] }); return sheetOf(b.at(-1)); }, getSheetByName: n => sheetOf(b.find(s => s.name === n)), getId: () => id, getUrl: () => '' });
  const SpreadsheetApp = { create: id => { books[id] = [{ name: '', rows: [] }]; return bookOf(id); }, openById: id => bookOf(id) };
  const PropertiesService = { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) };
  const CacheService = { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) }, LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) };
  const ContentService = { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; } }) }, Logger = { log() {} };
  /* お試しの中だけの目印なので、本物の SHA-256 は使わない */
  const Utilities = { getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 1 }, computeDigest: (_, s) => Array.from({ length: 32 }, (_, i) => { let h = i * 7919 + 17; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h >>> 8 & 255) - 128; }) };
  /* みんなの投票と、AFKステージの記録を受け取る窓口。Google Apps Script に貼って使う。置き方は README の「みんなの投票と記録を集める」。
   受け取ったものは、置いた人のドライブにできる表「AFK Tactica 集計」に入る。
   端末の番号（dev）は、自分の分だけを直したり取り下げたりするために使い、返事には入れない。
   記録を隠すときは、表の「記録」で、その行の「隠す」に 1 と入れる。
   知り合いだけの記録は、グループの番号（code）を送ってきた人にだけ返す。番号は59ビットの乱数で、表には元に戻せない形で残す。
   表を置いた人は、知り合いだけの記録の中身も見られる。 */
/* 投票を集めるときは true にする（js/hub.js の VOTES も） */
var VOTES = false;
/* 全体の件数と、1時間に増やせる件数。端末の番号は作り直せるので、1台ごとの上限だけでは足りない */
var MAXROWS = 3000, MAXHOUR = 200, MAXSEE = 200;
var CODE = /^[a-hjkmnp-z2-9]{12}$/;
var FIELDS = ['a', 'd', 'e', 'p'], GRADES = ['S+', 'S', 'A+', 'A', 'B', 'C'], MAXCLEAR = 40;
/* 動画のサイトだけを受け取る。ほかの行き先は、知らない人のリンクをみんなに見せることになるので受け取らない */
var SITES = /^https:\/\/((www\.|m\.)?youtube\.com|youtu\.be|(www\.|m\.)?bilibili\.com|b23\.tv|(www\.)?(x|twitter)\.com|(www\.)?twitch\.tv|(www\.)?nicovideo\.jp|(www\.)?tiktok\.com)\/[\w\-.~\/?=&%@#+]{1,250}$/;
var NAME = /^[A-Za-z][\w&'. -]{0,39}$/;

function book_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('BOOK'), b;
  if (id) return SpreadsheetApp.openById(id);
  b = SpreadsheetApp.create('AFK Tactica 集計');
  b.getSheets()[0].setName('投票').appendRow(['端末', '日時', '中身']);
  b.insertSheet('記録').appendRow(['番号', '端末', '日時', '隠す', '見せる相手', '中身']);
  p.setProperty('BOOK', b.getId());
  return b;
}
/* 置いた直後に1回だけ押す。表を作り、使う許可を求める */
function setup() { Logger.log(book_().getUrl()); }

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rows_(name) { return book_().getSheetByName(name).getDataRange().getValues().slice(1); }
function key_(code) { return 'g' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, code).slice(0, 16).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
/* 見せる相手がちょうど同じ記録だけを、新しいものから */
function seen_(list, to, max) {
  var out = [];
  for (var i = list.length - 1; i >= 0 && out.length < max; i--) { var r = list[i], x = r[4] === to && !r[3] && parse_(r[5]); if (x) { x.id = String(r[0]); x.at = new Date(r[2]).getTime(); out.push(x); } }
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
  var clears = seen_(rows_('記録'), 'all', 400);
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
  var raw = e && e.postData && e.postData.contents; if (!raw || raw.length > 40000) return out_({ ok: false, why: 'bad' });
  var o = parse_(raw); if (!o || !/^[a-f0-9]{32}$/.test(o.dev)) return out_({ ok: false, why: 'bad' });
  var code = function (x) { return typeof x === 'string' && CODE.test(x); };
  /* 知り合いだけの記録を読む。番号がちがっても「ない」とは言わず、空で返す */
  if (o.see) {
    if (!Array.isArray(o.see) || !o.see.length || o.see.length > 5 || !o.see.every(code)) return out_({ ok: false, why: 'bad' });
    var all = rows_('記録'), got = {}; o.see.forEach(function (x) { got[x] = seen_(all, key_(x), MAXSEE); });
    return out_({ ok: true, groups: got });
  }
  var lock = LockService.getScriptLock(); if (!lock.tryLock(8000)) return out_({ ok: false, why: 'busy' });
  try {
    var sh, list, i, n = 0, hour = 0, had = -1, fresh = function () { CacheService.getScriptCache().remove('all'); };
    if (o.votes && VOTES) {
      var v = cleanVotes_(o.votes); sh = book_().getSheetByName('投票'); list = rows_('投票');
      for (i = 0; i < list.length && list[i][0] !== o.dev; i++);
      if (i < list.length) sh.getRange(i + 2, 1, 1, 3).setValues([[o.dev, new Date(), JSON.stringify(v)]]); else sh.appendRow([o.dev, new Date(), JSON.stringify(v)]);
      fresh(); return out_({ ok: true });
    }
    sh = book_().getSheetByName('記録'); list = rows_('記録');
    /* 公開する、知り合いに見せる、中身や相手を変える。id は、前に出した自分の記録 */
    if (o.clear) {
      var c = cleanClear_(o.clear, o.to === 'all'); if (!c || o.to !== 'all' && !code(o.to)) return out_({ ok: false, why: 'bad' });
      var body = JSON.stringify(c), to = o.to === 'all' ? 'all' : key_(o.to), now = Date.now();
      for (i = 0; i < list.length; i++) {
        if (now - new Date(list[i][2]).getTime() < 36e5) hour++;
        if (list[i][1] !== o.dev) continue;
        n++; if (String(list[i][0]) === o.id) had = i; else if (!o.id && had < 0 && list[i][4] === to && list[i][5] === body) return out_({ ok: true, id: String(list[i][0]) });
      }
      if (had >= 0) { sh.getRange(had + 2, 5, 1, 2).setValues([[to, body]]); fresh(); return out_({ ok: true, id: o.id }); }
      if (n >= MAXCLEAR) return out_({ ok: false, why: 'many' });
      if (list.length >= MAXROWS || hour >= MAXHOUR) return out_({ ok: false, why: 'full' });
      var id = 'h' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
      sh.appendRow([id, o.dev, new Date(), '', to, body]); fresh(); return out_({ ok: true, id: id });
    }
    /* 1件を取り下げる。グループから抜けるときは、そのグループに出した自分の分を全部取り下げる */
    if (typeof o.drop === 'string' || code(o.leave)) {
      var g = o.leave && key_(o.leave);
      for (i = list.length - 1; i >= 0; i--) if (list[i][1] === o.dev && (g ? list[i][4] === g : String(list[i][0]) === o.drop)) sh.deleteRow(i + 2);
      fresh(); return out_({ ok: true });
    }
    return out_({ ok: false, why: 'bad' });
  } finally { lock.releaseLock(); }
}

  const ask = o => { const r = JSON.parse((o ? doPost({ postData: { contents: JSON.stringify(o) } }) : doGet()).s); save(); return r; };
  if (!props.BOOK) for (const [i, team, help, art, no] of [[1, ['Rolan', 'Frieren', 'Himmel', 'Saida', 'Contess'], '', 'Candleflame', 901], [2, ['Senea', 'Alna', 'Zorya', 'Evie', 'Daimon'], 'Rolan', 'Tidesurge', 915]]) ask({ dev: String(i).repeat(32), to: 'all', clear: { season: 8, kind: i > 1 ? 'v' : 'n', phase: i, no, team, help, art, grow: {}, url: '', pos: {}, foes: [], wed: [] } });
  return async o => { await new Promise(r => setTimeout(r, 250)); return ask(o); };
})();
