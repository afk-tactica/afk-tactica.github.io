/* 用語集。状態やゲーム特有の言葉の意味。用語集の画面、絞り込みの i、英雄のタグ、スキルの説明が、どれもここの同じ文を出す。
   出どころ: AFK Stargazer の用語集（https://afkstargazer.com/guide/glossary）と、ゲームのスキルの説明（afjk-characters）。2026-12-31に見たもの。
   意味だけを、このアプリの言葉で短く書いた。確かめられないことは書かない。
   目印: [まとまり, 日本語, 英語, 日本語の説明, 英語の説明, できること, スキルの説明で探す言葉（日本語）, 同（英語）]
   できることは、移動、通常攻撃、スキルの順に x（できない）、o（できる）、-（確かめられていないか、文で書いた）。
   last が付くと、安定でも防げる。 */
'use strict';
const TERM_FROM = { url: 'https://afkstargazer.com/guide/glossary', seen: '2026-12-31' };
const TERMGROUPS = {
  hold: ['状態', 'Control', 'スーパーアーマーか無敵の間は受けない。沈黙は一部、例外もある。', 'Blocked while a unit is unaffected or invincible, apart from a few silences.'],
  safe: ['守り', 'Protection'], stat: ['能力値', 'Stats'], dmg: ['ダメージ', 'Damage'], aim: ['狙い', 'Targets'], grow: ['育成と編成', 'Growth and teams'],
};
const TERMS = {
  stun: ['hold', 'スタン', 'Stun', '動きも攻撃も止まる。', 'Cannot do anything.', 'xxx', 'スタン', 'stun\\w*'],
  silence: ['hold', '沈黙', 'Silence', '必殺もスキルも出せず、通常攻撃だけになる。', 'No ultimate and no skills. Only normal attacks.', '-ox', '沈黙', 'silenc\\w*'],
  freeze: ['hold', '氷結', 'Freeze', '凍って、動きも攻撃も止まる。', 'Frozen solid. Cannot do anything.', 'xxx', '氷結', 'freez(?:es?|ing(?! missile))|frozen'],
  bind: ['hold', '束縛', 'Entangle', 'つるなどに縛られて、動きも攻撃も止まる。', 'Tied up. Cannot do anything.', 'xxx', '束縛', 'entangl\\w*'],
  jail: ['hold', '監禁', 'Imprison', '閉じ込められて、動きも攻撃も止まる。', 'Locked up. Cannot do anything.', 'xxx', '監禁', 'imprison\\w*'],
  root: ['hold', '硬直', 'Immobilize', 'その場から動けず、移動する技も使えない。攻撃まで止める技もある。', 'Cannot move or use movement skills. Some heroes\' version stops attacks too.', 'x--', '硬直', 'immobiliz\\w*'],
  sleep: ['hold', '催眠', 'Sleep', '眠って、動きも攻撃も止まる。', 'Asleep. Cannot do anything.', 'xxx', '催眠', 'sleep|sleeping'],
  confuse: ['hold', '混乱', 'Confuse', '混乱して、動きも攻撃も止まる。', 'Confused. Cannot do anything.', 'xxx', '混乱', 'confus\\w*'],
  charm: ['hold', '魅了', 'Charm', '自分の味方を、通常攻撃で攻撃してしまう。', 'Turns on its own team with normal attacks.', '', '魅了', 'charm(?:s|ed)?'],
  fear: ['hold', '恐怖', 'Fear', 'かけた相手から逃げて走る。', 'Runs away from whoever caused it.', '', '恐怖', 'fear(?:s|ed)?'],
  lure: ['hold', '虜', 'Bewitch', '手を止めて、かけた相手のほうへ走る。', 'Drops everything and runs toward the source.', '', '虜', 'bewitch\\w*'],
  taunt: ['hold', '挑発', 'Taunt', 'かけた相手だけを、通常攻撃で狙う。', 'Can only use normal attacks on whoever taunted it.', '', '挑発', 'taunt\\w*'],
  disarm: ['hold', '武装解除', 'Disarm', '通常攻撃ができない。', 'Cannot use normal attacks.', '-x-', '武装解除', 'disarm\\w*'],
  blind: ['hold', '暗闇', 'Blind', '通常攻撃が敵に当たらない。', 'Normal attacks miss.', '', '暗闇', 'blind\\w*'],
  down: ['hold', 'ノックダウン', 'Knockdown', '倒れて、起き上がるまで何もできない。', 'Cannot do anything until back up.', 'xxx', 'ノックダウン', 'knock(?:ed|s|ing)?(?: \\w+){0,4} down|knockdowns?'],
  air: ['hold', '打ち上げ', 'Launch', '宙に浮いて、着地するまで何もできない。', 'Cannot do anything until landing.', 'xxx', '打ち上げ(?:られ|る)?', 'launch(?:es|ed|ing)?(?! them)', 1],
  push: ['hold', '後退', 'Knockback', '後ろへ押される。その間は何もできない。', 'Shoved back, unable to act on the way.', 'xxx', '後退', 'knockback|knock(?:s|ing|ed)?(?: \\w+){0,3} back|push(?:es|ing)?(?! them along| enemies along| the first)', 1],
  pull: ['hold', '引き寄せ', 'Pull', '相手の技のほうへ引っぱられる。', 'Dragged toward the source.', '', '引き寄せ(?:る)?', 'pull(?:s|ed)?', 1],
  gulp: ['hold', '呑み込む', 'Devour', '呑み込まれている間は、何もできない。', 'Cannot do anything while inside.', 'xxx', '呑み込(?:む|み)', 'swallow\\w*|(?<!spirit )devours?'],
  morph: ['hold', '強制変身', 'Transform', '別の姿に変えられて、動くことも攻撃もできない。', 'Turned into something else, unable to move or attack.', 'xx-', '強制変身', 'plushies'],
  cut: ['hold', '中断効果', 'Interrupt', '出しかけの攻撃やスキルを途切れさせる効果の総称。スタンや氷結も入る。', 'Anything that cuts off an attack or skill, stuns and freezes included.', '', '中断(?:効果|させ|され)', 'interrupt\\w*'],
  cc: ['hold', '足止め', 'Control effects', '動きや攻撃を止める状態のまとめ。ゲームでの呼び名は「行動阻害」。', 'Any state that stops a unit from moving or attacking freely.', '', '足止め(?!を受け[なず])', '(?<!loses |out of |wins )control(?:led)?'],
  armor: ['safe', 'スーパーアーマー', 'Unaffected', '足止めを全部受けない。動かされず、速度やSPも減らされない。攻撃力を下げるなど、ほかの弱体化は受ける。必殺を封じる効果の一部も防げない。', 'Ignores every control effect, cannot be moved, slowed or drained of Energy. Other debuffs still land, and so do some effects that block ultimates.', '', 'スーパーアーマー|足止めを受け(?:ない|ず)', 'unaffected|(?:ignores|immune to) control'],
  firm: ['safe', '安定', 'Steadfast', '後退、打ち上げ、引き寄せで動かされない。スタンや沈黙は受ける。', 'Cannot be knocked back, launched or pulled. Stuns and silences still work.', '', '安定(?=」|し)', 'steadfast|(?<!Those who )cannot be moved'],
  god: ['safe', '無敵', 'Invincible', 'ダメージも足止めも受けず、狙われもしない。', 'Takes no damage or control, and cannot be targeted.', '', '無敵', 'invincib\\w*'],
  exec: ['stat', '処断', 'Execution', 'HPが半分より少ない敵に与えるダメージが増える。1につき1%。', 'More damage to enemies below half HP. 1% per point.', '', '処断', 'execution'],
  haste: ['stat', '速度', 'Haste', 'スキルと通常攻撃の間隔と動きが速くなる。1につき1%。歩く速さは移動速度で、別のもの。', 'Skills and normal attacks come faster, 1% per point. Movement speed is separate.', '', '速度', 'haste'],
  aspd: ['stat', '攻撃速度', 'ATK SPD', '通常攻撃だけが速くなる。1につき1%。', 'Only normal attacks come faster. 1% per point.', '', '攻撃速度', 'ATK SPD'],
  vit: ['stat', '治癒', 'Vitality', '受ける回復とシールドが増える。1につき1%。下げられると回復しにくい。', 'More healing and shielding received, 1% per point. When cut, healing does less.', '', '治癒', 'vitality'],
  heal: ['stat', '治療', 'Healing', '与える回復とシールドが増える。1につき1%。', 'More healing and shielding given. 1% per point.', '', '治療量?', 'healing(?= \\+| by)'],
  drain: ['stat', 'ライフスティール', 'Life Drain', '与えたダメージの一部だけ回復する。1につき1%。', 'Heals for part of the damage dealt. 1% per point.', '', 'ライフスティール', 'life drain'],
  crit: ['stat', 'クリティカル', 'Crit', 'クリティカルの起きやすさ。相手のクリティカル抵抗を引いた分が確率になる。', 'The chance to crit, after the target\'s Crit Resist is taken off.', '', 'クリティカル', 'crits?'],
  cdmg: ['stat', 'クリティカル増幅', 'Crit DMG', 'クリティカルのときのダメージ。もとは150%で、相手のクリティカル耐性の分だけ下がる。120〜300%に収まる。', 'Damage on a crit. Starts at 150%, lowered by the target\'s Crit DMG resistance, and stays within 120 to 300%.', '', 'クリティカル増幅|クリティカルの(?:ダメージ|威力)', 'crit dmg|crit damage'],
  cres: ['stat', 'クリティカル抵抗', 'Crit Resist', 'クリティカルを起こされにくくなる。', 'Makes crits against you less likely.', '', 'クリティカル抵抗', 'crit resist\\w*'],
  pen: ['stat', '防御貫通', 'Penetration', '相手の防御を無視して攻撃する。1につき1%。', 'Ignores part of the target\'s DEF. 1% per point.', '', '防御貫通', 'penetration'],
  rdef: ['stat', '遠距離防御', 'Ranged DEF', '2マス以上離れた敵から受けるダメージが減る。1につき1%。', 'Less damage from enemies more than 1 tile away. 1% per point.', '', '遠距離防御', 'ranged DEF'],
  basic: ['stat', '基本の能力値', 'Basic stats', 'HP、攻撃力、物理防御、魔法防御の4つ。ゲームでは「基本ステータス」。', 'HP, ATK, Phys DEF and Magic DEF.', '', '基本の能力値', 'basic stats'],
  sup: ['stat', '支援', 'Support', '味方に付ける強化が長く続く。1につき1%。', 'Buffs you give last longer. 1% per point.', '', '', ''],
  grit: ['stat', '根性', 'Tenacity', '受けたほとんどの弱体化が短くなる。1につき1%。', 'Most debuffs on you end sooner. 1% per point.', '', '', ''],
  craft: ['stat', '熟知', 'Mastery', '付けたほとんどの弱体化が長くなる。1につき1%。', 'Most debuffs you cause last longer. 1% per point.', '', '', ''],
  ehit: ['stat', '被ダメSP回復力', 'Energy on hit', 'ダメージを受けたときにたまるSPが増える。', 'More Energy gained when taking damage.', '', '', ''],
  sp: ['stat', 'SP', 'Energy', '必殺を出すためにためる力。', 'Fills up to cast the ultimate.', '', '', ''],
  true: ['dmg', '確定ダメージ', 'True damage', '防御とシールドを無視する。ダメージを受けない相手には効かない。', 'Ignores DEF and shields. Does nothing to those immune to damage.', '', '確定ダメージ', 'true damage'],
  lose: ['dmg', 'HPを失う', 'HP loss', 'ダメージとは別にHPが減る。防御とシールドを無視し、クリティカルは出ない。ゲームでは「HP流失」。', 'HP goes down without counting as damage. Ignores DEF and shields, and cannot crit.', '', 'HPを(?:毎秒)?失[うわい]|HP減少', '(?<!(?:below|with|both|for) \\d+% )ATK of HP|(?<!enemy )HP loss|los(?:es?|ing) HP(?! or| faster)'],
  dot: ['dmg', '持続ダメージ', 'Damage over time', '毒、炎上、出血のように、少しずつ続くダメージ。', 'Damage that keeps coming, such as poison, burning or bleeding.', '', '持続ダメージ', 'damage over time'],
  maxhp: ['dmg', '最大HPを減らす', 'Max HP loss', 'HPの上限が下がり、回復しても戻りきらない。もとの25%より下にはならない。', 'Lowers the HP cap, so healing cannot bring it all back. It never drops below 25% of the original.', '', '最大HPも?(?:同じだけ)?削|最大HPの減少', 'cut(?:s|ting)? max HP|max HP loss'],
  near: ['dmg', '近距離', 'Melee', '隣のマスまでの攻撃。', 'Attacks on adjacent tiles.', '', '近距離', 'melee'],
  far: ['dmg', '遠距離', 'Ranged', '隣より離れた相手への攻撃。', 'Attacks on anyone farther than that.', '', '遠距離', 'ranged'],
  weak: ['aim', '弱った', 'Weakest', '残りHPの割合がいちばん低い相手。', 'The lowest share of HP left.', '', '弱った', 'weakest|weak(?= (?:all|en))'],
  fit: ['aim', '元気な', 'Healthiest', '残りHPの割合がいちばん高い相手。', 'The highest share of HP left.', '', '元気な', 'healthiest'],
  alone: ['aim', '孤立', 'Isolated', '隣のマスに味方がいない状態。', 'No ally on any adjacent tile.', '', '孤立', 'isolated'],
  para: ['grow', 'グランド', 'Paragon', 'S+の先の段階。P1からP4まで。', 'The steps after S+, from P1 to P4.', '', '', ''],
  ex: ['grow', '専用装備', 'EX weapon', '英雄ごとの武器。M+から使えて、+5、+10、+15で効果が増える。', 'Each hero\'s own weapon. Unlocks at M+ and gains effects at +5, +10 and +15.', '', '', ''],
  refine: ['grow', '精錬', 'Refine', '専用装備を+25にした後の段階。4まで。', 'The steps after +25 on the EX weapon, up to 4.', '', '', ''],
  focus: ['grow', '天賦の才', 'Hero Focus', 'L+で開く、いつも働く効果。このアプリの「天賦」。', 'An always-on effect unlocked at L+. Shown here as Focus.', '', '', ''],
  wake: ['grow', '覚醒の力', 'Enhance Force', 'S+で開く、技を強くする効果。このアプリの「覚醒」。', 'Strengthens skills from S+. Shown here as Enhance.', '', '', ''],
  charms: ['grow', '魔法アクセ', 'Magic charms', '英雄に3つ付けるシーズンの装備。同じ種類のミシックが3つそろうと、特別な効果が付く。', 'Season gear, three per hero. Three Mythic ones of a kind give a special effect.', '', '', ''],
  art: ['grow', '残響', 'Artifact', '編成に1つ選んで付ける。戦いの間、味方を助ける。', 'Pick one per team. It helps throughout the battle.', '', '', ''],
  ghost: ['grow', '幻霊', 'Phantimal', '同じ勢力の英雄が3人いると、マスに置ける味方。人数には数えない。', 'An extra unit you can place with three heroes of its faction. It takes no hero slot.', '', '', ''],
  wedge: ['grow', '楔', 'Wedge', '幻霊の仲間。セレスチアルとカタストロフが合わせて3人いると置ける。物質の楔と権能の楔がある。', 'A kind of phantimal. Needs three heroes from Celestial and Hypogean combined. There is one of Matter and one of Power.', '', '', ''],
  chosen: ['grow', '霊能力者', 'Soul Pact hero', '幻霊や楔に選ばれて、力をもらう隣の英雄1体。前か後ろのどちらを選ぶかは、幻霊ごとに決まっている。このアプリの「印」。', 'The one adjacent hero a phantimal empowers. Each looks either in front or behind. Shown here as the mark.', '', '', ''],
  kin: ['grow', '眷属', 'Thrall', 'テペシュが1マス前の味方を変える、特別な姿。', 'What Tephesia turns the ally in front of her into.', '', '眷属', 'thrall'],
  same: ['grow', '同勢力バフ', 'Faction bonus', '同じ勢力をそろえると、全員の攻撃力とHPが上がる。3人で10%、3人と2人で14%、4人で18%、5人で22%。', 'More ATK and HP for matching factions: 10% for three, 14% for three plus two, 18% for four, 22% for five.', '', '', ''],
  edge: ['grow', '勢力相性', 'Faction advantage', 'ブライト、ババリア、ヴェルディア、グレイブボーン、ブライトの順に、次の勢力へ与えるダメージが15%増え、逆は15%減る。', 'Lightbearer beats Mauler, Mauler beats Wilder, Wilder beats Graveborn, Graveborn beats Lightbearer: 15% more damage, and 15% less the other way.', '', '', ''],
  tile: ['grow', '強化マス', 'Buff tile', '置いた英雄が強くなるマス。このアプリの★。', 'A tile that boosts the hero on it. Shown here as ★.', '', '', ''],
};
const termName = k => L(TERMS[k][1], TERMS[k][2]);
/* 1つの説明。alone のときは、まとまりの見出しがないので、防ぎ方もここに出す */
function termRow(k, alone) {
  const [g, , , ja, en, can, , , held] = TERMS[k], by = [...(alone && g === 'hold' && k !== 'cc' ? ['armor'] : []), ...(held ? ['firm'] : [])];
  const cans = [...can].map((c, i) => c === '-' ? '' : `<span class="${c === 'x' ? 'cannot' : 'can'}">${svg(c === 'x' ? 'close' : 'check', 13)}${[L('移動', 'Move'), L('通常攻撃', 'Attack'), L('スキル', 'Skills')][i]}</span>`).join('');
  return `<div class="def"><h4>${termName(k)}</h4>${cans ? `<div class="cans">${cans}</div>` : ''}<p>${L(ja, en)}</p>${by.length ? `<p class="by">${svg('jshield', 15)}<span>${L(`${by.map(termName).join('、')}で防げる`, `Blocked by ${by.map(termName).join(', ')}`)}</span></p>` : ''}</div>`;
}
/* 説明の文の中の言葉を、押すと意味が出るボタンにする。同じ言葉は、1つの文で最初の1回だけ。
   長い言葉から先に探すので、攻撃速度の中の「速度」は拾わない。移動速度は用語にない言葉なので飛ばす */
const TERMRE = (() => {
  const list = Object.entries(TERMS).map(([k, t]) => [k, L(t[6], t[7])]).filter(x => x[1]);
  const first = ['cdmg', 'cres', 'aspd', 'rdef', 'maxhp', 'down', 'push'], at = k => (first.indexOf(k) + 1 || 99);
  list.sort((a, b) => at(a[0]) - at(b[0]));
  return { keys: list.map(x => x[0]), re: new RegExp(`(?:移動速度|movement speed)|${list.map(x => L(`(${x[1]})`, `\\b(${x[1]})(?!\\w)`)).join('|')}`, 'gi') };
})();
function termScan(text, put) {
  const seen = new Set();
  return text.replace(TERMRE.re, (all, ...m) => { const i = m.slice(0, TERMRE.keys.length).findIndex(x => x !== undefined); if (i < 0) return all; const k = TERMRE.keys[i]; if (seen.has(k)) return all; seen.add(k); return put(all, k); });
}
const termsIn = text => { const s = []; termScan(text, (x, k) => { s.push(k); return x; }); return s; };
const termed = html => termScan(html, (x, k) => `<button type="button" class="term" data-a="term" data-v="${k}">${x}</button>`);
/* できることの印と用語。h があるときは、その英雄のスキルに出てくるものだけにする */
const TAGTERMS = {
  t: ['stun'], q: ['silence'], k: ['push', 'air', 'pull'], p: ['taunt'], c: ['freeze', 'bind', 'jail', 'root', 'sleep', 'confuse', 'charm', 'fear', 'lure', 'disarm', 'blind', 'down', 'gulp', 'morph', 'cut'],
  h: ['heal', 'vit'], H: ['drain', 'vit'], i: ['god'], u: ['armor', 'firm'], l: ['haste', 'aspd'], w: ['vit'], y: ['haste', 'aspd'], e: ['sp'],
};
function tagTerms(t, h) {
  const all = TAGTERMS[t] || [];
  if (!h || !'kcu'.includes(t)) return all;
  const has = new Set((SKILLS[h] || []).flatMap(x => termsIn(L(x[3], x[4])))), mine = all.filter(k => has.has(k));
  return mine.length ? mine : t === 'c' ? ['cc'] : all;
}
const tipOpen = (title, body) => {
  const el = $('#tip');
  el.innerHTML = `<div class="sheethead"><button type="button" class="btn ghost icon" data-a="tipclose" aria-label="${L('閉じる', 'Close')}">${svg('close')}</button><h2 id="tip-title">${title}</h2></div>${body}`;
  if (!el.open) el.showModal();
  el.scrollTop = 0;
};
const termMore = () => `<button type="button" class="btn text" data-a="termall">${svg('text', 18)}${L('用語集を開く', 'Open the glossary')}</button>`;
/* 1つの言葉（目印）か、できることの印（t: の後ろに文字と英雄）、まとまり（s:）の説明 */
function showTerm(v) {
  if (TERMS[v]) return tipOpen(L('用語', 'Term'), `<div class="defs">${termRow(v, true)}${termMore()}</div>`);
  const [, kind, x, h] = v.match(/^([ts]):([^:]+):?(.*)$/);
  if (kind === 't') { const ks = tagTerms(x, h); return tipOpen(L(...INFO_TAGS[x]), `<div class="defs">${ks.map(k => termRow(k, true)).join('')}${termMore()}</div>`); }
  const [ja, en, set] = TAGSETS.find(s => s[0] === x), seen = new Set(), hold = x === '足止め';
  tipOpen(L(ja, en), `<div class="defs">${hold ? `<p class="lead">${svg('jshield', 18)}<span>${L(...TERMGROUPS.hold.slice(2))}</span></p>` : ''}${Object.keys(set).map(t => {
    const ks = tagTerms(t).filter(k => !seen.has(k) && seen.add(k)); if (!ks.length) return '';
    return `${ks.length > 1 ? `<h3>${L(...set[t])}</h3>` : ''}${ks.map(k => termRow(k, !hold)).join('')}`;
  }).join('')}${termMore()}</div>`);
}
const setHasTerms = set => Object.keys(set).some(t => TAGTERMS[t]);
function termHits(v) {
  const q = kana(v.q), fit = k => (!v.g || TERMS[k][0] === v.g) && (!q || TERMS[k].slice(1, 5).some(t => kana(t).includes(q))), ks = Object.keys(TERMS).filter(fit);
  if (!ks.length) return `<p class="muted mid">${L('当てはまる言葉がありません', 'Nothing matches')}</p>`;
  return Object.entries(TERMGROUPS).map(([g, [ja, en, nja, nen]]) => {
    const mine = ks.filter(k => TERMS[k][0] === g);
    return mine.length ? `<h3>${L(ja, en)}</h3>${nja ? `<p class="lead">${svg('jshield', 18)}<span>${L(nja, nen)}</span></p>` : ''}${mine.map(k => termRow(k)).join('')}` : '';
  }).join('');
}
/* メニューからは下から出る画面に、ほかの説明からは説明の画面に出す。説明の画面なら、閉じると見ていた英雄に戻る */
let gloss = { q: '', g: '' };
const glossBox = () => $('#tip').open ? $('#tip') : sheet;
const glossBody = v => `<input type="search" id="tq" placeholder="${L('言葉を検索', 'Search')}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="${L('言葉を検索', 'Search terms')}" value="${esc(v.q)}">
  <div class="chips" role="group" aria-label="${L('種類', 'Kind')}">${Object.entries(TERMGROUPS).map(([g, [ja, en]]) => `<button type="button" data-a="termset" data-v="${g}" aria-pressed="${v.g === g}">${L(ja, en)}</button>`).join('')}</div>
  <div class="defs" id="thits">${termHits(v)}</div>
  <p class="muted small">${L('どの状態を、解除の技で消せるかは確かめられていないので、書いていません。意味は、', 'We could not confirm which states can be removed by cleansing, so that is left out. Meanings come from the ')}<a href="${TERM_FROM.url}" target="_blank" rel="noopener noreferrer">AFK Stargazer</a>${L(`の用語集（${TERM_FROM.seen.replace(/-/g, '/')}）とゲームのスキルの説明を元に、短く書いたものです。`, ` glossary (${TERM_FROM.seen}) and the game's skill text, reworded.`)}</p>`;
const termAct = {
  term: showTerm,
  terms: () => { gloss = { q: '', g: '' }; open(L('用語集', 'Glossary'), () => glossBody(gloss), {}, 'full'); },
  termall: () => { gloss = { q: '', g: '' }; tipOpen(L('用語集', 'Glossary'), `<div class="gloss">${glossBody(gloss)}</div>`); },
  termset: g => { gloss.g = gloss.g === g ? '' : g; const box = glossBox(); box.querySelector('#thits').innerHTML = termHits(gloss); box.querySelectorAll('[data-a=termset]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === gloss.g)); },
};
document.addEventListener('input', e => { if (e.target.id === 'tq') { gloss.q = e.target.value; glossBox().querySelector('#thits').innerHTML = termHits(gloss); } });
