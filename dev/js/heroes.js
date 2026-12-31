/* 英雄の一覧と、1体ずつの画面 */
'use strict';
const hv = { q: '', fac: '', tag: '', show: 'list', field: 'p', src: '' };
const heroFac = h => piece(h === 'Twins' ? 'Elijah' : h).faction, JOB_EN = { 'タンク': 'Tank', '戦士': 'Warrior', '暗殺者': 'Rogue', '射手': 'Marksman', '魔導士': 'Mage', 'サポート': 'Support' }, heroJob = h => { const j = piece(h === 'Twins' ? 'Elijah' : h).job; return L(j, JOB_EN[j]); };
const found = (h, q) => kana(heroName(h)).includes(q) || kana(h).includes(q);
/* 出せる評価の出どころ。みんなの投票は集める場所ができてから、メモはファイルを読み込んだ人だけ */
const sources = () => [HUB && ['all', L('みんな', 'Everyone')], Object.keys(notes.heroes).length && ['memo', L('メモ', 'Notes')], ['me', L('自分', 'Mine')]].filter(Boolean);
const srcNow = () => { const s = sources().map(x => x[0]); return s.includes(hv.src) ? hv.src : s[0]; };
const gradeOf = (src, h, k) => src === 'all' ? crowdOf(h, k)?.g : src === 'memo' ? notes.heroes[h]?.t[k] : db.votes[h]?.[k];
const gmark = (g, x = '') => `<b class="g${x}" data-g="${g || ''}">${g || '–'}</b>`;
const heroBtn = h => `<button type="button" class="hero" data-a="hero" data-v="${esc(h)}">${medal(h, true)}<b>${nameHTML(heroName(h))}</b></button>`;

function heroHits() {
  const q = kana(hv.q), list = ALLHEROES().filter(h => (!hv.fac || heroFac(h) === hv.fac) && (!hv.tag || INFO[h]?.[2].includes(hv.tag)) && (!q || found(h, q)));
  return `<p class="muted small num">${L(`${list.length}体`, `${list.length} heroes`)}</p><div class="heroes four">${list.map(heroBtn).join('')}</div>`;
}
function tierRows() {
  const src = srcNow(), at = Object.fromEntries(GRADES.map(g => [g, []])), none = [];
  for (const h of ALLHEROES()) (at[gradeOf(src, h, hv.field)] || none).push(h);
  const any = none.length < ALLHEROES().length, faces = l => l.map(h => `<button type="button" data-a="hero" data-v="${esc(h)}" aria-label="${esc(heroName(h))}"${src === 'all' && crowdOf(h, hv.field)?.few ? ' class="few"' : ''}>${medal(h, true)}</button>`).join('');
  return `${any ? `<div class="tiers">${GRADES.map(g => `<div>${gmark(g)}<div>${faces(at[g])}</div></div>`).join('')}</div>` : `<div class="empty"><i class="medal big none">${svg('star', 34)}</i><p>${src === 'all' ? L('まだ投票がありません', 'No votes yet') : L('英雄をタップして、ティアを付ける', 'Tap a hero to rate it')}</p></div>`}
    ${src === 'all' && any ? `<p class="muted small">${L(`薄い英雄は、投票が${FEW}人に届いていません。`, `Faded heroes have fewer than ${FEW} votes.`)}</p>` : ''}
    ${none.length ? `<details class="box"${any ? '' : ' open'}><summary>${L('まだティアがない英雄', 'Not rated yet')}<span class="muted num">${none.length}</span></summary><div class="tray">${faces(none)}</div></details>` : ''}`;
}
function heroesPage() {
  hubGet();
  const s = sources(), src = srcNow(), pick = (a, k, t, on) => `<button type="button" data-a="${a}" data-v="${k}" aria-pressed="${on}">${t}</button>`;
  return `${headBar(L('英雄情報', 'Heroes'), 'heroes')}<div class="stack">
    <div class="seg slim">${pick('hshow', 'list', `${svg('person', 17)} ${L('一覧', 'List')}`, hv.show === 'list')}${pick('hshow', 'tier', `${svg('chart', 17)} ${L('ティア', 'Tiers')}`, hv.show === 'tier')}</div>
    ${hv.show === 'list' ? `<input type="search" id="hq" placeholder="${L('英雄を検索', 'Search')}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="${L('英雄を検索', 'Search by name')}" value="${esc(hv.q)}">
      ${facChips('hfac', hv.fac, L('すべて', 'All'))}<div class="chips">${Object.entries(INFO_TAGS).map(([k, t]) => pick('htag', k, L(...t), hv.tag === k)).join('')}</div><div id="hhits">${heroHits()}</div>`
    : `<div class="seg slim">${Object.entries(FIELDS_S).map(([k, t]) => pick('hfield', k, t, hv.field === k)).join('')}</div>
      ${s.length > 1 ? `<div class="seg slim">${s.map(([k, t]) => pick('hsrc', k, t, src === k)).join('')}</div>` : ''}${tierRows()}`}</div>
    ${hv.show === 'tier' && src !== 'memo' ? voteDock() : ''}`;
}
const voteDock = () => unsent() ? `<div class="dock"><button type="button" class="btn main wide" data-a="sendvotes">${svg('share', 18)}${L(`${nVotes(db.votes)}件の投票を送る`, `Send ${nVotes(db.votes)} ratings`)}</button></div>` : '';

/* ---------- 1体の画面 ---------- */
/* 集計にある型のうち、その英雄が入るもの。戦った数の多い順 */
const recordOf = h => GROUPS.filter(g => g.core.includes(h) && g.w + g.l >= 10).sort((a, b) => b.w + b.l - a.w - a.l);
/* 上から 基礎情報、スキル、頂上リーグの記録、Prydwenのティア、ティアの入力 */
const ROLES = { d: L('アタッカー', 'Damage dealer'), s: L('スペシャリスト', 'Specialist'), u: L('サポート', 'Support'), t: L('タンク', 'Tank') };
const SLOTS = [[L('必殺', 'Ultimate'), 'Lv1'], [L('スキル1', 'Skill 1'), 'Lv11'], [L('スキル2', 'Skill 2'), 'Lv31'], [L('天賦', 'Focus'), 'L+'], [L('武器', 'Weapon'), 'M+'], [L('覚醒', 'Enhance'), 'S+']];
function heroFacts(h) {
  const [role, dmg, range, on] = FACTS[h] || [];
  return role ? `<dl class="facts">${[[L('役割', 'Role'), ROLES[role]], [L('ダメージ', 'Damage'), dmg === 'p' ? L('物理', 'Physical') : L('魔法', 'Magic')], [L('射程', 'Range'), range >= 20 ? L('全体', 'All') : L(`${range}マス`, `${range} ${range > 1 ? 'tiles' : 'tile'}`)], [L('登場', 'Released'), on.slice(0, 7).replace('-', '/')]].map(([k, v]) => `<div><dt>${k}</dt><dd class="num">${v}</dd></div>`).join('')}</dl>` : '';
}
/* 武器の段（+5、+10、+15）だけを太くして、どこまで上げると何が増えるかを拾えるようにする */
const steps = t => esc(t).replace(/\+(?:5|10|15)(?=で)|at \+(?:5|10|15)/gi, '<b>$&</b>');
function heroSkills(h) {
  const list = SKILLS[h];
  if (!list) return `<p class="soon">${svg('clock', 20)}${L('準備中', 'Coming soon')}</p>`;
  return `<ol class="skills">${list.map(([ja, en, cd, tja, ten], i) => { const n = L(ja || en, en); return `<li data-k="${i}"><p><span class="slot">${SLOTS[i][0]}</span>${n ? `<b>${esc(n)}</b>` : ''}<small class="num">${cd ? `${svg('clock', 13)}${L(`${cd}秒`, `${cd}s`)} ` : ''}${SLOTS[i][1]}</small></p><p>${i === 4 ? steps(L(tja, ten)) : esc(L(tja, ten))}</p></li>`; }).join('')}</ol>
    <p class="muted small">${L(`数値は、いちばん上まで上げたとき。${SKILLS_ON.replace(/-/g, '/')}の`, `Numbers are at max level, from `)}<a href="https://github.com/arnecls/afjk-characters" target="_blank" rel="noopener noreferrer">afjk-characters</a>${L('を元に、短く書き直したもの', ` on ${SKILLS_ON}, reworded`)}</p>`;
}
const prydwen = `<a class="src" href="https://www.prydwen.gg/afk-journey/characters" target="_blank" rel="noopener noreferrer">${svg('globe', 22)}<span><b>Prydwen</b>${L('ティアとくわしい評価（英語）', 'Tiers and full reviews')}</span></a>`;
function heroMemo(h) {
  const m = notes.heroes[h]; if (!m) return prydwen;
  return `<div class="marks">${Object.entries(FIELDS_S).map(([k, t]) => `<div>${gmark(m.t[k])}<small>${t}</small></div>`).join('')}</div>
    ${m.n ? `<div class="memo">${m.n.split('\n').map(p => `<p>${esc(p)}</p>`).join('')}<small>${esc(notes.by)}<br>${L('この端末だけに出ています', 'Shown on this device only')}</small></div>` : `<p class="muted small">${esc(notes.by)}</p>`}${prydwen}`;
}
function heroVotes(h) {
  return `<div class="votes">${Object.entries(FIELDS).map(([k, t]) => { const c = HUB && crowdOf(h, k); return `<div><p><b>${t}</b>${c ? `<span class="from${c.few ? ' few' : ''}">${L('みんな', 'All')}${gmark(c.g)}<small class="num">${L(`${c.n}人`, `${c.n}`)}</small></span>` : ''}</p>
    <div class="grades" role="group" aria-label="${esc(`${t} ${L('に付けるティア', 'my rating')}`)}">${GRADES.map(g => `<button type="button" data-a="vote" data-v="${k}|${g}" data-g="${g}" aria-pressed="${db.votes[h]?.[k] === g}">${g}</button>`).join('')}</div></div>`; }).join('')}</div>`;
}
const heroSheet = h => open(heroName(h), v => {
  const [ja, en, tags] = INFO[v.h] || ['', '', ''], fa = heroFac(v.h), rec = recordOf(v.h), mine = db.roster[v.h];
  return `<div class="bio">${mine && usable(mine) ? card(v.h, mine) : medal(v.h, true)}<div><p class="kind"><span>${facMark(fa, 18)}${facName(fa)}</span><span>${svg(jobIcon(v.h), 18)}${heroJob(v.h)}</span></p><p>${L(ja, en)}</p></div></div>
    ${heroFacts(v.h)}
    ${tags ? `<div class="tags">${[...tags].map(k => `<span>${L(...INFO_TAGS[k])}</span>`).join('')}</div>` : ''}
    <h3 class="cap">${L('スキル', 'Skills')}${info('skills')}</h3>${heroSkills(v.h)}
    ${rec.length ? `<h3 class="cap">${L('頂上リーグの記録', 'Supreme League record')}${info('hrec')}</h3><div class="recs">${rec.slice(0, 3).map(g => `<div><span class="medals">${g.core.map(x => tagged(x)).join('')}</span>${wl(g.w, g.l, L('この組み合わせの記録', 'Record of this core'))}</div>`).join('')}</div>` : ''}
    <h3>${L('Prydwenのティア', 'Prydwen tiers')}</h3>${heroMemo(v.h)}
    <h3 class="cap">${HUB ? L('ティアを投票', 'Rate this hero') : L('自分のティアを付ける', 'My tiers')}${info('tier')}</h3>${heroVotes(v.h)}
    ${unsent() ? `<button type="button" class="btn main" data-a="sendvotes">${svg('share', 18)}${L('投票を送る', 'Send my ratings')}</button>` : ''}`;
}, { h }, 'full');
const heroAct = {
  hero: h => heroSheet(h),
  hshow: v => { hv.show = v; render(); },
  hfac: v => { hv.fac = v; redraw(); }, htag: v => { hv.tag = hv.tag === v ? '' : v; redraw(); }, hfield: v => { hv.field = v; redraw(); }, hsrc: v => { hv.src = v; redraw(); },
  vote: x => { const [k, g] = x.split('|'); setVote(view.h, k, g); drawKeep(); },
};
document.addEventListener('input', e => { if (e.target.id === 'hq') { hv.q = e.target.value; $('#hhits').innerHTML = heroHits(); } });
