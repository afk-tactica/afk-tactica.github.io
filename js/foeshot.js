/* 戦った結果の画面（味方と敵の与えたダメージなどの表）から、相手の編成を入れる。1枚が1編成。
   何戦目かは、画面の下の「1 2 3」の札で分かる。はっきりしない顔は決めつけず「だれ？」にして、人に選んでもらう。
   画像はこの端末の中だけで読み、保存も送信もしない。「戦闘」を押す前の画面は shot.js が読む */
'use strict';
/* 1枚を読む。{ n, no, art, cards }。結果の画面でなければ null。ボスやステージの敵は英雄ではないので、1体も分からなければ使わない */
async function readFoe(file, tick) {
  const im = await createImageBitmap(file); let o; try { o = await viewOf(im, im.width, im.height); } finally { im.close(); }
  const r = await scResult(o.px, o.book, o.facs, tick, true); if (!r) return null;
  const cards = scMerge(viewCards(o, r.row)).slice(0, 5); if (!cards.some(c => c.h && !c.ask.hero)) return { none: true };
  for (const c of cards) { if (c.gold) Object.assign(c, { gold: false, e: 27 }); c.ask.rank = false; }   // 金の星は精錬2
  return { ...scRound(o.px, r.tabs), art: scBannerArt(o.px, r.tabs, ARTLOOKS), cards };
}
/* 読んだ1枚ごとに、どの編成の相手かを決める。番号が読めればそのとおり、読めなければ開いていた編成から順に空いた所へ。入る所がなければ -1（入れない） */
function foeSeats(shots, n, first) {
  const used = new Set(); for (const s of shots) { s.at = s.n === n && s.no && !used.has(s.no - 1) ? s.no - 1 : -1; s.read = s.at >= 0; if (s.read) used.add(s.at); }
  for (const s of shots) if (!s.read && !(s.n === n && s.no)) { const free = [first, ...Array(n).keys()].find(i => !used.has(i)); if (free !== undefined) { s.at = free; used.add(free); } }
}
const foeLeft = (v, k) => v.cards.filter(c => c.shot === k && !c.out), foeUnsure = c => !c.h || c.ask.hero;
function drawFoeShot(v) {
  if (v.busy) return `<div class="busy" role="status"><p>${v.n > 1 ? L(`${v.at} / ${v.n}枚目を読んでいます`, `Reading ${v.at} of ${v.n}`) : L('スクショを読んでいます', 'Reading the screenshot')}</p><div class="prog"><i id="scanbar" style="width:0"></i></div></div>`;
  const n = db.auto.n, go = v.cards.filter(c => !c.out && v.shots[c.shot].at >= 0), ask = go.filter(foeUnsure).length, in2 = v.shots.filter(s => s.at >= 0).length;
  const part = (s, k) => {
    const cards = v.cards.map((c, i) => [c, i]).filter(([c]) => c.shot === k && !c.out), seats = [...Array(n).keys(), -1];
    return `<section class="foeshot${s.at < 0 ? ' off' : ''}">${n > 1 || v.shots.length > 1 ? `<b>${s.read ? L(`画面の番号は${s.no}`, `Shown as number ${s.no}`) : L('どの編成の相手？', 'Which team faced them?')}</b><div class="seg slim" role="group" aria-label="${L('どの編成の相手か', 'Which team faced them')}">${seats.map(i => `<button type="button" data-a="foeseat" data-v="${k}|${i}" aria-pressed="${s.at === i}">${i < 0 ? L('入れない', 'Skip') : nth(i)}</button>`).join('')}</div>` : ''}
      ${s.at < 0 ? '' : `<div class="gots">${cards.map(([c, i]) => scTile(c, i, v)).join('')}</div>${s.art ? `<p class="art cap">${artTag(s.art, 26)}</p>` : ''}`}</section>`; };
  return `${v.miss ? `<p class="notice">${L(`${v.miss}枚は、相手の英雄が見つかりませんでした。`, `No enemy heroes were found in ${v.miss} of the images.`)}</p>` : ''}
    ${v.shots.map(part).join('')}
    <p class="muted small">${L('違うところはタップで直せます。「ランク？」の英雄は、自分と同じくらいの育成として計算します。', 'Tap a hero to correct it. Heroes marked "Rank?" count as about your own level.')}</p>
    <div class="stick">${ask ? `<p class="small">${L(`「だれ？」などの確認が${ask}体。選ばないと入りません。`, `${ask} to check. They are left out unless you choose.`)}</p>` : ''}<button type="button" class="btn main" data-a="foeput"${in2 ? '' : ' disabled'}>${svg('check', 20)}${in2 > 1 ? L(`${in2}編成の相手を入れる`, `Add ${in2} enemy teams`) : L('相手を入れる', 'Add the enemy')}</button></div>`;
}
/* 結果の画面をまとめて読む。1枚だけで結果の画面でなければ、前からある「戦闘」を押す前の画面の読み取りに回す */
async function startFoeShots(files, i) {
  open(L('相手の編成', 'Enemy teams'), drawFoeShot, { busy: true, at: 1, n: files.length, i, help: 'foeshot', foe2: true, kinds: [], on: -1 }, 'full');
  const v = view, tick = scanTick(v), shots = [], cards = []; let miss = 0, none = false, bad = false;
  for (const f of files) {
    try { const r = await readFoe(f, tick); if (view !== v) return; if (r?.cards) { for (const c of r.cards) cards.push({ ...c, shot: shots.length }); shots.push(r); } else { miss++; none ||= !!r; } } catch { if (view !== v) return; miss++; bad = true; }
    v.at = Math.min(v.at + 1, files.length); v.done = (shots.length + miss) / files.length; if (files.length > 1) drawSheet();
  }
  if (!shots.length) {
    if (files.length === 1 && !none && !bad) return startShot(files[0], i);
    foeSheet(i); return toast(none ? L('相手の英雄が見つかりませんでした。ボスやステージの敵は入れられません', 'No enemy heroes found. Bosses and stage enemies cannot be added') : L('相手の編成が見つかりませんでした。戦った後のダメージの画面を、切り抜かずに使ってください', 'No enemy team found. Use the uncropped damage screen after a battle'));
  }
  foeSeats(shots, db.auto.n, i % SECOND); egSet('foe', false); Object.assign(v, { busy: false, shots, cards, miss }); drawSheet(); sheet.scrollTop = 0;
}
Object.assign(autoAct, {
  /* 選んだ編成にもう別の1枚が入っていれば、入れ替える */
  foeseat: x => { const [k, i] = x.split('|').map(Number), s = view.shots[k], o = view.shots.find(o => o !== s && i >= 0 && o.at === i); if (o) { o.at = s.at; o.read = false; } s.read = s.read && s.at === i; s.at = i; view.on = -1; drawKeep(); },
  foeput: () => {
    const v = view, a = db.auto, base = v.i >= SECOND ? SECOND : 0, was = JSON.stringify([a.foes, a.grow, a.arts]); let n = 0;
    for (const [k, s] of v.shots.entries()) {
      if (s.at < 0) continue; const got = foeLeft(v, k).filter(c => !foeUnsure(c)), t = base + s.at; if (!got.length) continue;
      a.foes[t] = [...new Set(got.map(c => c.h))].slice(0, 5); a.grow[t] = Object.fromEntries(got.filter(c => c.k !== null).map(c => [c.h, { k: c.k, e: c.k < -2 ? null : c.e, c: null }])); a.arts[t] = s.art; n += a.foes[t].length;
    }
    if (!n) return toast(L('英雄を1体以上選んでください', 'Choose at least one hero'));
    scLearn(v.cards); result = null; if (!store()) { [a.foes, a.grow, a.arts] = JSON.parse(was); return; }
    wiped = was; close(); toast(L(`相手を${n}体入れました`, `${n} enemies added`), 'foeback');
  },
});
