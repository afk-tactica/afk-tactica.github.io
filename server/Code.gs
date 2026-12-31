/* みんなの投票と、AFKステージの記録を受け取る窓口。Google Apps Script に貼って使う。置き方は README の「みんなの投票と記録を集める」。
   受け取ったものは、置いた人のドライブにできる表「AFK Tactica 集計」に入る。
   端末の番号（dev）は二重投票を防ぐためだけに使い、画面には出さない。
   公開した記録を隠すときは、表の「記録」で、その行の「隠す」に 1 と入れる。 */
var FIELDS = ['a', 'd', 'e', 'p'], GRADES = ['S+', 'S', 'A+', 'A', 'B', 'C'], MAXCLEAR = 40;
/* 動画のサイトだけを受け取る。ほかの行き先は、知らない人のリンクをみんなに見せることになるので受け取らない */
var SITES = /^https:\/\/((www\.|m\.)?youtube\.com|youtu\.be|(www\.|m\.)?bilibili\.com|b23\.tv|(www\.)?(x|twitter)\.com|(www\.)?twitch\.tv|(www\.)?nicovideo\.jp|(www\.)?tiktok\.com)\/[\w\-.~\/?=&%@#+]{1,250}$/;
var NAME = /^[A-Za-z][\w&'. -]{0,39}$/;

function book_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('BOOK'), b;
  if (id) return SpreadsheetApp.openById(id);
  b = SpreadsheetApp.create('AFK Tactica 集計');
  b.getSheets()[0].setName('投票').appendRow(['端末', '日時', '中身']);
  b.insertSheet('記録').appendRow(['番号', '端末', '日時', '隠す', '中身']);
  p.setProperty('BOOK', b.getId());
  return b;
}
/* 置いた直後に1回だけ押す。表を作り、使う許可を求める */
function setup() { Logger.log(book_().getUrl()); }

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rows_(name) { return book_().getSheetByName(name).getDataRange().getValues().slice(1); }
function parse_(s) { try { return JSON.parse(s); } catch (e) { return null; } }

function doGet() {
  var c = CacheService.getScriptCache(), had = c.get('all'); if (had) return ContentService.createTextOutput(had).setMimeType(ContentService.MimeType.JSON);
  var votes = {}, clears = [];
  rows_('投票').forEach(function (r) {
    var v = parse_(r[2]) || {};
    Object.keys(v).forEach(function (h) { Object.keys(v[h]).forEach(function (k) { var t = votes[h] = votes[h] || {}, x = t[k] = t[k] || [0, 0]; x[0] += GRADES.indexOf(v[h][k]); x[1]++; }); });
  });
  rows_('記録').slice(-400).forEach(function (r) { var x = !r[3] && parse_(r[4]); if (x) { x.id = String(r[0]); x.at = new Date(r[2]).getTime(); clears.push(x); } });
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
function cleanClear_(c) {
  if (!c || ['n', 'v', 'j'].indexOf(c.kind) < 0 || !int_(c.no, 1, 99999) || !int_(c.season, 1, 998) || !Array.isArray(c.team)) return null;
  var team = c.team.filter(function (h, i) { return typeof h === 'string' && NAME.test(h) && c.team.indexOf(h) === i; }), help = typeof c.help === 'string' && NAME.test(c.help) && team.indexOf(c.help) < 0 ? c.help : '', grow = {};
  if (!team.length || team.length > 5 || team.length !== c.team.length) return null;
  team.concat(help || []).forEach(function (h) { var r = c.grow && c.grow[h]; if (r && int_(r.k, -4, 4)) grow[h] = { k: r.k, e: int_(r.e, 0, 29) ? r.e : null, c: typeof r.c === 'string' && /^[A-Za-z]{1,20}$/.test(r.c) ? r.c : null }; });
  return { season: c.season, kind: c.kind, phase: int_(c.phase, 1, 3) ? c.phase : 0, no: c.no, team: team, help: help, art: typeof c.art === 'string' && /^[A-Za-z]{1,30}$/.test(c.art) ? c.art : '', grow: grow, url: typeof c.url === 'string' && SITES.test(c.url) ? c.url : '' };
}

function doPost(e) {
  var raw = e && e.postData && e.postData.contents; if (!raw || raw.length > 40000) return out_({ ok: false, why: 'bad' });
  var o = parse_(raw); if (!o || !/^[a-f0-9]{32}$/.test(o.dev)) return out_({ ok: false, why: 'bad' });
  var lock = LockService.getScriptLock(); if (!lock.tryLock(8000)) return out_({ ok: false, why: 'busy' });
  try {
    var sh, list, i, n = 0;
    if (o.votes) {
      var v = cleanVotes_(o.votes); sh = book_().getSheetByName('投票'); list = rows_('投票');
      for (i = 0; i < list.length && list[i][0] !== o.dev; i++);
      if (i < list.length) sh.getRange(i + 2, 1, 1, 3).setValues([[o.dev, new Date(), JSON.stringify(v)]]); else sh.appendRow([o.dev, new Date(), JSON.stringify(v)]);
      CacheService.getScriptCache().remove('all'); return out_({ ok: true });
    }
    sh = book_().getSheetByName('記録'); list = rows_('記録');
    if (o.clear) {
      var c = cleanClear_(o.clear); if (!c) return out_({ ok: false, why: 'bad' });
      var body = JSON.stringify(c);
      for (i = 0; i < list.length; i++) if (list[i][1] === o.dev) { if (list[i][4] === body) return out_({ ok: true, id: String(list[i][0]) }); n++; }
      if (n >= MAXCLEAR) return out_({ ok: false, why: 'many' });
      var id = 'h' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
      sh.appendRow([id, o.dev, new Date(), '', body]); CacheService.getScriptCache().remove('all'); return out_({ ok: true, id: id });
    }
    if (o.drop) {
      for (i = 0; i < list.length; i++) if (String(list[i][0]) === o.drop && list[i][1] === o.dev) { sh.deleteRow(i + 2); break; }
      CacheService.getScriptCache().remove('all'); return out_({ ok: true });
    }
    return out_({ ok: false, why: 'bad' });
  } finally { lock.releaseLock(); }
}
