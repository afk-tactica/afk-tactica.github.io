/* 編成の型ごとの勝敗。シーズン8の頂上リーグ 7,342戦の集計値。
   出どころ: AFK Stargazer「Season 8 Supreme League report」2026-12-28更新
   https://afkstargazer.com/guide/pvp/s8/
   勝敗の数と使用率だけを、このアプリの形式で書き直したもの。文章、画像、プログラムは含まない。
   pct = 育成が同じときに、平均的な相手に勝つ見込み（%）。空のときは勝敗の数から出す。
   flex = 一緒に使われた英雄と使用率（%）。art = アーティファクトの勝敗（勝敗のないものは使用率だけ）。
   lines = [共通の英雄, 'ほかの英雄 勝-敗, ...'] 5人そろった編成の勝敗。 */
'use strict';
const META_INFO = { games: 7342, updated: '2026-12-28', season: 'シーズン8の頂上リーグ', url: 'https://afkstargazer.com/guide/pvp/s8/' };
const META = {
  mrda: { core: 'Marene, Rolan, Dunlingr, Aliceth', wl: '83-24', pct: 86, flex: 'Twins 46, Sherlock Holmes 34', art: 'Coreforge 46-9, Healwind 31-10, Tidesurge 3-1',
    lines: [['Marene, Rolan, Dunlingr, Aliceth', 'Twins 23-9, Sherlock Holmes 28-0, Thane 6-0, Kulu 4-0, Ravion 1-1']] },
  mrt: { core: 'Marene, Rolan, Twins', wl: '125-41', pct: 78, flex: 'Kazim 59, Contess 24, Lily May 24, Sylphira 20, Kulu 18', art: 'Healwind 93-23, Hurricane 18-13, Coreforge 6-2',
    lines: [['Marene, Rolan, Twins, Kazim', 'Contess 30-4, Sylphira 14-4, Dunlingr 9-3, Lily May 10-2, Aliceth 3-0'], ['Marene, Rolan, Twins', 'Kulu + Pang 9-11']] },
  ter: { core: 'Thane, Evie, Rolan', wl: '78-22', pct: 82, flex: 'Estrilda 70, Aneva 53, Sherlock Holmes 34, Perseus 20', art: 'Tidesurge 37%', lines: [] },
  tcr: { core: 'Thane, Cyran, Rolan', wl: '27-18', pct: 66, flex: 'Mehira 71, Estrilda 56, Evie 27, Sherlock Holmes 18, Baden 16', art: 'Healwind 69%', lines: [] },
  cga: { core: 'Contess, Gunnar, Aneva', wl: '115-44', pct: 78, flex: 'Callan 57, Tephesia 56, Frieren 46', art: 'Healwind 56-11, Candleflame 42-17, Synergy 16-16',
    lines: [['Contess, Gunnar, Aneva', 'Callan + Tephesia 39-13, Twins + Mehira 8-0']] },
  cgf: { core: 'Contess, Gunnar, Frieren', wl: '925-471', pct: 70, flex: 'Himmel 56, Saida 56, Kulu 43', art: 'Candleflame 479-243, Healwind 306-145, Synergy 115-67',
    lines: [['Contess, Gunnar, Frieren', 'Himmel + Saida 307-127, Himmel + Kulu 156-98, Kulu + Saida 93-50, Kulu + Talene 52-17, Callan + Saida 33-18, Callan + Kulu 21-21, Saida + Thane 25-9, Saida + Solise 16-12, Aneva + Himmel 19-3, Kulu + Thane 18-4, Aliceth + Himmel 12-5, Twins + Saida 11-6, Athalia + Hepler 7-5, Aneva + Kulu 9-2, Himmel + Sylphira 5-6, Athalia + Himmel 5-5, Hepler + Saida 6-4, Himmel + Talene 7-3, Gwyneth + Kulu 6-3, Kulu + Solise 5-4, Athalia + Callan 5-3, Dunlingr + Solise 5-2, Himmel + Mehira 5-2, Dunlingr + Himmel 4-2, Aliceth + Kulu 5-0']] },
  cgh: { core: 'Contess, Gunnar, Hepler', wl: '30-19', pct: 65, flex: 'Sylphira 67, Thane 55, Senea 16', art: 'Healwind 24-6, Candleflame 3-4, Synergy 1-3', lines: [] },
  cgg: { core: 'Contess, Gunnar, Taichi & Agumon', wl: '8-6', pct: 41, flex: 'Solise 79, Talene 79, Dunlingr 21', art: 'Soulbound 86%', lines: [] },
  rta: { core: 'Rolan, Twins', wl: '255-100', pct: 68, flex: 'Aliceth 77, Sylphira 75, Athalia 73', art: 'Meteorfall 156-54, Healwind 57-36, Hurricane 10-3',
    lines: [['Rolan, Twins, Aliceth', 'Athalia + Sylphira 125-40, Hepler + Igor 7-6']] },
  rtsm: { core: 'Rolan, Twins, Sylphira, Mehira', wl: '273-124', pct: 68, flex: 'Lily May 22, Athalia 17', art: 'Meteorfall 97-45, Healwind 81-45, Soulshock 44-7',
    lines: [['Rolan, Twins, Sylphira, Mehira', 'Lily May 57-15, Athalia 33-22, Pang 29-12, Aliceth 22-10, Hepler 14-7, Orion 11-3, Baelran 8-3, Contess 6-3, Taichi & Agumon 4-5, Eryndor 5-2, Marene 3-1']] },
  rtc: { core: 'Rolan, Twins, Contess', wl: '9-5', pct: 53, flex: 'Daimon 57, Hepler 36, Perseus 29, Harak 21, Niru 21', art: 'Bladestorm 29%', lines: [] },
  rtg: { core: 'Rolan, Twins, Taichi & Agumon', wl: '89-91', pct: 49, flex: 'Athalia 79, Gerda 71, Sylphira 24', art: 'Soulbound 64%', lines: [] },
  opr: { core: 'Orion, Perseus, Rolan', wl: '835-449', pct: 68, flex: 'Evie 70, Zandrok 28, Taichi & Agumon 26, Thane 18', art: 'Tidesurge 440-225, Healwind 154-71, Soulbound 60-35',
    lines: [['Orion, Perseus, Rolan, Evie', 'Taichi & Agumon 167-59, Zandrok 130-62, Frieren 84-57, Thane 66-27, Gwyneth 36-13, Rowan 22-15, Lily May 19-5, Sherlock Holmes 5-4, Cyran 4-5, Aster 4-2, Sylphira 5-1, Contess 4-0']] },
  opz: { core: 'Orion, Perseus, Zandrok', wl: '83-322', pct: 15, flex: 'Frieren 56, Evie 51, Rowan 44', art: 'Tidesurge 61%', lines: [] },
  mkd: { core: 'Marene, Kazim, Dunlingr', wl: '174-105', pct: 70, flex: 'Aliceth 43, Kulu 39, Gwyneth 24, Evie 19', art: 'Coreforge 99-66, Healwind 43-10, Hurricane 24-16',
    lines: [['Marene, Kazim, Dunlingr, Aliceth', 'Evie 25-5, Rolan 15-2, Callan 10-5, Sherlock Holmes 10-3, Kulu 4-5, Mehira 3-6, Thane 6-0'], ['Marene, Kazim, Dunlingr', 'Gwyneth + Kulu 30-31']] },
  mkds: { core: 'Marene, Kazim, Dunlingr, Satrana, Hepler', wl: '468-299', pct: 71, flex: 'Aliceth 18', art: 'Coreforge 322-193, Healwind 87-46, Hurricane 42-42',
    lines: [['Marene, Kazim, Dunlingr, Satrana', 'Hepler 246-148']] },
  ggd: { core: 'Gwyneth, Dunlingr, Gunnar', wl: '550-384', pct: 60, flex: 'Kulu 72, Contess 28, Aliceth 27', art: 'Bladesummon 158-129, Candleflame 110-68, Enlightening 73-45',
    lines: [['Gwyneth, Dunlingr, Gunnar, Kulu', 'Contess 134-54, Aliceth 65-49, Evie 57-13, Mehira 23-20, Igor 26-10, Cyran 18-12, Frieren 15-11, Solise 11-7, Callan 8-4, Satrana 6-2']] },
  gad: { core: 'Gwyneth, Dunlingr, Aliceth', wl: '85-135', pct: 35, flex: 'Mehira 76, Kulu 60, Evie 15', art: 'Enlightening 35%', lines: [] },
  sade: { core: 'Senea, Aliceth, Dunlingr, Evie', wl: '137-67', pct: 65, flex: 'Saida 59', art: 'Tidesurge 97-48, Synergy 28-12, Enlightening 6-1',
    lines: [['Senea, Aliceth, Dunlingr, Evie', 'Saida 70-31, Alna 11-7, Igor 7-4, Zorya 7-3, Kulu 5-4, Mehira 6-3, Gunnar 3-0']] },
  saze: { core: 'Senea, Alna, Zorya, Evie', wl: '493-379', pct: 60, flex: 'Daimon 33', art: 'Tidesurge 412-301, Synergy 28-18, Soulbound 16-16',
    lines: [['Senea, Alna, Zorya, Evie', 'Daimon 145-125, Igor 62-45, Eryndor 52-47, Taichi & Agumon 49-24, Kazim 44-25, Aliceth 40-28, Hepler 23-11, Athalia 13-7, Niru 10-8, Pandora 7-7, Baden 7-3, Callan 5-2, Tephesia 5-1, Dunlingr 3-1']] },
  sazd: { core: 'Senea, Alna, Zorya', wl: '505-560', pct: 51, flex: 'Daimon 63, Athalia 22, Kazim 20, Taichi & Agumon 16', art: 'Tidesurge 194-193, Synergy 111-101, Soulbound 59-97',
    lines: [['Senea, Alna, Zorya', 'Daimon + Taichi & Agumon 66-84, Daimon + Kazim 77-36, Athalia + Daimon 33-40, Daimon + Ravion 36-29, Athalia + Talene 20-21, Kazim + Pandora 18-15, Daimon + Sherlock Holmes 13-11, Daimon + Igor 9-11, Daimon + Pandora 8-12, Athalia + Igor 12-7, Aneva + Reinier 11-5, Aliceth + Kazim 7-6, Aneva + Tephesia 10-2, Kazim + Ludovic 8-0, Baden + Tephesia 6-2']] },
  amaht: { core: 'Alna, Mehira, Aneva, Hepler, Tephesia', wl: '11-5', pct: 66, flex: '', art: 'Synergy 63%', lines: [['Alna, Mehira, Aneva, Hepler', 'Tephesia 11-5']] },
  sam: { core: 'Alna, Mehira, Sylphira', wl: '90-106', pct: 41, flex: 'Hepler 58, Zandrok 57, Athalia 29, Frieren 16', art: 'Soulshock 23%', lines: [] },
  sct: { core: 'Saida, Contess, Twins', wl: '171-177', pct: 49, flex: 'Gerda 40, Solise 30, Aliceth 22, Hepler 19, Rolan 19', art: 'Candleflame 69-80, Healwind 52-43, Meteorfall 24-16',
    lines: [['Saida, Contess, Twins', 'Aliceth + Gerda 21-19, Gerda + Solise 7-19, Aliceth + Rolan 11-1, Lily May + Rolan 8-0, Rolan + Solise 6-1, Gerda + Hepler 10-10, Hepler + Solise 8-5']] },
  scaf: { core: 'Saida, Contess, Athalia, Frieren', wl: '14-10', pct: 54, flex: 'Solise 71, Hepler 25', art: 'Candleflame 75%', lines: [] },
  sch: { core: 'Saida, Contess, Hepler', wl: '31-40', pct: 42, flex: 'Baelran 79, Solise 68, Gerda 17', art: 'Candleflame 77%', lines: [] },
  eaa: { core: 'Eryndor, Alna, Athalia', wl: '85-82', pct: 45, flex: 'Igor 74, Shadewing 68, Zorya 28', art: 'Soulshock 69%', lines: [] },
  azaa: { core: 'Aster, Zorya, Athalia, Alna', wl: '51-55', pct: 46, flex: 'Niru 47, Thador 22, Gwyneth 15', art: 'Coreforge 67%', lines: [] },
  tte: { core: 'Thane, Tephesia, Eryndor', wl: '6-6', pct: 54, flex: 'Baden 75, Mehira 50, Grizzle 33, Sherlock Holmes 33', art: 'Synergy 83%', lines: [] },
  eta: { core: 'Eryndor, Tephesia, Aneva', wl: '22-37', pct: 48, flex: 'Callan 56, Thador 44, Shadewing 24, Alna 15', art: 'Meteorfall 37%', lines: [] },
  atre: { core: 'Aster, Thador, Ravion, Eironn', wl: '380-593', pct: 39, flex: 'Saida 28, Zorya 17, Lily May 15', art: 'Enlightening 65%', lines: [] },
  etr: { core: 'Eryndor, Thador, Ravion', wl: '264-581', pct: 30, flex: 'Lily May 50, Eironn 49, Solise 25, Cyran 20', art: 'Soulshock 33%', lines: [] },
  at: { core: 'Aster, Thador', wl: '174-276', pct: 37, flex: 'Ravion 69, Mehira 50, Lily May 42, Saida 37', art: 'Coreforge 38%', lines: [] },
  ghz: { core: 'Gerda, Hepler, Zandrok', wl: '4-8', pct: 30, flex: 'Orion 75, Contess 25, Rowan 25, Gwyneth 17', art: 'Candleflame 33%', lines: [] },
  tktz: { core: 'Thane, Kazim, Tephesia, Zandrok, Hepler', wl: '11-29', pct: 36, flex: 'Gerda 20', art: 'Synergy 85%', lines: [] },
  ohkz: { core: 'Orion, Hepler, Kazim, Zandrok', wl: '3-10', pct: 19, flex: 'Solise 38, Evie 23, Taichi & Agumon 23, Lily May 15', art: 'Soulbound 54%', lines: [] },
  gc: { core: 'Gwyneth, Cyran', wl: '59-146', pct: 27, flex: 'Hugin 79, Gunnar 50, Callan 30, Dunlingr 26', art: 'Bladesummon 31%', lines: [] },
  stf: { core: 'Solise, Thador, Frieren', wl: '87-227', pct: 18, flex: 'Lily May 66, Ravion 51, Himmel 39', art: 'Soulshock 22%', lines: [] },
  fst: { core: 'Frieren, Solise, Tilaya', wl: '3-19', pct: 16, flex: 'Ravion 41, Lily May 32, Perseus 27, Dunlingr 18, Pang 18', art: 'Candleflame 45%', lines: [] },
  gr: { core: 'Gwyneth, Rolan', wl: '16-10', pct: 58, flex: 'Hugin 65, Rowan 58, Evie 54, Callan 35', art: 'Healwind 27%', lines: [] },
  ed: { core: 'Eryndor, Dunlingr', wl: '40-31', pct: 52, flex: 'Mehira 79, Aliceth 61, Kulu 37, Rowan 30', art: 'Soulshock 41%', lines: [] },
  adai: { core: 'Aster, Athalia, Dunlingr, Igor', wl: '9-9', pct: 45, flex: 'Aliceth 78, Taichi & Agumon 28', art: 'Enlightening 78%', lines: [] },
  bgc: { core: 'Baelran, Gerda, Contess', wl: '6-7', pct: 45, flex: 'Zandrok 54, Talene 46, Alna 31, Rolan 31', art: 'Healwind 69%', lines: [] },
  ec: { core: 'Eryndor, Callan', wl: '23-52', flex: 'Mehira 49, Igor 43, Taichi & Agumon 43, Niru 33', art: 'Soulbound 45%', lines: [] },
  gaa: { core: 'Gwyneth, Aliceth, Alna', wl: '25-46', pct: 40, flex: 'Lily May 77, Aneva 51, Zandrok 41, Kulu 18', art: 'Synergy 83%', lines: [] },
  cf: { core: 'Contess, Frieren', wl: '26-47', flex: 'Athalia 66, Taichi & Agumon 66, Aliceth 64, Alna 32', art: 'Candleflame 67%', lines: [['Contess, Frieren, Himmel, Saida', 'Hepler 4-2']] },
  cp: { core: 'Cryonaia, Pandora', wl: '28-75', flex: 'Dunlingr 39, Callan 30, Alna 29, Kulu 24', art: 'Soulbound 32%', lines: [] },
  sae: { core: 'Saida, Athalia, Evie', wl: '5-15', pct: 20, flex: 'Aliceth 75, Hepler 65, Frieren 30, Talene 25', art: 'Candleflame 45%', lines: [] },
  khgf: { core: 'Kordan, Hepler, Gerda, Frieren', wl: '24-80', pct: 18, flex: 'Sylphira 77, Taichi & Agumon 16', art: 'Candleflame 67%', lines: [] },
  dt: { core: 'Dionel, Twins', wl: '3-10', pct: 29, flex: 'Talene 77, Rolan 62, Athalia 38, Scarlita 38, Solise 38', art: 'Tidesurge 62%', lines: [] },
  sb: { core: 'Satrana, Bonnie', wl: '23-108', flex: 'Igor 56, Niru 41, Callan 37, Zorya 32', art: 'Thundermight 66%', lines: [] },
  sth: { core: 'Sylphira, Twins, Hepler', wl: '3-11', pct: 35, flex: 'Aliceth 64, Contess 64, Solise 50, Taichi & Agumon 21', art: 'Synergy 36%', lines: [] },
  zap: { core: 'Zorya, Athalia, Pandora', wl: '26-96', pct: 15, flex: 'Callan 57, Shadewing 44, Niru 34, Bonnie 24', art: 'Thundermight 66%', lines: [] },
  as: { core: 'Aster, Saida', wl: '6-26', pct: 17, flex: 'Hepler 66, Mehira 59, Niru 31, Pandora 22', art: 'Soulbound 44%', lines: [] },
};
/* 数の少ない、型に入らない編成 */
META.rolan5 = { core: 'Aliceth, Alna, Athalia, Baden, Rolan', wl: '6-2', flex: '', art: 'Tidesurge 6-2', lines: [['Aliceth, Alna, Athalia, Baden', 'Rolan 6-2']] };
META.acth = { core: 'Aneva, Contess, Twins, Hepler, Tephesia', wl: '5-0', flex: '', art: 'Healwind 5-0', lines: [['Aneva, Contess, Twins, Hepler', 'Tephesia 5-0']] };

/* 型どうしの勝敗。左の型から見た数。 */
const VERSUS = (() => {
  const big = ['mkds', 'cgf', 'rta', 'opr', 'rtsm', 'saze', 'ggd', 'sazd', 'atre', 'at', 'etr', 'opz'];
  const up = [
    '35-62 3-4 34-31 14-6 23-33 17-12 37-20 43-5 33-0 43-0 11-3', '12-17 64-59 10-19 50-16 45-12 62-16 67-27 35-16 53-8 34-5',
    '11-15 4-8 14-2 14-2 16-0 15-15 8-12 13-5 14-1', '14-17 69-12 32-30 86-6 45-43 17-20 70-19 43-7', '29-3 15-15 21-1 6-17 5-4 15-12 13-2',
    '28-9 52-16 56-4 17-1 42-15 16-1', '45-42 57-9 24-5 53-7 22-4', '48-11 25-7 39-23 22-2', '14-10 40-15 26-2', '21-7 7-0', '16-9',
  ];
  const more = `cgf ter 1-11, cgf cga 6-16, opr mrda 0-8, sazd gad 22-2, sazd mkd 14-8, sazd sam 13-2, atre mkd 0-23, atre cga 1-17, atre sade 1-16, atre mrt 6-7, atre rtg 12-2,
    ggd sam 4-18, ggd stf 25-1, ggd sct 20-5, ggd eaa 7-16, ggd gc 19-3, saze mkd 10-7, saze mrt 0-13, saze mrda 1-8, saze sct 2-16, saze gad 17-1, saze sam 8-0, mkds mrda 3-11, at mkd 0-8,
    mkd cgf 14-25, mkd sct 10-0, sade cgf 15-8, sade rtsm 2-5, sade sct 5-5, rta sct 12-2, rta stf 11-0, mrt opr 8-5, mrt cgf 15-9, mrt cga 2-4, cga opr 7-10, mrda cgf 8-9,
    cgh opr 4-7, gad cgf 1-20, sam opr 1-10, eaa cgf 0-13, gc opr 0-14, gc cgf 0-19, stf cgf 0-25`;
  const v = {}, add = (a, b, s) => { const [w, l] = s.split('-').map(Number); (v[a] ||= {})[b] = [w, l]; (v[b] ||= {})[a] = [l, w]; };
  up.forEach((row, i) => row.split(' ').forEach((s, j) => add(big[i], big[i + 1 + j], s)));
  more.split(',').forEach(x => add(...x.trim().split(/\s+/)));
  return v;
})();
