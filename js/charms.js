/* アクセサリ（シーズン8）。英雄ごとに、3つそろえると付く「セット効果」と、ゲームがすすめる種類が決まっている。
   出どころ: AFK Global の Magic Charms（https://www.afk.global/afk-journey/charms）、数値は Prydwen でも確認。2026-12-30に見たもの。
   名前と数字だけを短く書き直した。勝敗の記録にはアクセサリがないので、勝率の計算には使わない。 */
'use strict';
const CHARM_INFO = { url: 'https://www.afk.global/afk-journey/charms', seen: '2026-12-30' };
/* 種類ごとに上がるもの */
const STAT = {
  atk: ['攻撃力', 'ATK'], hp: ['HP', 'HP'], def: ['防御力', 'DEF'], haste: ['ヘイスト', 'Haste'], aspd: ['攻撃速度', 'ATK SPD'], crit: ['クリティカル率', 'Crit'], cdmg: ['クリティカルダメージ', 'Crit DMG'],
  exec: ['とどめの威力', 'Execution'], ult: ['必殺技の威力', 'Ultimate power'], skill: ['スキルの威力', 'Skill power'], heal: ['回復量', 'Healing'], vit: ['受ける回復', 'Vitality'], energy: ['被弾時のエネルギー', 'Energy on hit'], drain: ['ライフ吸収', 'Life drain'], cres: ['クリティカル耐性', 'Crit resist'],
};
/* 日本語名は Stargazer の日本語と英語の一覧を照らし合わせたもの（2026-12-31） */
const CHARMJA = { Balanced: '均衡', Acute: '鋭敏', Bloodlust: '嗜血', Butcher: 'ブッチャー', Reaper: '死神', Titanic: '巨人', Blast: '破裂', Arcane: '魔力', Vigorous: '強健', Glory: '栄光', Ironwall: '鉄壁', Focus: '凝集力', Bear: 'ビッグベアー', Cheetah: 'チーター', Sturdy: '堅固', Eagle: 'ファルコン', Insight: '予知', Healer: '医者', Wizard: 'ウィザード', Recovering: '蘇生', Swift: '俊敏', Mystic: '秘術', Combative: '格闘', Energy: 'SP', Gale: '疾風', Ruthless: '冷血', Overloaded: '過負荷', Destructive: '壊滅', Resolute: '意志', Sorcery: '妖術' };
const charmName = t => L(CHARMJA[t] || t, t);
const TYPES = {
  Balanced: 'hp atk', Acute: 'atk haste', Butcher: 'crit cdmg', Reaper: 'atk exec', Titanic: 'atk crit', Blast: 'atk ult', Arcane: 'atk skill', Vigorous: 'hp def', Glory: 'hp aspd', Focus: 'def energy', Bear: 'hp vit', Cheetah: 'hp haste',
  Sturdy: 'hp energy', Eagle: 'hp ult', Insight: 'hp skill', Healer: 'heal haste', Wizard: 'heal ult', Recovering: 'heal skill', Swift: 'haste aspd', Mystic: 'haste skill', Gale: 'atk aspd', Ruthless: 'crit aspd', Destructive: 'exec ult', Resolute: 'energy ult', Sorcery: 'ult skill',
  Bloodlust: 'atk drain', Ironwall: 'def cres', Combative: 'haste crit', Energy: 'haste energy', Overloaded: 'haste cdmg',
};
/* 英雄ごとに付けられる5種類。2文字の略号で書く */
const CODE = { Ba: 'Balanced', Ac: 'Acute', Bl: 'Bloodlust', Bu: 'Butcher', Re: 'Reaper', Ti: 'Titanic', Bt: 'Blast', Ar: 'Arcane', Vi: 'Vigorous', Gl: 'Glory', Ir: 'Ironwall', Fo: 'Focus', Be: 'Bear', Ch: 'Cheetah', St: 'Sturdy', Ea: 'Eagle', In: 'Insight', He: 'Healer', Wi: 'Wizard', Rc: 'Recovering', Sw: 'Swift', My: 'Mystic', Co: 'Combative', En: 'Energy', Ga: 'Gale', Ru: 'Ruthless', Ov: 'Overloaded', De: 'Destructive', Rs: 'Resolute', So: 'Sorcery' };
const CANWEAR = Object.fromEntries('Aliceth:BaBtArViRc|Alna:AcViChEaIn|Alsa:BlViMyOvDe|Aneva:AcBtArViRc|Antandra:BaViEaInSo|Arden:BtViEaInMy|Aster:AcReBtChSo|Atalanta:AcBuStOvSo|Athalia:BaIrInOvSo|Aurora:ViGlIrInSo|Baden:BtGlIrMySo|Baelran:BaViIrInSo|Berial:BaReArStRs|Bonnie:BaViGlInSo|Brutus:IrFoChInRs|Bryon:TiArStEaRu|Callan:BaBtArChIn|Carolina:BtArChMyRs|Cassadee:AcChMyRuSo|Cecia:BlGlInGaRs|Contess:BlBtArChRu|Cryonaia:BaBuIrFoSo|Cyran:AcIrMyGaDe|Daimon:BtIrMyRuSo|Damian:TiEaWiGaSo|Dionel:TiViGlGaSo|Dunlingr:BaTiArGlRs|Eironn:TiChMyEnRs|Twins:ViEaMyGaSo|Eryndor:TiArViBeSo|Estrilda:ReBtArIrSo|Evie:ArViChWiRc|Faramor:BtArIrMyRu|Fay:ArStWiRcCo|Florabelle:ChStEaGaSo|Frieren:AcViEaSwSo|Galahad:AcBtViRcSo|Gerda:TiGlChMyRs|Granny Dahnie:BtStEaRsSo|Grizzle:BaArIrBeEa|Gunnar:BtFoWiSwSo|Gwyneth:BaArViGaSo|Harak:BaBuIrFoSo|Hepler:BlEaInRcMy|Hewynn:BaIrInRcSo|Himmel:BaAcArCoSo|Hodgkin:BtArGlBeRu|Hugin:BaBtViSwMy|Igor:BaReTiIrSo|Indris:BtArViChRu|Isabella:AcChHeWiMy|Kafra:BaBlIrInRs|Karma:BtBeStRcOv|Kazim:ViGlSwGaSo|Koko:ArIrStEaSo|Kordan:ReBtIrEaMy|Korin:BlGlInHeRs|Kruger:ReFoChMySo|Kulu:AcArViChSo|Laios:BaViIrGaSo|Lamentis:BaArGlIrSo|Lenya:BaBuFoCoSo|Lily May:TiEaCoGaSo|Lorsan:BtArViHeEn|Lucca:BtIrFoInRu|Lucius:ArIrWiRcMy|Lucy:ViEaSwMySo|Ludovic:ViGlInHeWi|Lumont:BtIrChStIn|Lyca:BtViInMyRu|Marcille:BaAcViSwSo|Marene:ViGlGaDeSo|Marilee:AcGlMyOvSo|Mehira:ArViWiMyRu|Mikola:BaArViIrSo|Mirael:AcGlChCoSo|Nara:BaInSwEnDe|Natsu:BaViSwMySo|Nazrik:BaBuArRuSo|Nerion:BtArIrSwSo|Niru:ReFoStEaRc|Odie:BaBlBtInGa|Orion:BaBtMyCoSo|Pandora:BaBtViRcSo|Pang:BlBuArViRs|Parisa:ViGlChSwSo|Peggy:BaBtHeMySo|Perseus:BtArGlGaSo|Phraesto:ViIrBeStSo|Pippa:AcBtIrSwSo|Ravion:BtArViGaDe|Reinier:BaViStMySo|Rhys:BuArViGlSo|Rolan:BaArViEaSo|Rowan:BaIrChWiSo|Saida:BaBtViIrSo|Salazer:TiFoBeMyRs|Satrana:BaBuChStSo|Scarlita:BlStHeDeSo|Senea:ArGlBeGaSo|Seth:AcArMyRuRs|Shadewing:BlArGlDeSo|Shakir:BlBtEaMyOv|Shemira:BuBtIrChSo|Sherlock Holmes:ViEaInMySo|Silven:BaAcBtGaSo|Silvina:BaReFoGaSo|Sinbad:BaChInGaSo|Smokey & Meerky:IrEaHeRcSo|Solise:BtArIrCoSo|Sonja:AcArViInWi|Soren:ArIrStEaMy|Sylphira:BaBlBuMySo|Taichi & Agumon:BaAcIrMySo|Talene:BtIrInHeDe|Tasi:BaAcBtIrSo|Temesia:BtViEaInRu|Tephesia:ReBtArIrSo|Thador:BaViFoEaIn|Thane:ArIrChGaSo|Thoran:BaBtGlBeSo|Tilaya:BaAcViIrSo|Ulmus:BtArGlBeHe|Vala:BlReInCoDe|Valen:BtViEaInCo|Valka:BaArViGaSo|Velara:BtStWiMySo|Viperian:BaViBeInSo|Voracia:AcBtStEaSo|Walker:BlBuViInRs|Yamato & Gabumon:BtArViMySo|Zandrok:BlBtViChIn|Zanie:BaTiViGaSo|Zorya:BaBtIrRuSo'.split('|').map(x => { const [h, s] = x.split(':'); return [h, s.match(/../g).map(k => CODE[k])]; }));
const PICKS_BY_TYPE = {
  Arcane: 'Aliceth, Carolina, Contess, Estrilda, Hodgkin, Himmel, Indris, Lamentis, Lorsan, Mikola, Pang, Rolan, Shadewing, Soren, Sonja, Thane',
  Blast: 'Aneva, Galahad, Gunnar, Hugin, Kordan, Karma, Nerion, Ravion, Saida, Shemira, Talene, Tasi, Valen',
  Mystic: 'Alsa, Arden, Cassadee, Faramor, Hepler, Lyca, Mehira, Orion, Peggy, Reinier, Seth, Velara',
  Sorcery: 'Athalia, Aurora, Baden, Bonnie, Cryonaia, Daimon, Eryndor, Twins, Kulu, Laios, Lucy, Marene, Natsu, Pandora, Perseus, Sherlock Holmes, Solise, Tephesia, Yamato & Gabumon',
  Gale: 'Cecia, Dionel, Gwyneth, Kazim, Odie, Senea, Silven, Silvina, Sinbad, Valka, Zanie',
  Acute: 'Aster, Frieren, Mirael, Pippa, Taichi & Agumon, Voracia', Butcher: 'Atalanta, Lenya, Rhys, Sylphira, Walker', Cheetah: 'Callan, Eironn, Gerda, Kruger, Lumont, Zandrok',
  Sturdy: 'Granny Dahnie, Koko, Niru, Phraesto, Satrana', Eagle: 'Antandra, Florabelle, Shakir, Temesia', Insight: 'Alna, Baelran, Brutus, Kafra, Viperian', Healer: 'Ludovic, Scarlita', Wizard: 'Damian, Isabella, Lucius, Rowan',
  Recovering: 'Evie, Fay, Hewynn, Smokey & Meerky', Swift: 'Marcille, Parisa', Resolute: 'Berial, Dunlingr', Ruthless: 'Bryon, Nazrik', Destructive: 'Cyran, Nara', Titanic: 'Lily May', Balanced: 'Grizzle, Harak, Zorya', Vigorous: 'Tilaya',
  Focus: 'Lucca, Thador', Bear: 'Salazer, Thoran, Ulmus', Reaper: 'Igor, Vala', Glory: 'Korin, Marilee',
};
/* [記号, 日本語, 英語, 英雄] 3つそろえたときの効果 */
const SETS = [
  ['jbow', '攻撃速度+50。通常攻撃で回復する', '+50 ATK SPD, and normal attacks heal', 'Marilee, Odie, Cecia, Bryon, Dionel, Sinbad, Silven, Gwyneth, Kazim, Senea'],
  ['jstar', 'クリティカル+40。周りの敵にも当たる', '+40 Crit, and crits splash nearby', 'Valen, Eironn, Korin, Rhys, Atalanta, Walker, Lenya, Talene, Lily May, Kulu'],
  ['mark', '3秒動かないと、ダメージ+24%とヘイスト+20', 'After 3s on one tile, +24% damage and +20 Haste', 'Carolina, Cyran, Indris, Nazrik, Aliceth, Nerion, Galahad, Eryndor'],
  ['chart', '継続ダメージを与えた敵の数だけ攻撃力が上がり、敵の防御力-26%', 'More ATK per enemy with your damage over time, and their DEF -26%', 'Satrana, Bonnie, Shadewing'],
  ['jshield', '近くの敵1体ごとに被ダメージ-10%（最大30%）', '10% less damage per adjacent enemy, up to 30%', 'Brutus, Seth, Soren, Lucca, Hodgkin, Thador, Kordan, Hepler, Alna, Karma, Grizzle'],
  ['jshield', '8秒ごとに、近くの味方へシールド', 'Shields nearby allies every 8s', 'Lumont, Antandra, Ulmus, Callan, Dunlingr'],
  ['jshield', '自分が付けるシールド+26%。付いた味方の防御力も上がる', '+26% shields you give, and more DEF for those allies', 'Lucius, Scarlita, Pang, Daimon, Baelran, Tilaya'],
  ['jheart', '隣の敵に毎秒ダメージを与えて回復する', 'Damages adjacent enemies each second and heals from it', 'Igor, Kruger, Granny Dahnie, Kafra, Salazer, Gerda, Zorya'],
  ['share', '味方を強化すると、ヘイスト+12と被ダメージ-18%も付く', 'Your buffs also give +12 Haste and 18% less damage taken', 'Smokey & Meerky, Lyca'],
  ['jheart', '回復した味方の攻撃力+10%', 'Allies you heal gain +10% ATK', 'Hewynn, Damian, Ludovic, Mikola, Velara, Evie, Solise, Contess, Rolan'],
  ['jbow', '真後ろの味方の遠距離ダメージ+12%', '+12% ranged damage for the ally right behind', 'Niru, Reinier, Hugin, Pandora, Gunnar'],
  ['sword', '真前の味方の近接ダメージ+14%', '+14% melee damage for the ally right in front', 'Rowan, Fay, Koko, Lorsan, Isabella'],
  ['share', '8秒ごとに、近くの味方の攻撃力+10%', '+10% ATK for nearby allies every 8s', 'Thoran, Shakir, Sonja, Phraesto, Twins, Sherlock Holmes'],
  ['jstar', '毎秒エネルギー+40。必殺技のたびに敵全体へダメージ', '+40 Energy per second, and ultimates hit every enemy', 'Cassadee, Mirael, Arden, Parisa, Tasi, Natsu, Lucy, Cryonaia, Shemira, Saida, Mehira, Frieren, Tephesia, Aster, Taichi & Agumon'],
  ['person', '自分と呼び出した味方の攻撃力+24%、防御力+40%', '+24% ATK and +40% DEF for you and your summons', 'Florabelle, Zanie, Aurora, Laios, Peggy, Lamentis'],
  ['swap', '自分のスキルで動くと、攻撃力+36%', '+36% ATK after moving with your own skill', 'Berial, Temesia, Alsa, Harak, Athalia, Ravion, Himmel, Estrilda'],
  ['jdagger', '開始から12秒、ダメージ+24%とヘイスト+30', '+24% damage and +30 Haste for the first 12s', 'Vala, Viperian, Nara, Faramor, Pippa, Marcille, Voracia, Marene'],
  ['sword', '与ダメージ+16%、被ダメージ-16%。敵側にいる間はさらに強い', '+16% damage and 16% less taken, stronger on the enemy side', 'Silvina, Valka, Zandrok, Perseus, Orion, Sylphira, Baden, Thane, Aneva'],
  ['chart', '5秒ごとに攻撃力+6%、防御力+8%（4回まで）', '+6% ATK and +8% DEF every 5s, up to 4 times', 'Yamato & Gabumon'],
];
const CHARM = {};
for (const [t, s] of Object.entries(PICKS_BY_TYPE)) for (const h of s.split(', ')) CHARM[h] = { t };
SETS.forEach((x, i) => { for (const h of x[3].split(', ')) (CHARM[h] ||= {}).s = i; });
const statText = t => TYPES[t].split(' ').map(k => L(...STAT[k])).join(L('・', ', '));
/* 編成の5人に合うアクセサリ */
function charmRow(h) {
  const own = db.roster[h] || db.roster[PAIRS[h]], c = CHARM[h] || CHARM[PAIRS[h]]; if (!c) return '';
  return `<div class="cr"><div class="who">${card(h, own)}<b>${esc(heroName(h))}</b></div><div><p class="ct">${charmIcon(c.t, 30)}<b>${charmName(c.t)}</b><span>${statText(c.t)}</span></p>${own?.c ? `<p class="cn">${own.c === c.t ? `${svg('check', 16)}${L('装着中', 'Equipped')}` : `${L('今は', 'Now')} ${charmIcon(own.c, 20)} ${charmName(own.c)}`}</p>` : ''}<p class="cs">${svg(SETS[c.s][0], 18)}<span>${L(SETS[c.s][1], SETS[c.s][2])}</span></p></div></div>`;
}
const charmSheet = team => open(L('アクセサリ', 'Accessories'), () => `<p class="flag">${svg('info', 20)}<span>${L('勝率には入っていません', 'Not counted in the win rate')}</span></p>
  <div class="crs">${team.map(charmRow).join('')}</div>
  <p class="muted small">${L('シーズン8のもの。出どころは', 'For season 8. Source:')} <a href="${CHARM_INFO.url}" target="_blank" rel="noopener">AFK Global</a></p>`, { help: 'charm' }, 'full');
