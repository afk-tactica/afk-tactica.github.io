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
  /*CODE*/
  const ask = o => { const r = JSON.parse((o ? doPost({ postData: { contents: JSON.stringify(o) } }) : doGet()).s); save(); return r; };
  if (!props.BOOK) for (const [i, team, help, art, no] of [[1, ['Rolan', 'Frieren', 'Himmel', 'Saida', 'Contess'], '', 'Candleflame', 901], [2, ['Senea', 'Alna', 'Zorya', 'Evie', 'Daimon'], 'Rolan', 'Tidesurge', 915]]) ask({ dev: String(i).repeat(32), to: 'all', clear: { season: 8, kind: i > 1 ? 'v' : 'n', phase: i, no, team, help, art, grow: {}, url: '', pos: {}, foes: [], wed: [] } });
  return async o => { await new Promise(r => setTimeout(r, 250)); return ask(o); };
})();
