/* 公開する前の確認。使い方は node tools/check.js（足した目印を記録するときは node tools/check.js save）
   端末に残っている内容は、英雄やマップの目印（id）で結び付いている。目印が消えると、その内容が画面に出なくなる。
   ids.json は、これまでに公開した目印の一覧。そこから消えたものがあれば止める。 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), at = f => path.join(__dirname, '..', f), read = f => fs.readFileSync(at(f), 'utf8');
const scripts = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), bad = [], need = (ok, msg) => { if (!ok) bad.push(msg); };
/* 画面の部品は、何を頼まれても何もしない代わりの物にする */
const dummy = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : dummy, set: () => true, apply: () => dummy, construct: () => dummy });
const box = vm.createContext({ console, URL, document: dummy, window: dummy, navigator: dummy, matchMedia: dummy, addEventListener: dummy, setTimeout: dummy, clearTimeout: dummy });
/* app.js と tour.js は画面を描き始めるので読まない */
const code = scripts.filter(f => !['js/app.js', 'js/tour.js'].includes(f)).map(f => read(f).replace("'use strict';", '')).join('\n');
const D = vm.runInContext(`(() => { ${code}
  return { INFO, FACTS, SKILLS, TAGS: Object.keys(INFO_TAGS), LOG, SVGS: Object.keys(SVGS), VERSION, PICKUPS, RENAMED, MODES, PRESETS, WEEKS, MAPS, ARTIFACTS, CHARM: Object.keys(CHARM), PICS: [...PICS].map(h => [h, picOf(h)]), used: [...new Set(LINES.flatMap(x => x.team).concat(GROUPS.flatMap(g => [...g.core, ...Object.keys(g.flex)])))],
    ids: { hero: Object.values(HEROES).flat().concat(SPIRITS).map(h => h[0]), map: MAPS.map(m => m.id), art: ARTIFACTS, mode: Object.keys(MODES), charm: Object.keys(CMARK) } }; })()`, box);
const FILE = at('tools/ids.json'), old = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {}, maps = new Set(D.ids.map), heroes = new Set([...D.ids.hero, 'Twins']);
for (const [kind, list] of Object.entries(old)) for (const id of list) {
  let now = id; for (let i = 0; i < 9 && D.RENAMED[kind]?.[now]; i++) now = D.RENAMED[kind][now];
  if (kind !== 'art') need(D.ids[kind].includes(now), `${kind} の ${id} が消えています。名前を変えたなら data.js の RENAMED に書き、使わないマップなら消さずに old: true を付けてください`);
}
for (const [kind, list] of Object.entries(D.ids)) need(new Set(list).size === list.length, `${kind} に同じ目印が2つあります`);
need(+read('sw.js').match(/afk-board-(\d+)/)[1] === D.VERSION, 'data.js の VERSION と sw.js の番号が違います');
/* 更新履歴。版の数を上げたのに履歴を足していなければ止める */
const nums = v => v.split('.').map(Number), older = (a, b) => { const [x, y] = [nums(a), nums(b)], i = [0, 1, 2].find(i => (x[i] || 0) !== (y[i] || 0)); return i !== undefined && (x[i] || 0) < (y[i] || 0); };
need(D.LOG[0].n === D.VERSION, `更新履歴に、今の版（${D.VERSION}）がありません。js/log.js のいちばん上に、番号と内容を足してください`);
D.LOG.forEach((x, i) => {
  need(/^\d+\.\d+(\.\d+)?$/.test(x.v), `js/log.js の ${x.v} は、1.2 か 1.1.3 の形で書いてください`);
  need(/^\d{4}-\d\d-\d\d$/.test(x.on) && !isNaN(new Date(x.on)), `js/log.js の ${x.v} の日付が正しくありません`);
  need(x.has.length && x.has.every(h => h.length === 3 && D.SVGS.includes(h[0]) && h[1] && h[2]), `js/log.js の ${x.v} に、記号、日本語、英語のどれかがありません`);
  const y = D.LOG[i + 1]; if (y) need(older(y.v, x.v) && y.n < x.n && y.on <= x.on, `js/log.js の ${x.v} と ${y.v} の順番か番号が正しくありません`);
});
/* 英雄の説明。新しい英雄を足したら js/info.js にも書く */
for (const h of [...D.ids.hero, 'Twins']) if (!h.startsWith('spirit-') && !['Elijah', 'Lailah'].includes(h)) need(D.INFO[h]?.length === 3 && D.INFO[h][0] && D.INFO[h][1] && [...D.INFO[h][2]].every(t => D.TAGS.includes(t)), `js/info.js に ${h} の説明、英語、印のどれかがありません`);
for (const h of [...D.ids.hero, 'Twins']) if (!h.startsWith('spirit-') && !['Elijah', 'Lailah'].includes(h)) need(D.FACTS[h]?.length === 4 && /^\d{4}-\d\d-\d\d$/.test(D.FACTS[h][3]), `js/skills.js の FACTS に ${h} がありません`);
/* ピックアップの期間。書き方のまちがいは止め、書き忘れと、まだ足していない英雄は知らせるだけにする */
const tell = [], time = t => /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t) ? Date.parse(t + ':00+09:00') : NaN;
for (const p of D.PICKUPS) { need(time(p.from) < time(p.to), `PICKUPS の ${p.hero} の期間が正しくありません（2027-01-14T09:00 の形、日本時間）`); if (!heroes.has(p.hero)) tell.push(`PICKUPS の ${p.hero} は、まだ英雄の一覧にありません。同じ目印で足すと出ます`); }
for (const h of D.ids.hero) if (D.FACTS[h]?.[3] >= '2026-12-24' && !D.PICKUPS.some(p => p.hero === h)) tell.push(`${h} のピックアップの期間が、data.js の PICKUPS にありません`);
/* スキルは6つ。日本語と英語で同じ数値になっているか（1〜3は「1体」などで片方だけに出るので見ない） */
const nums3 = t => [...new Set((t.match(/\d+(\.\d+)?/g) || []).filter(n => n > 3))].sort().join();
for (const [h, k] of Object.entries(D.SKILLS)) { need(heroes.has(h) && k.length === 6 && k.every(x => x.length === 5 && x[3] && x[4]), `js/skills.js の ${h} のスキルが6つそろっていません`); k.forEach((x, i) => need(nums3(x[3]) === nums3(x[4]), `js/skills.js の ${h} の ${i + 1} つ目で、日本語と英語の数値が違います`)); }
for (const w of D.WEEKS) { need(w.maps.length === 3 && w.maps.every(m => maps.has(m)), `WEEKS の ${w.from} に、ないマップがあります`); need(new Date(w.from + 'T00:00:00Z').getUTCDay() === 1, `WEEKS の ${w.from} が月曜ではありません`); }
for (const [k, [, n, m]] of Object.entries(D.MODES)) { need(n >= 0 && n <= 5, `MODES の ${k} は5編成までです`); if (m) need(m.length === n && m.every(x => maps.has(x)), `MODES の ${k} のマップが、数と合わないか、ありません`); }
for (const [k, [, m]] of Object.entries(D.PRESETS)) need(m.length <= 5 && m.every(x => maps.has(x)), `PRESETS の ${k} に、ないマップがあります`);
for (const h of D.used) need(heroes.has(h), `meta.js の ${h} が英雄の一覧にありません`);
for (const h of D.CHARM) need(heroes.has(h), `charms.js の ${h} が英雄の一覧にありません`);
for (const [h, f] of D.PICS) { need(heroes.has(h), `faces.js の PICS の ${h} が英雄の一覧にありません`); need(f && fs.existsSync(at(f)), `${h} の顔の画像 ${f} がありません`); }
const files = read('sw.js'); for (const f of scripts) need(files.includes(`'${f}'`), `sw.js の FILES に ${f} がありません`);
/* js/ids.js は、リンクに入れる番号の一覧。順番が変わると、前に送ったリンクが別の英雄になる */
const idsJs = o => `/* リンクに入れる番号の一覧。tools/check.js save が ids.json から作る。手で直さない */\n'use strict';\nconst IDS = ${JSON.stringify(Object.fromEntries(['hero', 'map', 'art', 'mode'].map(k => [k, o[k]])))};\n`;
if (process.argv[2] !== 'save') need(read('js/ids.js') === idsJs(old), 'js/ids.js が ids.json と違います。node tools/check.js save で作り直してください');
if (bad.length) { console.log(bad.map(x => '× ' + x).join('\n')); process.exit(1); }
if (tell.length) console.log(tell.map(x => '△ ' + x).join('\n'));
if (process.argv[2] === 'save') { const now = Object.fromEntries(Object.entries(D.ids).map(([k, v]) => [k, [...new Set([...(old[k] || []), ...v])]])); fs.writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n'); fs.writeFileSync(at('js/ids.js'), idsJs(now)); }
console.log(`○ バージョン ${D.LOG[0].v}（中の数 ${D.VERSION}）、英雄 ${D.ids.hero.length}、マップ ${maps.size}、遊び方 ${D.ids.mode.length}。公開できます`);
