/* AFKステージを突破した編成の記録。難しいステージは、借りた英雄1体を足して6人で挑める。
   自分の記録は端末の中に残し、リンクで送れる。集める場所（hub.js の HUB）があれば、みんなにも公開できる。
   リンクは #s= より後ろに中身を入れるので、サーバーには送られない。 */
'use strict';
const SEASON = 8;
const STAGES = { n: [L('通常', 'Normal'), 900], v: [L('先鋒', 'Vanguard'), 0], j: [L('旅立ちの章', 'First Journey'), 0] }, PHASES = [1, 2, 3];
const sv = { who: 'me', kind: '', no: '' };
const stageName = c => `${STAGES[c.kind][0]}${c.kind === 'v' ? L(`・フェーズ${c.phase}`, `, phase ${c.phase}`) : ''}`;

/* ---------- 形を確かめる。リンク、ファイル、みんなの記録のどれも、ここを通ってから画面に出る ---------- */
/* リプレイのリンクは https だけ。開く先が分かるように、サイトの名前を一緒に出す */
const urlOf = s => { try { const u = new URL(String(s).trim()); return u.protocol === 'https:' && !u.username && !u.password && u.href.length <= 300 ? u : null; } catch { return null; } };
const heroOk = h => typeof h === 'string' && (h === 'Twins' || (has(PIECE, h) && !isSpirit(h) && !PAIRS[h]));
const cleanGrow = r => r && Number.isInteger(r.k) && r.k >= -4 && r.k <= 4 ? { k: r.k, e: Number.isInteger(r.e) && r.e >= 0 && r.e <= 29 ? r.e : null, c: typeof r.c === 'string' && CMARK[r.c] ? r.c : null } : null;
function cleanClear(c) {
  if (!c || typeof c !== 'object' || !has(STAGES, c.kind)) return null;
  const no = +c.no; if (!Number.isInteger(no) || no < 1 || no > 99999) return null;
  const team = [...new Set((Array.isArray(c.team) ? c.team : []).map(nowHero).filter(heroOk))].slice(0, 5), help = nowHero(c.help); if (!team.length) return null;
  const lent = heroOk(help) && !team.includes(help) ? help : '', grow = {};
  for (const [h, r] of Object.entries(obj(c.grow))) { const x = cleanGrow(r), n = nowHero(h); if (x && (team.includes(n) || n === lent)) grow[n] = x; }
  return { id: okId(c.id) ? c.id : uid(), at: +c.at || Date.now(), season: Number.isInteger(c.season) && c.season > 0 && c.season < 999 ? c.season : SEASON, kind: c.kind, phase: c.kind === 'v' && PHASES.includes(+c.phase) ? +c.phase : c.kind === 'v' ? 1 : 0, no, team, help: lent, art: ARTIFACTS.includes(nowName('art', c.art)) ? nowName('art', c.art) : '', grow, url: urlOf(c.url)?.href || '', note: str(c.note, 200), hub: okId(c.hub) ? c.hub : '' };
}
const cleanClears = l => { const ids = new Set(); return (Array.isArray(l) ? l : []).map(cleanClear).filter(c => c && !ids.has(c.id) && ids.add(c.id)); };

/* ---------- リンク ---------- */
function stageLink(c) {
  const n = h => { const i = IDS.hero.indexOf(h); return i < 0 ? h : i; }, all = c.help ? [...c.team, c.help] : c.team;
  const body = b64(new TextEncoder().encode(JSON.stringify([1, c.season, c.kind, c.phase, c.no, c.team.map(n), c.help ? n(c.help) : '', c.art, all.map(h => { const r = c.grow[h]; return r ? [r.k, r.e, r.c || ''] : 0; }), c.url, c.note])));
  return location.href.split(/[?#]/)[0] + '#s=' + body + sumOf(body);
}
function openStage(src) {
  const m = String(src).match(/#s=([\w-]*)/); if (!m) return null;
  const s = m[1], body = s.slice(0, -2);
  if (s.length < 12 || s.length > 4000 || sumOf(body) !== s.slice(-2)) return { bad: 'broken' };
  try {
    const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
    if (a[0] > 1) return { bad: 'newer' };
    const h = x => typeof x === 'number' ? IDS.hero[x] : x, team = a[5].map(h), help = a[6] === '' ? '' : h(a[6]), all = help ? [...team, help] : team;
    const c = cleanClear({ season: a[1], kind: a[2], phase: a[3], no: a[4], team, help, art: a[7], grow: Object.fromEntries(all.map((x, i) => [x, a[8][i] ? { k: a[8][i][0], e: a[8][i][1], c: a[8][i][2] } : null])), url: a[9], note: a[10] });
    /* この版にない英雄が入っていれば、読めたことにしない */
    return c && c.team.length === team.length && !!c.help === !!help ? { stage: c } : { bad: c ? 'newer' : 'broken' };
  } catch { return { bad: 'broken' }; }
}

/* ---------- 一覧 ---------- */
const lentMark = () => `<i class="lent">${L('借', 'Lent')}</i>`;
const stageTeam = c => `<div class="six">${c.team.map(h => tagged(h, c.grow[h])).join('')}${c.help ? `<span class="plus">${svg('plus', 16)}</span><span class="lend">${tagged(c.help, c.grow[c.help])}${lentMark()}</span>` : ''}</div>`;
const replay = c => { const u = urlOf(c.url); return u ? `<a class="btn" href="${esc(u.href)}" target="_blank" rel="noopener noreferrer nofollow">${svg('play', 18)}<span>${L('リプレイ', 'Replay')}<small>${esc(u.hostname.replace(/^www\./, ''))}</small></span></a>` : ''; };
const stageCard = (c, mine) => `<section class="team stage"><div class="row"><div class="grow"><small class="muted">${stageName(c)}${c.season !== SEASON && c.kind !== 'j' ? L(`・シーズン${c.season}`, `, season ${c.season}`) : ''}</small><h2 class="num">${c.no}</h2></div>${c.art ? `<b class="art">${esc(c.art)}</b>` : ''}</div>
  ${stageTeam(c)}${c.note ? `<p class="small">${esc(c.note)}</p>` : ''}
  <div class="tools">${replay(c)}${mine === undefined ? '' : `<button type="button" class="btn" data-a="stlink" data-v="${mine ? '' : '~'}${c.id}">${svg('link', 18)}${L('送る', 'Send')}</button>`}${mine ? `<button type="button" class="btn icon" data-a="stedit" data-v="${c.id}" aria-label="${L('直す', 'Edit')}">${svg('text', 20)}</button>` : ''}</div></section>`;
function stagePage() {
  hubGet();
  const all = sv.who === 'all', from = all ? crowd.clears : db.clears, seg = (a, k, t, on) => `<button type="button" data-a="${a}" data-v="${k}" aria-pressed="${on}">${t}</button>`;
  return `${headBar(L('AFKステージ', 'AFK Stages'), 'stage')}<div class="stack">
    ${HUB ? `<div class="seg slim">${seg('swho', 'all', L('みんな', 'Everyone'), all)}${seg('swho', 'me', L('自分', 'Mine'), !all)}</div>` : ''}
    <div class="row"><div class="seg slim grow">${Object.entries(STAGES).map(([k, [t]]) => seg('skind', k, t, sv.kind === k)).join('')}</div></div>
    ${from.length ? `<input type="search" inputmode="numeric" id="sq" placeholder="${L('ステージ番号で探す', 'Find a stage number')}" autocomplete="off" aria-label="${L('ステージ番号', 'Stage number')}" value="${esc(sv.no)}">` : ''}
    <div id="shits">${stageHits(from, !all)}</div></div>
    <div class="dock pair"><button type="button" class="btn" data-a="pastelink">${svg('link', 18)}${L('リンクを開く', 'Open a link')}</button><button type="button" class="btn main" data-a="stnew">${svg('plus', 18)}${L('記録する', 'Add')}</button></div>`;
}
function stageHits(from, mine) {
  const no = sv.no.normalize('NFKC').replace(/\D/g, ''), list = from.filter(c => (!sv.kind || c.kind === sv.kind) && (!no || String(c.no).startsWith(no))).sort((a, b) => b.season - a.season || b.no - a.no || b.at - a.at);
  return list.length ? `<div class="stack in">${list.slice(0, 60).map(c => stageCard(c, mine)).join('')}</div>` : `<div class="empty"><i class="medal big none">${svg('peak', 34)}</i><p>${from.length ? L('見つかりません', 'Nothing found') : L('突破した編成を記録しよう', 'Save the team that cleared a stage')}</p></div>`;
}

/* ---------- 記録する ---------- */
function stageForm(c) {
  const last = db.clears[0];
  open(c ? L('記録を直す', 'Edit') : L('突破した編成', 'A team that cleared'), drawStage, { c: c ? structuredClone(c) : { id: '', kind: sv.kind || last?.kind || 'n', phase: last?.phase || 1, no: '', team: [], help: '', art: '', grow: {}, url: '', note: '', season: SEASON, hub: '' }, pick: '', q: '', fac: '' }, 'full');
}
const stageSlots = v => { const c = v.c, slot = (h, lend) => h ? `<button type="button" class="face${lend ? ' lend' : ''}" data-a="stpick" data-v="${lend ? 'help' : 'team'}" aria-label="${esc(heroName(h))}">${medal(h, true)}<span>${nameHTML(heroName(h))}</span>${lend ? lentMark() : ''}</button>` : `<button type="button" class="face${lend ? ' lend' : ''}" data-a="stpick" data-v="${lend ? 'help' : 'team'}" aria-label="${lend ? L('借りた英雄を選ぶ', 'Pick the borrowed hero') : L('英雄を選ぶ', 'Pick a hero')}"><i class="medal none">${svg('plus', 20)}</i><span>${lend ? L('借りた', 'Borrowed') : ''}</span></button>`; return `<div class="slots six">${Array.from({ length: 5 }, (_, i) => slot(c.team[i])).join('')}${slot(c.help, true)}</div>`; };
function drawStage(v) {
  const c = v.c;
  if (v.pick) {
    return `<div class="find">${stageSlots(v)}<div class="two"><div class="seg slim">${[['team', `${c.team.length}/5`], ['help', L('借りる', 'Borrow')]].map(([k, t]) => `<button type="button" data-a="stpick" data-v="${k}" aria-pressed="${v.pick === k}">${t}</button>`).join('')}</div><button type="button" class="btn main" data-a="stpick" data-v="">${svg('check', 20)}${L('決定', 'Done')}</button></div>
      <input type="search" id="stq" placeholder="${L('英雄を検索', 'Search')}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="${L('英雄を検索', 'Search by name')}" value="${esc(v.q)}">${facChips('stfac', v.fac, L('すべて', 'All'))}</div><div id="sthits">${pickStage(v)}</div>`;
  }
  const mine = [...c.team, c.help].filter(h => h && h !== c.help && usable(db.roster[h]));
  return `<div class="seg slim">${Object.entries(STAGES).map(([k, [t]]) => `<button type="button" data-a="stkind" data-v="${k}" aria-pressed="${c.kind === k}">${t}</button>`).join('')}</div>
    ${c.kind === 'v' ? `<div class="seg slim">${PHASES.map(p => `<button type="button" class="num" data-a="stphase" data-v="${p}" aria-pressed="${c.phase === p}">${L(`フェーズ${p}`, `Phase ${p}`)}</button>`).join('')}</div>` : ''}
    <label class="field">${L('ステージ番号', 'Stage number')}<input type="text" id="stno" inputmode="numeric" maxlength="5" value="${esc(c.no)}"></label>
    ${stageSlots(v)}
    ${mine.length ? `<p class="flag">${svg('person', 18)}${L('登録してあるランクと武器も一緒に残ります', 'Ranks and weapons you entered are kept with it')}</p>` : ''}
    <label class="field">${L('アーティファクト', 'Artifact')}<select id="start"><option value="">–</option>${ARTIFACTS.map(a => `<option${a === c.art ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
    <label class="field">${L('リプレイ動画のリンク', 'Replay video link')}<input type="text" id="sturl" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://" value="${esc(c.url)}"></label>
    <label class="field">${L('メモ（配置やコツ）', 'Note (placement, tips)')}<textarea id="stnote" maxlength="200" rows="2">${esc(c.note)}</textarea></label>
    <button type="button" class="btn main" data-a="stsave">${L('保存', 'Save')}</button>
    ${c.id ? `<button type="button" class="btn danger" data-a="stdel">${svg('trash', 18)}${L('削除', 'Delete')}</button>` : ''}`;
}
function pickStage(v) {
  const q = kana(v.q), c = v.c, list = ALLHEROES().filter(h => (!v.fac || heroFac(h) === v.fac) && (!q || found(h, q))), on = h => v.pick === 'help' ? c.help === h : c.team.includes(h);
  return `<div class="heroes four">${list.map(h => `<button type="button" class="hero" data-a="stput" data-v="${esc(h)}"${on(h) ? ' data-on' : ''}>${medal(h, true)}<b>${nameHTML(heroName(h))}</b></button>`).join('')}</div>`;
}
const keepStage = () => { if ($('#stno')) Object.assign(view.c, { no: $('#stno').value, art: $('#start').value, url: $('#sturl').value, note: $('#stnote').value }); };
function saveStage() {
  keepStage();
  const c = view.c, no = String(c.no).normalize('NFKC').replace(/\D/g, '');
  if (!no) return toast(L('ステージ番号を入れてください', 'Enter the stage number'));
  if (c.kind === 'n' && +no > STAGES.n[1]) return toast(L(`通常ステージは${STAGES.n[1]}までです`, `Normal stages end at ${STAGES.n[1]}`));
  if (!c.team.length) return toast(L('英雄を選んでください', 'Pick the heroes'));
  if (c.url.trim() && !urlOf(c.url)) return toast(L('リンクは https:// から始まるものを貼ってください', 'The link must start with https://'));
  /* 借りた英雄は人のものなので、自分の育成を付けない */
  const grow = Object.fromEntries(c.team.filter(h => usable(db.roster[h])).map(h => [h, c.grow[h] || db.roster[h]]));
  if (c.help && c.grow[c.help]) grow[c.help] = c.grow[c.help];
  const x = cleanClear({ ...c, id: c.id || uid(), no: +no, grow, at: c.id ? c.at : Date.now() }), i = db.clears.findIndex(y => y.id === x.id), was = db.clears;
  db.clears = i < 0 ? [x, ...was] : was.map(y => y === was[i] ? x : y);
  if (!store()) { db.clears = was; return; }
  Object.assign(sv, { who: 'me', kind: sv.kind && x.kind, no: '' }); close(); toast(L('保存しました', 'Saved'));
}

/* ---------- 送る ---------- */
function stageLinkSheet(c, mine) {
  const url = stageLink(c);
  open(L('リンクで送る', 'Send as a link'), v => { const now = mine && db.clears.find(x => x.id === c.id); return `${stageCard(c)}
    <div class="two">${navigator.share ? `<button type="button" class="btn main" data-a="sendlink">${svg('share', 18)}${L('送る', 'Send')}</button>` : ''}<button type="button" class="btn${navigator.share ? '' : ' main wide'}" data-a="copylink">${svg('copy', 18)}${L('コピー', 'Copy')}</button></div>
    <ul class="in"><li class="yes">${svg('check', 18)}${L('ステージ、英雄、ランク、武器、リプレイ、メモ', 'Stage, heroes, ranks, weapons, replay, note')}</li></ul>
    ${HUB && mine ? now.hub ? `<p class="flag">${svg('check', 18)}${L('みんなに公開しています', 'Shared with everyone')}</p><button type="button" class="btn danger" data-a="stunpost">${L('公開をやめる', 'Stop sharing')}</button>` : `<button type="button" class="btn" data-a="stpost">${svg('globe', 18)}${L('みんなに公開', 'Share with everyone')}</button><p class="muted small">${L('名前は出ません。メモは送りません。', 'No name is shown and the note is not sent.')}</p>` : ''}`; },
  { url, say: `AFK Tactica ${stageName(c)} ${c.no}`, id: c.id });
}
function stageShared() {
  const c = shared.stage;
  return `${headBar(L('届いた記録', 'Shared'), 'stage')}<div class="stack">${stageCard(c)}</div>
    <div class="dock pair"><button type="button" class="btn" data-a="tab" data-v="stage">${L('閉じる', 'Close')}</button><button type="button" class="btn main" data-a="stkeep">${svg('mark', 18)}${L('自分の記録に入れる', 'Save to mine')}</button></div>`;
}
const alike = (a, b) => ['season', 'kind', 'phase', 'no', 'help', 'art'].every(k => a[k] === b[k]) && [...a.team].sort().join() === [...b.team].sort().join();
const stageAct = {
  swho: v => { sv.who = v; redraw(); }, skind: v => { sv.kind = sv.kind === v ? '' : v; redraw(); },
  stnew: () => stageForm(), stedit: id => stageForm(db.clears.find(c => c.id === id)),
  stkind: v => { keepStage(); view.c.kind = v; drawKeep(); }, stphase: v => { keepStage(); view.c.phase = +v; drawKeep(); },
  stpick: v => { keepStage(); view.pick = v; if (v) { drawKeep(); } else { view.q = view.fac = ''; drawSheet(); } }, stfac: v => { view.fac = v; view.q = $('#stq').value; drawSheet(); sheet.scrollTop = 0; },
  stput: h => {
    const c = view.c;
    if (view.pick === 'help') { c.help = c.help === h ? '' : h; c.team = c.team.filter(x => x !== h); delete c.grow[h]; }
    else if (c.team.includes(h)) { c.team = c.team.filter(x => x !== h); delete c.grow[h]; }
    else if (c.team.length >= 5) return toast(L('自分の英雄は5体までです。6体目は「借りる」で選びます', 'Five of your own at most. Pick the sixth under Borrow'));
    else { c.team.push(h); if (c.help === h) c.help = ''; }
    view.q = $('#stq').value; drawKeep();
  },
  stsave: saveStage,
  stdel: () => { if (!confirm(L('この記録を削除しますか？元に戻せません。', 'Delete this record? This cannot be undone.'))) return; const c = db.clears.find(x => x.id === view.c.id); db.clears = db.clears.filter(x => x !== c); store(); close(); toast(L('削除しました', 'Deleted')); if (HUB && c.hub) hubSend({ drop: c.hub }); },
  stlink: v => v[0] === '~' ? stageLinkSheet(crowd.clears.find(c => c.id === v.slice(1))) : stageLinkSheet(db.clears.find(c => c.id === v), true),
  stkeep: () => { const c = shared.stage, have = db.clears.find(x => alike(x, c)); if (!have) { db.clears = [{ ...c, id: uid(), at: Date.now(), hub: '' }, ...db.clears]; if (!store()) { db.clears.shift(); return; } } Object.assign(sv, { who: 'me', kind: '', no: '' }); show('stage'); toast(have ? L('もう保存してあります', 'Already saved') : L('保存しました', 'Saved')); },
  stpost: () => once(async () => { const c = db.clears.find(x => x.id === view.id), { season, kind, phase, no, team, help, art, grow, url } = c, r = await hubSend({ clear: { season, kind, phase, no, team, help, art, grow, url } }); if (r) { c.hub = r.id; store(); toast(L('公開しました。ありがとうございます', 'Shared. Thank you')); if (view) drawKeep(); } }),
  stunpost: () => once(async () => { const c = db.clears.find(x => x.id === view.id); if (await hubSend({ drop: c.hub })) { c.hub = ''; store(); toast(L('公開をやめました', 'No longer shared')); if (view) drawKeep(); } }),
};
document.addEventListener('input', e => {
  if (e.target.id === 'sq') { sv.no = e.target.value; const all = sv.who === 'all'; $('#shits').innerHTML = stageHits(all ? crowd.clears : db.clears, !all); }
  if (e.target.id === 'stq') { view.q = e.target.value; $('#sthits').innerHTML = pickStage(view); }
});
