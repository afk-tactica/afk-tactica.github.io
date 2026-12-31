/* 開発版を作る。使い方は node tools/dev.js 本番の作業フォルダ
   今のフォルダの中身を、本番の作業フォルダの dev/ に写す。本番のファイルには触らない。
   端末に残す場所と控えの名前は本番と分かれている（js/lang.js の PRE、sw.js の CACHE） */
'use strict';
const fs = require('fs'), path = require('path'), src = path.join(__dirname, '..'), main = process.argv[2], to = main && path.join(main, 'dev');
if (!main || !fs.existsSync(path.join(main, 'index.html')) || path.resolve(main) === path.resolve(src)) { console.log('× 本番の作業フォルダを指定してください'); process.exit(1); }
fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(to);
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'art', 'faces', 'fonts', 'icons']) fs.cpSync(path.join(src, f), path.join(to, f), { recursive: true });
const edit = (f, ...prs) => { let s = fs.readFileSync(path.join(to, f), 'utf8'); for (const [a, b] of prs) { if (!s.includes(a)) throw Error(`${f} に ${a} がありません`); s = s.replaceAll(a, b); } fs.writeFileSync(path.join(to, f), s); };
edit('sw.js', ['afk-board-', 'afk-dev-']);
edit('index.html', ['<title>AFK Tactica</title>', '<title>AFK Tactica 開発版</title>\n<meta name="robots" content="noindex, nofollow">'], ['content="AFK Tactica">', 'content="Tactica 開発版">']);
edit('manifest.webmanifest', ['"AFK Tactica"', '"Tactica 開発版"']);
console.log('○ 開発版を作りました ' + to);
