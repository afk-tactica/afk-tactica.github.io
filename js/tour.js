/* 初めての人への案内。普段の画面の上に吹き出しを出し、4つの場所を順に見せる。
   何も入れなくても「次へ進む」だけで最後まで見られる。途中で登録し始めた人には、その内容で続ける。
   進み具合は db.tour に残す。'done' なら出さない。'add' は案内の後の登録で、あと何体で編成できるかだけを出す。
   育成か編成が端末に入っている人には、はじめから出さない。 */
'use strict';
const STEPS = ['heroes', 'rank', 'team', 'foe'];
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
const NEXT = L('次へ進む', 'Next');
function tourNow() {
  const s = db.tour, page = tab;
  if (s === 'done' || page === 'board' || page === 'list' || page === 'shared') return null;
  if (s === 'home') return { id: s, t: L('先にホーム画面へ追加', 'Add to home screen first'), x: L('ブラウザのメニューから追加し、そのアイコンで開いてください。ブラウザで入れた内容は引き継がれません。', 'Add it from the browser menu, then open it from the new icon. Data entered in the browser does not carry over.'), icon: 'info', go: NEXT, shade: true };
  if (page === 'auto') {
    if (s === 'add') return null;
    if (s === 'foe') return { id: s, at: $('.fight .vs'), t: L('相手も入れられます', 'Add the enemy too'), x: L('その相手に強い編成に変わります', 'Teams change to beat them'), go: owned() ? L('完了', 'Done') : L('英雄を登録する', 'Add my heroes'), end: true, shade: true };
    if (s === 'team') {
      if (result?.busy) return null;
      const team = $('#result .sample') || $('#result .team');
      if (team) return result.sample ? { id: s, key: 'sample', at: team, t: L('勝率の高い編成が出ます', 'See your best teams'), x: L('登録すると、自分の英雄で組みます', 'Built from your own heroes'), go: NEXT, shade: true }
        : { id: s, at: team.querySelector('.head'), t: L('勝率の高い5人です', 'Your best five'), x: L('下に並べ方も出ます', 'Placement is shown below'), go: NEXT, shade: true };
      const ask = $('#result .ask .hr') || $('#result .notice');
      return ask ? { id: s, key: 'more', at: ask, t: L('もう少し英雄を足そう', 'Add a few more heroes'), x: L('持っていればランクを選ぶ', 'Pick a rank if you own them'), go: NEXT, up: true } : null;
    }
    return { id: 'heroes', at: $('.top [data-v=roster]'), t: L('持っている英雄を登録', 'Add your heroes'), x: L('手持ちに合う編成が出ます', 'Teams will fit them'), go: NEXT, shade: true };
  }
  if (s === 'heroes' || s === 'rank') return { id: 'rank', at: $('#rlist .hr'), t: L('ランクを選ぶだけ', 'Just pick a rank'), x: L('スクショでまとめて登録もできます。後からでも大丈夫です', 'Or add them all from screenshots. You can do this later too'), go: NEXT, shade: true };
  const m = lack(), add = s === 'add' && L('閉じる', 'Close'), go = add ? '' : NEXT;
  if (m && !m.length) return { id: 'rank', at: $('.dock [data-a=gobuild]'), t: L('編成できます', 'Ready to build'), x: L('足すほど、良い編成が出ます', 'More heroes, better teams'), key: 'ok', go, add };
  return { id: 'rank', at: $('.dock'), t: m ? L(`あと${m.length}体で編成できます`, `${m.length} more to build a team`) : L('持っている英雄を選ぼう', 'Choose heroes you own'), x: m && m.length < 3 ? `${m.map(h => medal(h)).join('')}<span>${L('がいれば', 'if you own them')}</span>` : L('一番上の「スクショでまとめて登録」も使えます', 'Or use screenshots, at the top of the list'), pics: m && m.length < 3, key: m?.join() || 'any', go, add };
}
/* 結果の段階に来たら、組めるだけ登録した人には本物を、まだの人には見本を出す */
function tourTeam() {
  if (db.tour !== 'team' || tab !== 'auto' || result) return;
  if (lack()?.length === 0) return autoSoon();
  showSample(); render();
}
function drawTour() {
  tourWait = 0;
  tourTeam();
  const v = tourNow();
  const room = px => document.documentElement.style.setProperty('--tour', px + 'px');   // 吹き出しの下に隠れる分だけ、一覧の下を空ける
  if (!v || (v.at === null || v.at === undefined) && v.id !== 'home') { tourBox.hidden = true; tourSeen = ''; return room(0); }
  const b = tourBox.lastChild, key = [v.id, v.key, v.go, v.add].join();
  if (tourBox.hidden || key !== tourSeen) {
    const no = STEPS.indexOf(v.id) + 1;
    b.innerHTML = `<div class="say">${v.icon ? `<span class="gl">${svg(v.icon, 28)}</span>` : ''}<div><b>${v.t}</b>${v.x ? `<p${v.pics ? ' class="pics"' : ''}>${v.x}</p>` : ''}</div>${no && !v.add ? `<span class="nth num" aria-label="${L(`${STEPS.length}つのうち${no}つ目`, `Step ${no} of ${STEPS.length}`)}">${no}/${STEPS.length}</span>` : ''}</div>
      <div class="foot"><button type="button" class="skip" data-a="tourskip">${v.add || (v.end ? owned() ? '' : L('あとで登録する', 'Add later') : L('チュートリアルをスキップ', 'Skip tutorial'))}</button>${v.go ? `<button type="button" class="btn main" data-a="tournext">${v.go}</button>` : ''}</div>`;
    tourSeen = key; tourBox.hidden = false;
    /* 指す場所が隠れていれば、見える所まで動かす */
    if (v.at && !v.at.closest('.dock')) { const r = v.at.getBoundingClientRect(); if (r.top < 8 || r.bottom > innerHeight - 260) scrollBy({ top: r.top - Math.max(90, Math.min(170, innerHeight - 360 - r.height)), behavior: 'instant' }); }
  }
  tourBox.classList.toggle('one', !!v.add);
  tourBox.classList.toggle('open', !v.shade);
  placeTour(v);
  room(v.shade ? 0 : b.offsetHeight + 26);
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
/* 案内を終える。見本は消す。next があれば、その段階へ移る */
function endTour(next = 'done') {
  const quiet = tourAgain || db.tour === 'add';
  tourAgain = false; if (result?.sample) result = null;
  setTour(next); render();
  if (!quiet) toast(L('右上のメニューの「使い方」で、また見られます', 'See it again from the menu, under How to use'));
}
Object.assign(act, {
  tour: () => { tourAgain = true; close(); show('auto'); setTour('heroes'); },
  tourskip: () => endTour(),
  tournext: () => {
    const v = tourNow(); if (!v) return;
    if (v.id === 'home') return setTour('heroes');
    if (v.id === 'heroes') { db.tour = 'rank'; store(); return show('roster'); }
    if (v.id === 'rank') { db.tour = 'team'; store(); return show('auto'); }
    if (v.id === 'team') return setTour('foe');
    if (owned()) return endTour();
    endTour('add'); show('roster');
  },
});
/* 画面の操作で先へ進む */
document.addEventListener('click', e => {
  const a = e.target.closest?.('[data-a]')?.dataset.a;
  if (db.tour === 'done') return;
  if (a === 'gobuild' || a === 'runauto' && owned()) { if (db.tour === 'add') setTour('done'); else if (db.tour === 'five') setTour('team'); }
  tourSoon();
});
/* 暗い所を押した人は、別の英雄から入れたい人。一覧を触れるようにする */
tourBox.firstChild.addEventListener('click', () => { if (tab === 'roster') setTour('five'); });
document.addEventListener('change', e => { if ((db.tour === 'heroes' || db.tour === 'rank') && tab === 'roster' && e.target.name?.startsWith('rank:')) setTour('five'); });
new MutationObserver(() => { if (db.tour !== 'done') tourSoon(); }).observe(app, { childList: true, subtree: true });
for (const t of ['scroll', 'resize']) addEventListener(t, () => { if (!tourBox.hidden) tourSoon(); }, { passive: true });
if (!db.tour) db.tour = Object.keys(db.roster).length || db.saved.length ? 'done' : ios && !installed ? 'home' : 'heroes';
tourSoon();
