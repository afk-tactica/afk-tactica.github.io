/* 英雄カードの枠、星、印のもとの絵（SVG）。これを画像にしたものが art/ の webp。どれもこのアプリのために描いた。ページでは読み込まない */
const LG = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const DEF = `<defs>
${LG('or', [[0, '#ffc46b'], [.2, '#e0782a'], [.5, '#a9480f'], [.75, '#d96f1f'], [1, '#ffb648']])}
${LG('bz', [[0, '#ffe3a3'], [.25, '#d6933f'], [.6, '#96561b'], [1, '#e0a24c']])}
${LG('sv', [[0, '#ffffff'], [.3, '#b9c8e0'], [.65, '#7f90b5'], [1, '#dfe8f6']])}
${LG('rd', [[0, '#ffb39a'], [.3, '#cf4a45'], [.65, '#8a2333'], [1, '#e2695a']])}
${LG('gd', [[0, '#fff2bd'], [.3, '#e3b548'], [.65, '#a87818'], [1, '#f0cf73']])}
${LG('gy', [[0, '#e8e2d8'], [.5, '#9d9488'], [1, '#cdc5b9']])}
${LG('w1', [[0, '#ffffff'], [.35, '#e9f4ff'], [.6, '#e6d3fb'], [1, '#a8d6f2']], .9, 1)}
${LG('w2', [[0, '#dff6ff'], [.4, '#f7dcf5'], [.8, '#c5b4ee'], [1, '#8fb6e4']], 1, .8)}
${LG('w3', [[0, '#ffffff'], [.55, '#eaf0fb'], [1, '#93a9cd']])}
${LG('fl', [[0, '#c4500f'], [.45, '#f08a26'], [.8, '#ffd45e'], [1, '#fff3b0']])}
${LG('gem', [[0, '#fff8cf'], [.5, '#ffc93d'], [1, '#e07a12']])}
${LG('gemb', [[0, '#e8fbff'], [.5, '#8cc4ff'], [1, '#6a6fe0']])}
${LG('plate', [[0, '#4a2c1c'], [1, '#1f120d']])}
${LG('plates', [[0, '#3b4460'], [1, '#191d30']])}
${LG('plater', [[0, '#4e1f27'], [1, '#210c12']])}
${LG('plateg', [[0, '#4a3b18'], [1, '#1f180a']])}
${LG('pr', [[0, '#8ff3ee'], [.3, '#b99bff'], [.6, '#ff9fdc'], [.8, '#ffe89a'], [1, '#8fe9ff']], 1, 1)}
<radialGradient id="nv" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#3d3f8a"/><stop offset=".6" stop-color="#1b1a4b"/><stop offset="1" stop-color="#0d0c2a"/></radialGradient>
<filter id="b1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.100"/></filter>
<filter id="b3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#2a1420" flood-opacity=".55"/></filter>
</defs>`;
const mir = s => `${s}<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
const gem = (x, y, r, f = 'gem', d = '#8a3d08') => `<g stroke-linejoin="round"><path d="M${x} ${y - r}l${r * .74} ${r}-${r * .74} ${r}-${r * .74}-${r}z" fill="url(#${f})" stroke="${d}" stroke-width="1.300"/><path d="M${x} ${y - r * .8}l${r * .56} ${r * .8}H${x - r * .56}z" fill="#fff" opacity=".6"/><path d="M${x} ${y - r * .8}v${r * 1.6}l-${r * .56}-${r * .8}z" fill="#fff" opacity=".28"/></g>`;
const spark = (x, y, r) => `<path d="M${x} ${y - r}q${r * .12} ${r * .88} ${r} ${r}q-${r * .88} ${r * .12}-${r} ${r}q-${r * .12}-${r * .88}-${r}-${r}q${r * .88}-${r * .12} ${r}-${r}z" fill="#fff"/>`;
/* 窓は x7..93 y14..105、帯は y105..134 */
const ring = (g, d, w = 5, r = 7) => `<path fill-rule="evenodd" d="M${r} 8H${100 - r}Q100 8 100 ${8 + r}V${137 - r}Q100 137 ${100 - r} 137H${r}Q0 137 0 ${137 - r}V${8 + r}Q0 8 ${r} 8zM${w + 3} ${w + 7}Q${w} ${w + 7} ${w} ${w + 10}V${132 - 1}Q${w} 134 ${w + 3} 134H${97 - w}Q${100 - w} 134 ${100 - w} 131V${w + 10}Q${100 - w} ${w + 7} ${97 - w} ${w + 7}z" fill="url(#${g})" stroke="${d}" stroke-width="1"/><rect x="2" y="10" width="96" height="125" rx="${r - 1.5}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".800"/>`;
const plate = (p, g, d) => `<path d="M5 104H95V131Q95 134 92 134H8Q5 134 5 131z" fill="url(#${p})"/><path d="M5 104H95" stroke="${d}" stroke-width="3"/><rect x="5" y="103" width="90" height="2" fill="url(#${g})"/><path d="M7 107H93V115Q50 111 7 116z" fill="#fff" opacity=".09"/>`;
const topband = (p) => `<path d="M5 15Q5 12 8 12H92Q95 12 95 15V22H5z" fill="url(#${p})" opacity="0"/>`;
const wingTop = `<g stroke-linejoin="round">
 <path d="M49 6C38-6 16-6-9-18-8-7-3-1 4 3-3 2-8 0-11-3-9 7-3 12 4 14-1 15-5 14-8 12-6 21 0 25 7 25 12 18 26 13 49 14z" fill="url(#pr)" opacity=".55" filter="url(#b3)"/>
 <path d="M7 25C0 25-6 21-8 12-4 15 1 15 6 13 12 15 18 13 24 12z" fill="url(#w2)" stroke="#8198c4" stroke-width=".700"/>
 <path d="M10 18C0 16-8 9-11-3-6 2 0 3 7 3 16 8 24 7 34 9z" fill="url(#w2)" stroke="#8198c4" stroke-width=".700"/>
 <path d="M50 13C36 8 14 13 4 3-4-3-8-9-9-18 4-10 18-9 30-7 40-5 46 0 50 7z" fill="url(#w1)" stroke="#7a90be" stroke-width=".900"/>
 <path d="M42 4C30-4 10-5-5-14M40 8C26 3 10 5-2-6" fill="none" stroke="#fff" stroke-width="1.100" opacity=".9"/><path d="M-6-14C6-8 20-8 32-4" fill="none" stroke="#d79ae6" stroke-width="1" opacity=".55"/></g>`;
const flame = `<path d="M2 38c-7 8-8 16-3 25 0-6 2-9 5-12 1 8-1 13-4 19 8-5 11-14 8-21-1-5-4-7-6-11z" fill="url(#fl)" stroke="#8f3a08" stroke-width=".700" stroke-linejoin="round"/><circle cx="1" cy="88" r="4.200" fill="url(#or)" stroke="#7d3208" stroke-width=".700"/><path d="M2 93c-4 6-3 12 1 17 0-6 2-8 4-11 0-3-2-5-5-6z" fill="url(#fl)" stroke="#8f3a08" stroke-width=".600"/>`;
const wingBot = `<g stroke-linejoin="round"><path d="M-3 110c-8 8-7 20 1 26 8 7 20 5 28 6 8 1 14 3 20 9 1-6-3-10-9-12-12-3-24 0-33-8-6-5-8-12-7-21z" fill="url(#w3)" stroke="#6f86b2" stroke-width=".900"/><path d="M-5 121c0 8 4 13 11 16 9 3 20 2 29 5" fill="none" stroke="#fff" stroke-width="1.300"/><path d="M10 141c8 1 16 0 24 4-8 1-17 1-24-4z" fill="url(#w2)" stroke="#7a90be" stroke-width=".600"/></g>`;
const crown = `<path d="M31 9l3-14 8 6 8-15 8 15 8-6 3 14q-19 6-38 0z" fill="url(#or)" stroke="#7d3208" stroke-width="1.100" stroke-linejoin="round"/><path d="M34 7l2-8 7 5 7-13" fill="none" stroke="#ffe2a0" stroke-width="1"/>`;
const F = {
  p4: `${mir(wingTop)}${ring('or', '#6d2a06')}${plate('plate', 'bz', '#6d2a06')}${mir(flame)}${mir(wingBot)}<g transform="translate(0 -4)">${crown}${gem(50, 0, 7)}</g>${gem(50, 140, 8)}`,
  p: n => `<rect x="0" y="8" width="100" height="129" rx="8" fill="none" stroke="#ffb54a" stroke-width="5" opacity=".6" filter="url(#b3)"/>${ring('or', '#6d2a06')}${plate('plate', 'bz', '#6d2a06')}${mir(`<path d="M-2 30V12Q-2 5 5 5H26Q20 9 12 10 6 11 5 17 4 25-2 30z" fill="url(#bz)" stroke="#6d2a06" stroke-width=".800"/><path d="M-2 116v15q0 9 9 9h20q-6-5-14-6-8-1-9-8-1-6-6-10z" fill="url(#bz)" stroke="#6d2a06" stroke-width=".800"/>`)}<path d="M${50 - n * 9 - 9} 9q9-9 9-5h${n * 18}q0-4 9 5-${n * 9 + 9} 6-${n * 18 + 18} 0z" fill="url(#or)" stroke="#6d2a06" stroke-width=".900"/>${Array.from({ length: n }, (_, i) => gem(50 + (i - (n - 1) / 2) * 16, -1, 9)).join('')}${gem(50, 139, 6)}`,
  sp: `${ring('bz', '#5f3208')}${plate('plate', 'bz', '#5f3208')}${mir(`<path d="M-2 26V12Q-2 6 4 6H20Q14 10 9 11 5 12 4 17 3 22-2 26z" fill="url(#gd)" stroke="#5f3208" stroke-width=".700"/>`)}<path d="M36 9q8-8 14-8t14 8q-14 5-28 0z" fill="url(#gd)" stroke="#5f3208" stroke-width=".900"/>${gem(50, 6, 5)}${gem(50, 137, 5)}`,
  s: `${ring('sv', '#46557a')}${plate('plates', 'sv', '#46557a')}${mir(`<path d="M-2 26V12Q-2 6 4 6H20Q14 10 9 11 5 12 4 17 3 22-2 26z" fill="url(#sv)" stroke="#46557a" stroke-width=".700"/>`)}<path d="M36 9q8-8 14-8t14 8q-14 5-28 0z" fill="url(#sv)" stroke="#46557a" stroke-width=".900"/>${gem(50, 6, 5, 'gemb', '#3b4a86')}${gem(50, 137, 5, 'gemb', '#3b4a86')}`,
  mp: `${ring('rd', '#5a1220')}${plate('plater', 'rd', '#5a1220')}${mir(`<path d="M-2 24V12Q-2 6 4 6H18Q12 10 8 11 5 12 4 16 3 21-2 24z" fill="url(#gd)" stroke="#5a1220" stroke-width=".700"/>`)}${gem(50, 8, 5)}`,
  m: `${ring('rd', '#5a1220')}${plate('plater', 'rd', '#5a1220')}`,
  l: `${ring('gd', '#6a4a08')}${plate('plateg', 'gd', '#6a4a08')}`,
};
const face = (cols, line, glow) => { const P = [], c = 20, R = 17.500, q = 8.200; for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, r = i % 2 ? q : R; P.push([(c + r * Math.cos(a)).toFixed(2), (c + 1 + r * Math.sin(a)).toFixed(2)]); }
  const all = P.map(p => p.join()).join(' ');
  return `${DEF}<g><polygon points="${all}" fill="${line}" stroke="${line}" stroke-width="4.500" stroke-linejoin="round" transform="translate(0 1.200)"/><polygon points="${all}" fill="#fff" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"/>${P.map((p, i) => `<polygon points="${c},${c + 1} ${p.join()} ${P[(i + 1) % 10].join()}" fill="${cols[i]}" stroke="${cols[i]}" stroke-width=".300"/>`).join('')}<circle cx="${c}" cy="${c + 1}" r="7" fill="${glow}" filter="url(#b1)" opacity=".9"/><circle cx="${c}" cy="${c + 1}" r="3" fill="#fffbe0"/></g>`; };
const V = { box: '-14 -22 128 178', w: 512, h: 712 };
exports.ART = {
  p4: [V, DEF + F.p4 + spark(-6, 90, 5) + spark(104, 74, 6) + spark(96, -9, 4)], p3: [V, DEF + F.p(3)], p2: [V, DEF + F.p(2)], p1: [V, DEF + F.p(1)], sp: [V, DEF + F.sp], s: [V, DEF + F.s], mp: [V, DEF + F.mp], m: [V, DEF + F.m], l: [V, DEF + F.l],
  star1: [{ box: '0 0 40 42', w: 120, h: 126 }, face(['#d6f6ff', '#8fd0f0', '#f4fdff', '#a6def5', '#e6faff', '#7cc0e8', '#cdf2ff', '#8fd0f0', '#f4fdff', '#9ad6f2'], '#2f6592', '#ffffff')],
  star2: [{ box: '0 0 40 42', w: 120, h: 126 }, face(['#ffe88f', '#f0a02c', '#fff3b8', '#f5b23c', '#ffdf78', '#e58a1c', '#ffe88f', '#ee9c28', '#fff3b8', '#f0a83a'], '#8a3d08', '#fff6b8')],
  star3: [{ box: '0 0 40 42', w: 120, h: 126 }, face(['#a874ef', '#7ff0ea', '#ffb0e4', '#8b5fe0', '#8ff5f0', '#7c56d2', '#ff9fdc', '#7fe6f2', '#c79bff', '#6fdcea'], '#4b2b86', '#ffe27a')],
  badge: [{ box: '0 0 48 48', w: 192, h: 192 }, `${DEF}<path d="M24 1.500l4 5 6-2.500 1 6.500 7 .500-1 6.500 5.500 6.500-5.500 5.500 1 7-7 .500-1 6.500-6-2.500-4 5-4-5-6 2.500-1-6.500-7-.500 1-7-5.500-5.500 5.500-6.500-1-6.500 7-.500 1-6.500 6 2.500z" fill="url(#pr)" filter="url(#sh)"/><circle cx="24" cy="24" r="18.500" fill="url(#pr)" stroke="#fff" stroke-width="1"/><circle cx="24" cy="24" r="16" fill="url(#nv)"/><path d="M11 19a14 14 0 0 1 26 0q-13-6-26 0z" fill="#fff" opacity=".16"/>`],
  seal: [{ box: '0 0 40 40', w: 120, h: 120 }, `${DEF}<path d="M20 2l5 3.500 6-.500 2 6 5 3.500L36 20l2 5.500-5 3.500-2 6-6-.500L20 38l-5-3.500-6 .500-2-6-5-3.500L4 20l-2-5.500L7 11l2-6 6 .500z" fill="url(#w3)" stroke="#8a7a68" stroke-width="1"/><circle cx="20" cy="20" r="13.500" fill="#fffdf6"/>`],
};
