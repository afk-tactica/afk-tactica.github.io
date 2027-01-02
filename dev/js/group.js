/* ステージの記録を見せる相手。自分だけか、知り合いだけかを、記録ごとに選ぶ。初めは自分だけ。
   前の版にあった「みんなに公開」は PUBLIC が false の間は出さない。戻すときは true にし、server/Code.gs の PUBLIC もそろえる。
   知り合いだけの記録は、グループの番号（code）を知っている人だけが受け取れる。番号はこの端末で作る59ビットの乱数で、招待のリンクで渡す。
   リンクは #g= より後ろに中身を入れるので、開いただけではサーバーに送られない。グループの名前は端末の中だけで使う。 */
'use strict';
const PUBLIC = false;
const CODECHARS = 'abcdefghjkmnpqrstuvwxyz23456789', GCODE = /^[a-hjkmnp-z2-9]{12}$/, MAXGROUPS = 5;
const cleanGroups = l => { const seen = new Set(); return (Array.isArray(l) ? l : []).filter(g => g && typeof g.code === 'string' && GCODE.test(g.code) && !seen.has(g.code) && seen.add(g.code)).slice(0, MAXGROUPS).map(g => ({ code: g.code, name: str(g.name, 20) || L('知り合い', 'Friends') })); };
const groupOf = code => db.groups.find(g => g.code === code);
function newCode() { let s = ''; while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && s.length < 12) s += CODECHARS[b % 31]; return s; }
const showCode = c => c.match(/.{4}/g).join('-');

/* ---------- 招待 ---------- */
const inviteLink = g => { const body = g.code + b64(new TextEncoder().encode(g.name)); return location.href.split(/[?#]/)[0] + '#g=' + body + sumOf(body); };
/* リンクのほか、番号だけでも開ける */
function openInvite(src) {
  const t = String(src).trim(), m = t.match(/#g=([\w-]*)/), bare = t.toLowerCase().replace(/[\s-]/g, '');
  if (!m) return HUB && GCODE.test(bare) && /^[\w\s-]{12,16}$/.test(t) ? { group: cleanGroups([{ code: bare }])[0] } : null;
  const body = m[1].slice(0, -2), code = body.slice(0, 12);
  if (!GCODE.test(code) || sumOf(body) !== m[1].slice(-2)) return { bad: 'broken' };
  if (!HUB) return { bad: 'newer' };
  try { return { group: cleanGroups([{ code, name: new TextDecoder().decode(Uint8Array.from(atob(body.slice(12).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))) }])[0] }; } catch { return { bad: 'broken' }; }
}
function groupShared() {
  const g = shared.group, have = groupOf(g.code);
  return `${headBar(L('グループへの招待', 'Invitation'), 'scope')}<div class="stack"><div class="empty"><i class="medal big none">${svg('group', 34)}</i><h2>${esc(have?.name || g.name)}</h2><p>${have ? L('もう入っています', 'You are already in') : L('参加すると、このグループだけに見せている突破の記録が見られます。', 'Join to see the clears shared only with this group.')}</p></div>
    ${installed ? '' : `<p class="small muted">${L('ホーム画面のアプリで使うときは、招待のリンクをコピーして、アプリの「ステージ」にある「リンクを開く」に貼ってください。', 'To join in the home screen app, copy the invitation, then use "Open a link" under Stages in the app.')}</p>`}</div>
    <div class="dock pair"><button type="button" class="btn" data-a="tab" data-v="stage">${L('閉じる', 'Close')}</button><button type="button" class="btn main" data-a="gjoin">${have ? L('記録を見る', 'See clears') : L('参加する', 'Join')}</button></div>`;
}

/* ---------- グループを作る、招待する、抜ける ---------- */
const groupNew = back => open(L('グループを作る', 'New group'), () => `
  <label class="field">${L('グループの名前', 'Group name')}<input type="text" id="gname" maxlength="20" placeholder="${L('ギルドのみんな', 'Guildmates')}"></label>
  <button type="button" class="btn main" data-a="gmake">${L('作る', 'Create')}</button>
  <p class="muted small">${L('作ったあとに、招待のリンクを知り合いに送ります。', 'Next, send the invitation link to your friends.')}</p>`, { back: back || '', help: 'scope' });
function groupSheet(code, back) {
  const g = groupOf(code); if (!g) return;
  open(g.name, v => `<p>${L('このリンクを開いて「参加する」を押した人だけが、このグループの記録を見られます。', 'Only people who open this link and tap Join can see this group\'s clears.')}</p>
    <div class="two">${navigator.share ? `<button type="button" class="btn main" data-a="sendlink">${svg('share', 18)}${L('招待を送る', 'Send invite')}</button>` : ''}<button type="button" class="btn${navigator.share ? '' : ' main wide'}" data-a="copylink">${svg('copy', 18)}${L('招待をコピー', 'Copy invite')}</button></div>
    <p class="muted small">${L('番号でも入れます', 'Or enter this code')} <b class="num gcode">${showCode(code)}</b><br>${L('受け取った人は、ほかの人にも渡せます。見せたくない人に広まったときは、抜けて新しいグループを作ってください。', 'Anyone who has it can pass it on. If it spreads too far, leave and make a new group.')}</p>
    ${v.back ? `<button type="button" class="btn" data-a="stscope" data-v="${esc(v.back)}">${svg('back', 18)}${L('記録に戻る', 'Back to the clear')}</button>` : ''}
    <button type="button" class="btn danger" data-a="gleave" data-v="${code}">${L('グループから抜ける', 'Leave the group')}</button>`, { url: inviteLink(g), say: `AFK Tactica ${g.name}`, back: back || '', help: 'scope' });
}

/* ---------- 記録を見せる相手 ---------- */
const toOf = c => c.hub ? c.to || 'all' : '';
/* 送る中身。メモは自由に書けるので、みんなに公開するときは入れない */
function outBody(c, to) {
  const { season, kind, phase, no, team, help, art, url } = c;
  return { season, kind, phase, no, team, help, art, grow: {}, url, pos: c.pos || {}, foes: c.foes || [], wed: c.wed || [], ...(to !== 'all' && (c.note || c.ults?.length) && { note: (c.ults?.length ? `⏱${packUlts(c.ults, ultTeam(c))}⏱` : '') + c.note }) };
}
const sentSum = (c, to) => sumOf(JSON.stringify([to, outBody(c, to)])) + sumOf(JSON.stringify([outBody(c, to), to, 1]));
/* 出したあとに中身を直して、まだ送り直していない記録 */
const stale = c => !!c.hub && (c.sum !== sentSum(c, toOf(c)) || !!c.film?.old);
/* 動画も見せるか。選ぶまでは、動画があれば見せる方にしておく */
const filmTodo = (c, on) => crowd.film > 0 && (on ? !c.film || !!c.film.old : !!c.film && (!!c.film.old || !!c.video));   // 動画を送るか、取り下げるか
const filmOn = (v, c) => !!v.to && v.to !== 'all' && !!c.video && crowd.film > 0 && v.filmOff !== true;
const scopeName = to => !to ? [L('自分だけ', 'Only me'), 'lock'] : to === 'all' ? [L('みんなに公開', 'Everyone'), 'globe'] : [groupOf(to)?.name || L('知り合いだけ', 'Friends only'), 'group'];
const scopeChip = c => { if (!HUB) return ''; const to = toOf(c), [n, i] = scopeName(to); return `<button type="button" class="chip scope${to ? ' on' : ''}" data-a="stscope" data-v="${c.id}" aria-label="${esc(`${L('見せる相手', 'Who can see it')} ${n}`)}">${svg(i, 17)}${esc(n)}${stale(c) ? `<b>${L('直した分は未送信', 'Changes not sent')}</b>` : ''}</button>`; };
function scopeSheet(id, to) {
  const c = db.clears.find(x => x.id === id); if (!c) return; groupGet();
  open(L('見せる相手', 'Who can see it'), drawScope, { id, to: to ?? toOf(c), help: 'scope', filmOff: toOf(c) ? !c.film : false }, 'full');
}
function drawScope(v) {
  const c = db.clears.find(x => x.id === v.id), was = toOf(c), grp = v.to && v.to !== 'all', out = outBody(c, v.to), film = filmOn(v, c), same = v.to === was && (!was || c.sum === sentSum(c, v.to) && !filmTodo(c, film));
  if (v.send) return `<div class="busy" role="status"><p>${v.send}</p><div class="prog"><i id="sendbar" style="width:${Math.round((v.sent || 0) * 100)}%"></i></div><p class="small muted">${L('終わるまで、この画面を開いたままにしてください', 'Keep this screen open until it is done')}</p></div>`;
  const row = (to, n, i, x, on) => `<button type="button" class="pickrow" data-a="scto" data-v="${esc(to)}" aria-pressed="${on}">${svg(i, 24)}<span><b>${esc(n)}</b><small>${x}</small></span>${on ? svg('check', 20) : ''}</button>`;
  const press = !v.to ? L('自分だけに戻す', 'Make it private') : same ? v.to === 'all' ? L('公開中', 'Shared') : L('共有中', 'Shared') : was === v.to ? L('相手に見える内容を更新', 'Update what they see') : v.to === 'all' ? L('みんなに公開する', 'Share with everyone') : L('このグループに見せる', 'Share with this group');
  return `${trialNote()}<div class="picks">${row('', L('自分だけ', 'Only me'), 'lock', L('この端末の中だけに残ります', 'Stays on this device'), !v.to)}
    ${db.groups.map(g => row(g.code, g.name, 'group', L('知り合いだけ。このグループの人が見られます', 'Friends only. People in this group can see it'), v.to === g.code)).join('')}
    ${db.groups.length < MAXGROUPS ? `<button type="button" class="pickrow" data-a="gnew" data-v="${esc(v.id)}">${svg('plus', 24)}<span><b>${db.groups.length ? L('グループを作る', 'New group') : L('知り合いだけ', 'Friends only')}</b><small>${db.groups.length ? L('見せる人を分けたいとき', 'To share with different people') : L('グループを作って、招待した人だけに見せます', 'Make a group and share only with people you invite')}</small></span></button>` : ''}
    ${PUBLIC ? row('all', L('みんなに公開', 'Everyone'), 'globe', L('アプリを使う人みんなの一覧に出ます', 'Shown in the list for everyone using the app'), v.to === 'all') : ''}</div>
    ${grp && c.video && crowd.film ? `<label class="check"><input type="checkbox" id="scfilm"${film ? ' checked' : ''}><span>${L('動画も見せる', 'Share the video too')}</span></label>${film ? `<p class="flag">${svg('info', 18)}<span>${c.video.b ? L('動画は、戦いの部分だけを小さくして送ります。写ったゲーム内の名前や、途中に出た通知は、相手にも見えます。', 'Only the fight part is sent, made smaller. In-game names and any notifications that popped up will be visible.') : L('動画は、最初から最後までを小さくして送ります。写ったゲーム内の名前、チャット、通知は、相手にも見えます。', 'The whole video is sent, made smaller. In-game names, chat and notifications in it will be visible.')}</span></p>` : ''}` : ''}
    ${v.to ? `<div class="cap"><b>${L('相手に見える内容', 'What they see')}</b></div>${stageCard(cleanClear({ ...out, id: 'pre', at: c.at }))}
    <ul class="in"><li>${svg('close', 18)}${L('あなたの名前とほかの記録は入りません', 'Your name and other clears are not included')}</li>${c.note && !grp ? `<li>${svg('close', 18)}${L('メモは入りません', 'The note is not included')}</li>` : ''}${c.video && !film ? `<li>${svg('close', 18)}${L('端末の中の動画は入りません', 'The video on this device is not included')}</li>` : ''}</ul>` : ''}
    ${same && !v.to ? '' : `<button type="button" class="btn main" data-a="scgo"${same ? ' disabled' : ''}>${press}</button>`}
    ${was ? `<p class="muted small">${L('いつでも変えたり、自分だけに戻したりできます。もう見た人の画面には、しばらく残ることがあります。', 'You can change this or make it private any time. People who already saw it may still see it for a while.')}</p>` : ''}`;
}
const trialNote = () => HUB === 'trial' ? `<p class="flag">${svg('info', 18)}${L('開発版のお試しです。送っても、この端末の中だけに残ります', 'Preview only. Nothing leaves this device')}</p>` : '';

/* ---------- 知り合いの一覧 ---------- */
const groupNow = () => groupOf(sv.grp) || db.groups[0];
function groupBar() {
  const g = groupNow(); if (!g) return '';
  return `<div class="row grow-row"><div class="chips grow">${db.groups.map(x => `<button type="button" data-a="sgrp" data-v="${x.code}" aria-pressed="${x === g}">${esc(x.name)}</button>`).join('')}</div><button type="button" class="btn" data-a="gopen" data-v="${g.code}">${svg('share', 17)}${L('招待', 'Invite')}</button>${db.groups.length < MAXGROUPS ? `<button type="button" class="btn icon" data-a="gnew" aria-label="${L('グループを作る', 'New group')}">${svg('plus', 20)}</button>` : ''}</div>`;
}
const groupEmpty = () => `<div class="empty"><i class="medal big none">${svg('group', 34)}</i><p>${L('グループを作って招待すると、知り合いだけで突破の記録を見せ合えます。', 'Make a group, invite friends, and share clears just among yourselves.')}</p><button type="button" class="btn main" data-a="gnew">${L('グループを作る', 'New group')}</button></div>`;
let seeing = false, sawAt = 0;
async function groupGet(now) {
  if (!HUB || !db.groups.length || seeing || (!now && Date.now() - sawAt < 12e4)) return;
  seeing = true; sawAt = Date.now();
  try {
    const r = await hubCall({ dev: myId(), see: db.groups.map(g => g.code) }); if (!r.ok) throw 0;
    crowd.groups = cleanSeen(r.groups); crowd.film = +r.film || 0; keepCrowd(); if (tab === 'stage' && sv.who === 'grp') redraw(); if (view?.to && view.id && !view.send) drawKeep();
  } catch { /* 電波がないときは、前に受け取った分を見せる */ }
  seeing = false;
}
const groupAct = {
  stseen2: filmSeen,
  sgrp: v => { sv.grp = v; redraw(); }, gnew: v => groupNew(v), gopen: v => groupSheet(v),
  gmake: () => {
    const name = $('#gname').value.trim(), back = view.back; if (!name) return toast(L('名前を入れてください', 'Enter a name'));
    const g = { code: newCode(), name: name.slice(0, 20) }; db.groups.push(g); if (!store()) { db.groups.pop(); return; }
    sv.grp = g.code; if (back) { scopeSheet(back, g.code); toast(L('グループを作りました。招待は「知り合い」の一覧から送れます', 'Group made. Send invites from the Friends list')); } else groupSheet(g.code); redraw();
  },
  gjoin: () => {
    const g = shared.group;
    if (!groupOf(g.code)) { if (db.groups.length >= MAXGROUPS) return toast(L(`グループは${MAXGROUPS}つまでです`, `Up to ${MAXGROUPS} groups`)); db.groups.push({ ...g }); if (!store()) { db.groups.pop(); return; } }
    Object.assign(sv, { who: 'grp', grp: g.code, kind: '', phase: 0, no: '' }); show('stage'); groupGet(true); toast(L('参加しました', 'Joined'));
  },
  gleave: code => once(async () => {
    const g = groupOf(code), mine = db.clears.filter(c => c.hub && c.to === code);
    if (!confirm(L(`「${g.name}」から抜けますか？${mine.length ? `自分が見せている${mine.length}件も取り下げます。` : ''}`, `Leave "${g.name}"?${mine.length ? ` Your ${mine.length} shared clears will be taken back.` : ''}`))) return;
    if (!await hubSend({ leave: code })) return;
    db.groups = db.groups.filter(x => x !== g); for (const c of mine) unshare(c); delete crowd.groups[code]; keepCrowd(); store(); close(); toast(L('抜けました', 'You left the group'));
  }),
  stscope: id => scopeSheet(id),
  scto: v => { view.to = v; drawKeep(); },
  scgo: () => once(async () => {
    const v = view, c = db.clears.find(x => x.id === v.id);
    if (!v.to) { if (!await hubSend({ drop: c.hub })) return; unshare(c); store(); toast(L('自分だけに戻しました', 'Only you can see it now')); }
    else {
      const film = filmOn(v, c), r = await hubSend({ clear: outBody(c, v.to), to: v.to, ...(c.hub && { id: c.hub }) }); if (!r) return;
      if (c.hub !== r.id) delete c.film; Object.assign(c, { hub: r.id, to: v.to, sum: sentSum(c, v.to) }); store();
      if (v.to !== 'all' && filmTodo(c, film) && !await filmSend(v, c, film)) { if (view === v) { v.send = ''; drawKeep(); } redraw(); return; } toast(v.to === 'all' ? L('公開しました。ありがとうございます', 'Shared. Thank you') : L('グループに見せました', 'Shared with the group'));
    }
    if (view === v) close(); else redraw();
  }),
};
const unshare = c => { c.hub = ''; delete c.to; delete c.sum; delete c.film; };
/* 前の版で「みんなに公開」にした記録を、自分だけに戻す。取り下げられるまでは印を残し、次に開いたときにまた試す */
async function endPublic() {
  const l = PUBLIC || !HUB ? [] : db.clears.filter(c => c.hub && toOf(c) === 'all'); let n = 0;
  for (const c of l) try { if (!(await hubCall({ dev: myId(), drop: c.hub })).ok) break; unshare(c); n++; } catch { break; }
  if (n) { store(); redraw(); toast(L(`「みんなに公開」をやめたため、${n}件を自分だけに戻しました。記録は残っています`, `Public sharing has ended. ${n} of your clears are private again. Nothing was deleted`)); }
}

/* ---------- 知り合いに動画を渡す ---------- */
const sendStep = (v, text, n) => { if (view !== v) throw new Error('closed'); v.sent = n; if (v.send !== text) { v.send = text; drawKeep(); } else { const b = $('#sendbar'); if (b) b.style.width = `${Math.round(n * 100)}%`; } };
const b64Of = blob => new Promise((ok, ng) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = ng; r.readAsDataURL(blob); });
/* 動画を小さくして送る。on が false なら、送った動画を取り下げる。うまくいかなくても、記録そのものは見せたままにする */
async function filmSend(v, c, on) {
  if (!on) { if (!await hubSend({ nofilm: c.hub })) return false; delete c.film; store(); return true; }
  const small = L('動画を小さくしています', 'Making the video smaller');
  try {
    sendStep(v, small, 0); const file = await filmGet(c.id); if (!file) { toast(L('この端末に動画がありません。記録は見せました', 'The video is not on this device. The clear was shared without it')); return false; }
    const s = await shrinkFilm(file, c.video.a, c.video.b, n => sendStep(v, small, n)); if (!s) { toast(L('この端末では動画を小さくできませんでした。記録は見せました', 'This device could not make the video smaller. The clear was shared without it')); return false; }
    sendStep(v, L(`動画を送っています（${mb(s.blob.size)}）`, `Sending the video (${mb(s.blob.size)})`), 1);
    const r = await hubCall({ dev: myId(), film: { id: c.hub, d: Math.max(1, Math.round(s.d)), data: await b64Of(s.blob) } });
    if (!r.ok) { toast(r.why === 'films' ? L('見せられる動画の数を超えています。古い記録の動画を外してください', 'You are sharing too many videos. Turn off the video on an older clear') : r.why === 'full' ? L('今は動画を置く場所がいっぱいです。記録は見せました', 'There is no room for videos right now. The clear was shared without it') : L('動画を送れませんでした。もう一度押してください', 'Could not send the video. Please try again')); return false; }
    c.film = { s: s.blob.size, d: Math.round(s.d) }; store(); groupGet(true); return true;
  } catch (e) { if (view === v) toast(L('動画を送れませんでした。電波を確かめて、もう一度押してください', 'Could not send the video. Check your connection and try again')); else toast(L('途中で閉じたので、動画は送っていません', 'You closed it, so the video was not sent')); return false; }
}
/* 知り合いの動画を受け取って見る。受け取った動画は、アプリを閉じるまで覚えておく */
const gotFilms = new Map();
async function filmSeen(id) {
  const g = groupNow(), c = (crowd.groups[g?.code] || []).find(x => x.id === id); if (!c?.film) return; const key = id + c.film.v, name = `${stageName(c)} ${c.no}`;
  open(name, v => v.url ? `<video class="shot" src="${v.url}" controls playsinline autoplay></video>` : `<div class="busy" role="status"><p>${L('動画を受け取っています', 'Getting the video')}</p><div class="prog"><i id="sendbar" style="width:0"></i></div></div>`, {}); const v = view;
  try {
    let b = gotFilms.get(key); if (!b) {
      const parts = []; let n = 0, size = 1; while (n < size) { const r = await hubCall({ dev: myId(), play: id, code: g.code, from: n }); if (view !== v) return; if (!r.ok || !r.data) throw new Error(r.why); const x = Uint8Array.from(atob(r.data), q => q.charCodeAt(0)); if (!x.length) throw 0; parts.push(x); n += x.length; size = r.size; const bar = $('#sendbar'); if (bar) bar.style.width = `${Math.round(n / size * 100)}%`; }
      b = new Blob(parts, { type: 'video/mp4' }); gotFilms.set(key, b);
    }
    v.url = URL.createObjectURL(b); drawSheet();
  } catch (e) { if (view !== v) return; close(); toast(e?.message === 'none' ? L('この動画は、もう見られません', 'This video is no longer available') : L('動画を受け取れませんでした。もう一度押してください', 'Could not get the video. Please try again')); }
}
document.addEventListener('change', e => { if (e.target.id === 'scfilm' && view) { view.filmOff = !e.target.checked; drawKeep(); } });
