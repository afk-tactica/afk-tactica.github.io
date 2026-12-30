/* 初めての人への案内。普段の画面の上に吹き出しを出し、育成の登録から順に教える。
   進み具合は db.tour に残す。'done' なら出さない。育成か編成が端末に入っている人には、はじめから出さない。 */
'use strict';
const STEPS = ['heroes', 'rank', 'five', 'team', 'foe'];
const tourBox = document.createElement('div');
tourBox.id = 'tour'; tourBox.hidden = true;
tourBox.innerHTML = '<div class="shade"></div><i class="ringed"></i><section class="bubble" role="status"></section>';
$('#toast').before(tourBox);
let tourAgain = false, tourSeen = '', tourWait = 0;   // tourAgain はメニューから見直しているとき

/* 編成が出るまでに足りない英雄。記録のある5人がそろって初めて編成が出るので、一番近い5人から数える。空なら編成できる */
let lackMemo = [];
function lack() {
  const key = JSON.stringify(db.roster);
  if (lackMemo[0] !== key) {
    const team = build({ roster: db.roster, foes: [[]], grow: [{}], level: 0 }).plans.length;
    lackMemo = [key, team ? [] : LINES.filter(x => x.team.every(h => !db.roster[h] || usable(db.roster[h]))).map(x => [x.team.filter(h => !db.roster[h]), x.w + x.l]).filter(([m]) => m.length).sort((a, b) => a[0].length - b[0].length || b[1] - a[1])[0]?.[0] || null];
  }
  return lackMemo[1];
}
/* 今の段階で、どこを指して何と言うか。画面を自分で移った人にも合わせる */
function tourNow() {
  const s = db.tour, page = tab;
  if (s === 'done' || page === 'board' || page === 'list' || page === 'shared') return null;
  if (s === 'home') return { id: s, t: L('先にホーム画面へ追加', 'Add to home screen first'), x: L('ブラウザのメニューから追加し、そのアイコンで開いてください。ブラウザで入れた内容は引き継がれません。', 'Add it from the browser menu, then open it from the new icon. Data entered in the browser does not carry over.'), icon: 'info', go: L('このまま使う', 'Continue here'), shade: true };
  if (page === 'auto' && s === 'team') {
    if (result?.busy) return null;
    const team = $('#result .team .head');
    if (team) return { id: s, at: team, t: L('勝率の高い5人です', 'Your best five'), x: L('下に並べ方も出ます', 'Placement is shown below'), go: L('次へ', 'Next'), shade: true };
    const ask = $('#result .ask .hr') || $('#result .notice');
    if (ask && lack()?.length !== 0) return { id: 'more', at: ask, t: L('もう少し英雄を足そう', 'Add a few more heroes'), x: L('持っていればランクを選ぶ', 'Pick a rank if you own them'), up: true };
    return { id: 'run', at: $('[data-a=runauto]'), t: L('タップして編成', 'Tap to build'), x: '', shade: true };
  }
  if (page === 'auto' && s === 'foe') return { id: s, at: $('.fight .vs'), t: L('相手も入れられます', 'Add the enemy too'), x: L('その相手に強い編成に変わります', 'Teams change to beat them'), go: L('完了', 'Done'), shade: true };
  if (page === 'auto') return s === 'five' && lack()?.length === 0 ? { id: 'run', at: $('[data-a=runauto]'), t: L('タップして編成', 'Tap to build'), x: '', shade: true }
    : { id: 'heroes', at: $('.top [data-v=roster]'), t: L('育成の登録から始めよう', 'Start with your heroes'), x: L('手持ちに合わせて編成します', 'Teams will fit what you own'), go: L('登録する', 'Add'), shade: true };
  if (s === 'heroes' || s === 'rank') return { id: 'rank', at: $('.hrs .hr'), t: L('ランクを選ぶ', 'Pick a rank'), x: L('持っていなければ「なし」', 'Choose None if you do not own it'), go: Object.keys(db.roster).length ? L('次へ', 'Next') : '', shade: true };
  const m = lack();
  if (m && !m.length) return { id: 'five', at: $('.dock [data-a=gobuild]'), t: L('編成できます', 'Ready to build'), x: L('足すほど、良い編成が出ます', 'More heroes, better teams'), key: 'ok' };
  return { id: 'five', at: $('.dock'), t: m ? L(`あと${m.length}体で編成できます`, `${m.length} more to build a team`) : L('持っている英雄を選ぼう', 'Choose heroes you own'), x: m && m.length < 3 ? `${m.map(h => medal(h)).join('')}<span>${L('がいれば', 'if you own them')}</span>` : L('持っている英雄を、上から順に', 'Go down the list'), pics: m && m.length < 3, key: m?.join() };
}
function drawTour() {
  tourWait = 0;
  const v = tourNow();
  if (!v || (v.at === null || v.at === undefined) && v.id !== 'home') { tourBox.hidden = true; tourSeen = ''; return; }
  const b = tourBox.lastChild, key = [v.id, v.key, v.go].join(), step = { run: 'five', more: 'team' }[v.id] || v.id;
  if (tourBox.hidden || key !== tourSeen) {
    b.innerHTML = `<div class="say">${v.icon ? `<span class="gl">${svg(v.icon, 28)}</span>` : ''}<div><b>${v.t}</b>${v.x ? `<p${v.pics ? ' class="pics"' : ''}>${v.x}</p>` : ''}</div></div>
      <div class="foot"><button type="button" class="skip" data-a="tourskip">${L('スキップ', 'Skip')}</button><span class="steps" aria-hidden="true">${v.id === 'home' ? '' : STEPS.map(s => `<i${s === step ? ' class="on"' : ''}></i>`).join('')}</span>${v.go ? `<button type="button" class="btn main" data-a="tournext">${v.go}</button>` : '<span></span>'}</div>`;
    tourSeen = key; tourBox.hidden = false;
    /* 指す場所が隠れていれば、見える所まで動かす */
    if (v.at && !v.at.closest('.dock')) { const r = v.at.getBoundingClientRect(); if (r.top < 8 || r.bottom > innerHeight - 260) scrollBy({ top: r.top - Math.max(90, Math.min(170, innerHeight - 360 - r.height)), behavior: 'instant' }); }
  }
  tourBox.classList.toggle('open', !v.shade);
  placeTour(v);
}
/* 明るく残す所と、吹き出しの位置 */
function placeTour(v) {
  const [shade, ringed, b] = tourBox.children, W = document.documentElement.clientWidth, H = innerHeight, bw = b.offsetWidth, bh = b.offsetHeight;
  shade.hidden = !v.shade; ringed.hidden = !v.at;
  if (!v.at) { shade.style.clipPath = 'none'; Object.assign(b.style, { left: `${(W - bw) / 2}px`, top: `${Math.max(12, (H - bh) / 2)}px` }); b.dataset.arrow = ''; return; }
  const r = v.at.getBoundingClientRect(), p = v.at.classList.contains('dock') ? 0 : 5, x1 = Math.max(2, r.left - p), x2 = Math.min(W - 2, r.right + p), y1 = r.top - p, y2 = r.bottom + p;
  shade.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${x1}px ${y1}px, ${x2}px ${y1}px, ${x2}px ${y2}px, ${x1}px ${y2}px, ${x1}px ${y1}px)`;
  Object.assign(ringed.style, { left: `${x1}px`, top: `${y1}px`, width: `${x2 - x1}px`, height: `${y2 - y1}px` });
  const low = y2 + 14 + bh < H - 8 && !(v.up && y1 > bh + 22), top = low ? y2 + 14 : Math.max(8, y1 - 14 - bh), mid = (x1 + x2) / 2, left = Math.max(10, Math.min(W - bw - 10, mid - bw / 2));
  Object.assign(b.style, { left: `${left}px`, top: `${top}px` });
  b.dataset.arrow = low ? 'up' : 'down'; b.style.setProperty('--at', `${Math.max(22, Math.min(bw - 22, mid - left))}px`);
}
const tourSoon = () => { tourWait ||= requestAnimationFrame(drawTour); };
const setTour = s => { db.tour = s; store(); tourSoon(); };
function endTour() { const again = tourAgain; tourAgain = false; setTour('done'); if (!again) toast(L('使い方は、メニューからまた見られます', 'You can replay this from the menu')); }
Object.assign(act, {
  tour: () => { tourAgain = true; close(); show('auto'); setTour('heroes'); },
  tourskip: endTour,
  tournext: () => {
    const v = tourNow(); if (!v) return;
    if (v.id === 'home') return setTour('heroes');
    if (v.id === 'heroes') { db.tour = db.tour === 'five' ? 'five' : 'rank'; store(); return show('roster'); }
    if (v.id === 'rank') return setTour('five');
    if (v.id === 'team') return setTour('foe');
    endTour();
  },
});
/* 画面の操作で先へ進む */
document.addEventListener('click', e => {
  const a = e.target.closest?.('[data-a]')?.dataset.a;
  if (db.tour === 'done') return;
  if (a === 'gobuild' || a === 'runauto' && owned() && db.tour === 'five') setTour('team');
  tourSoon();
});
document.addEventListener('change', e => { if ((db.tour === 'heroes' || db.tour === 'rank') && tab === 'roster' && e.target.name?.startsWith('rank:')) setTour('five'); });
new MutationObserver(() => { if (db.tour !== 'done') tourSoon(); }).observe(app, { childList: true, subtree: true });
for (const t of ['scroll', 'resize']) addEventListener(t, () => { if (!tourBox.hidden) tourSoon(); }, { passive: true });
if (!db.tour) db.tour = Object.keys(db.roster).length || db.saved.length ? 'done' : ios && !installed ? 'home' : 'heroes';
tourSoon();
