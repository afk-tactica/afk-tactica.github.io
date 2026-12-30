/* 育成を重ねた英雄のカード。枠と右下の文字がランク、上の星が武器、左下の丸がアクセサリ。
   枠、星、印の絵（art/）と記号は、どれもこのアプリのために描いたもの。もとの絵は art/src.js。 */
'use strict';
/* アクセサリの種類ごとの記号 */
const CMARK = {
  Balanced: '<path d="M12 4v15M7 20h10M4 7h16M4 7l-2.500 6.500h5zM20 7l-2.500 6.500h5z"/>',
  Acute: '<path d="M4 3l11 12M20 3 9 15M5 16l4 4M19 16l-4 4M4 21l3-3M20 21l-3-3"/>',
  Bloodlust: '<path d="M7 21 16 6M17 21 8 6"/><path d="M13 3c4 0 7 2 8 5l-6 1zM11 3C7 3 4 5 3 8l6 1z" fill="currentColor"/>',
  Butcher: '<path d="M4 5h16v8H9l-5-3z" fill="currentColor"/><path d="M17 13v8"/>',
  Reaper: '<path d="M18 3 9 21"/><path d="M18 3C11 1.500 5 5 3 11c4-4 9-5 13-4z" fill="currentColor"/>',
  Titanic: '<path d="M4 4h16v7H4z" fill="currentColor"/><path d="M12 11v10"/>',
  Blast: '<path d="M12 1.500l2.300 6 6-2.300-2.500 5.800 5 3-6 1.500.700 6-4.500-4-4.500 4 .700-6-6-1.500 5-3L5.700 5.200l4 2.300z" fill="currentColor"/>',
  Arcane: '<path d="M6 3c-3 5-3 13 3.500 16h5C21 16 21 8 18 3M6 3c.500 3 2 4 2 4M18 3c-.500 3-2 4-2 4M7 8h10M10 8v11M14 8v11M12 19v3"/>',
  Vigorous: '<path d="M5 20c-2-6-1-12 3-16l4 2-2 4c2 1 3 1 4.500-.500C18 9 21 12 20 16c-1 3-4 4-7 4z" fill="currentColor"/>',
  Glory: '<path d="M5 20V11a7 7 0 0 1 14 0v9h-4v-6h-1.500v6h-3v-6H9v6z" fill="currentColor"/><path d="M12 1.500V5"/>',
  Ironwall: '<path d="M12 2.500 20 5v7c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V5z" fill="currentColor"/>',
  Focus: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>',
  Bear: '<circle cx="5.500" cy="6" r="2.500" fill="currentColor"/><circle cx="18.500" cy="6" r="2.500" fill="currentColor"/><path d="M12 5c5 0 8 3 8 7.500S16.500 21 12 21s-8-4-8-8.500S7 5 12 5z"/><path d="M9 12v.1M15 12v.1M10.500 16.500h3" stroke-width="2.600"/>',
  Cheetah: '<path d="M2 8h7M1 12h6M3 16h5"/><path d="M11 6l9 6-9 6 3-6z" fill="currentColor"/>',
  Sturdy: '<path d="M12 2l6 5-2 13-6 2-4-6 1-10z" fill="currentColor"/>',
  Eagle: '<path d="M2 5c5 0 8 2 10 6 2-4 5-6 10-6-1 6-4 9-7 10l-3 5-3-5C6 14 3 11 2 5z" fill="currentColor"/>',
  Insight: '<path d="M1.500 12C5 6.500 8.500 4.500 12 4.500S19 6.500 22.500 12C19 17.500 15.500 19.500 12 19.500S5 17.500 1.500 12z"/><circle cx="12" cy="12" r="3.500" fill="currentColor"/>',
  Healer: '<path fill-rule="evenodd" d="M12 21C5 16 2.500 12.500 2.500 8.500A5 5 0 0 1 12 6.500a5 5 0 0 1 9.500 2C21.500 12.500 19 16 12 21zM10.700 8v2.700H8v2.600h2.700V16h2.600v-2.700H16v-2.600h-2.700V8z" fill="currentColor" stroke="none"/>',
  Wizard: '<path d="M10 18C5 14.500 3 12 3 9a3.800 3.800 0 0 1 7-1.500A3.800 3.800 0 0 1 17 9c0 3-2 5.500-7 9z" fill="currentColor"/><path d="M19 13v7M15.500 16.500h7"/>',
  Recovering: '<path d="M20 3C9 3 4 8 4.500 17 14 18 20 13 20 3z" fill="currentColor"/><path d="M3 21l5-6"/>',
  Swift: '<path d="M4 4l7 8-7 8h5l7-8-7-8z" fill="currentColor"/><path d="M15 4l6 8-6 8"/>',
  Mystic: '<path d="M4 21C3 14 5 7 9 2.500 8 8 9 13 10 21zM10.500 21c-.500-6 1-12 4.500-16-.500 5 0 9 .500 16zM16 21c0-5 1-9 4.500-12-.500 5-.500 8-1 12z" fill="currentColor" stroke-width="1"/>',
  Combative: '<path d="M3 21 14 10"/><path d="M10 6l4-4 8 8-4 4z" fill="currentColor"/>',
  Energy: '<path d="M6 2.500h12M6 21.500h12M7 3c0 5 2.500 6.500 5 9 2.500-2.500 5-4 5-9M7 21c0-5 2.500-6.500 5-9 2.500 2.500 5 4 5 9"/><path d="M9 20.500c.500-2 1.500-3 3-4 1.500 1 2.500 2 3 4z" fill="currentColor"/>',
  Gale: '<path d="M12 12C10 8 11 4 15 2c-.500 3 .500 5 2 6 0 2-2 4-5 4zM12 12c4-2 8-1 10 3-3-.500-5 .500-6 2-2 0-4-2-4-5zM12 12c2 4 1 8-3 10 .500-3-.500-5-2-6 0-2 2-4 5-4zM12 12c-4 2-8 1-10-3 3 .500 5-.500 6-2 2 0 4 2 4 5z" fill="currentColor" stroke-width="1"/>',
  Ruthless: '<path d="M21 3 9 12l3 3zM6 11l7 7M8.500 15.500 4 20" fill="currentColor"/>',
  Overloaded: '<path d="M14 1.500 4 13.500h6.500L9 22.500l11-13h-7z" fill="currentColor"/>',
  Destructive: '<path d="M5 3h14c0 6-2.500 10-7 10S5 9 5 3z" fill="currentColor"/><path d="M12 13v6M7 21h10"/>',
  Resolute: '<path fill-rule="evenodd" d="M2 7c4 0 7 1 10 2.500C15 8 18 7 22 7c.500 6-2 10-6 10-2 0-3-1.500-4-2.500-1 1-2 2.500-4 2.500-4 0-6.500-4-6-10zM6 11c1 2 3 2.500 4.500 1.800C9.500 11.300 8 10.800 6 11zM18 11c-2-.200-3.500.300-4.500 1.800 1.500.700 3.500.200 4.500-1.800z" fill="currentColor" stroke="none"/>',
  Sorcery: '<path d="M2 19c5-2.500 15-2.500 20 0" stroke-width="3"/><path d="M6 17C8 10 10 5 17 2.500c-1 2-.500 3.500 1 5-1.500 0-2 1-1.500 3l1.500 6.500z" fill="currentColor"/>',
};
const CTONE = { atk: '#ff9a86', crit: '#ff9a86', exec: '#ff9a86', hp: '#ffcb6b', def: '#ffcb6b', heal: '#9be8a4', haste: '#8bd8ff', energy: '#8bd8ff', ult: '#cbb6ff' };
const charmTone = t => CTONE[TYPES[t].split(' ')[0]];
const charmMark = (t, x, y, r) => `<image href="art/badge.webp" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/><g transform="translate(${x - r * .5} ${y - r * .5}) scale(${(r / 24).toFixed(3)})" fill="none" stroke="currentColor" color="${charmTone(t)}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${CMARK[t]}</g>`;
const charmIcon = (t, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${charmMark(t, 12, 12, 12)}</svg>`;

/* 顔の後ろの色。勢力ごとに1つ、P4だけ淡い虹色 */
const FBG = { セレスチアル: ['#fff6cf', '#e0b04a'], カタストロフ: ['#e6d4ff', '#7b4fc0'], ボイドビジター: ['#d6f6ff', '#3f8fb8'], ブライト: ['#e2efff', '#5b8fd6'], ヴェルディア: ['#e6f7cf', '#6aa548'], ババリア: ['#ffe5c9', '#d07a3e'], グレイブボーン: ['#d5f1e6', '#4f8f86'] };
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(FBG).map(([f, [a, b]], i) => `<radialGradient id="fb${i}" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('')}
  <linearGradient id="fbp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfeef7"/><stop offset=".3" stop-color="#e3d2ff"/><stop offset=".55" stop-color="#ffe1f1"/><stop offset=".8" stop-color="#fff1c9"/><stop offset="1" stop-color="#c9f0ea"/></linearGradient>
  <linearGradient id="kt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a2e" stop-opacity=".5"/><stop offset="1" stop-color="#2a1a2e" stop-opacity="0"/></linearGradient>
  <linearGradient id="kn" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#ffffff"/><stop offset="1" stop-color="#ffd98a"/></linearGradient></defs></svg>`);

const RANKNAME = { '-9': '', '-4': 'L+', '-3': 'M', '-2': 'M+', '-1': 'S', 0: 'S+', 1: 'P1', 2: 'P2', 3: 'P3', 4: 'P4' };
const RANKART = { '-4': 'l', '-3': 'm', '-2': 'mp', '-1': 's', 0: 'sp', 1: 'p1', 2: 'p2', 3: 'p3', 4: 'p4' };
/* 星。+5ごとに1つ増え、+25で6つ、精錬1〜3で金、精錬4で虹色になる */
function starRow(e) {
  if (e === null || e === undefined || e < 5) return '';
  const n = e >= 25 ? 6 : e / 5, a = e >= 29 ? 3 : e > 25 ? 2 : 1;
  return Array.from({ length: n }, (_, i) => `<image href="art/star${a}.webp" x="${50 + (i - (n - 1) / 2) * 14.500 - 9.500}" y="6" width="19" height="20"/>`).join('');
}
/* r は { k, e, c }。c はそろえたアクセサリの種類。ないときは、いつもの六角の印を出す。
   上から、星、顔、帯の順。顔の上には何も重ねない。帯は左からアクセサリ、勢力、ランク */
function card(h, r) {
  if (!r || !RANKART[r.k]) return medal(h, true);
  const p = piece(h === 'Twins' ? 'Elijah' : h), u = faceOf(h), fa = facOf(h), t = r.c && CMARK[r.c] ? r.c : '', plus = RANKNAME[r.k].endsWith('+'), fx = t ? 44.500 : 19, bg = Object.keys(FBG).indexOf(fa);
  return `<svg class="kc" viewBox="-12 -20 124 170" aria-hidden="true"><rect x="4" y="11" width="92" height="122" rx="6" fill="${r.k >= 4 ? 'url(#fbp)' : bg < 0 ? p.color : `url(#fb${bg})`}"/>
    ${u ? `<svg x="5" y="15" width="90" height="91" viewBox="0 0 90 91"><image href="${esc(u)}" width="90" height="103" preserveAspectRatio="xMidYMin slice"/></svg>` : `<g transform="translate(24 34) scale(2.150)" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">${SVGS[jobIcon(h)] || ''}</g>`}
    <image href="art/${RANKART[r.k]}.webp" x="-14" y="-22" width="128" height="178"/>${starRow(r.e)}
    ${FMARK[fa] ? `<image href="art/seal.webp" x="${fx - 11}" y="108" width="22" height="22"/><g transform="translate(${fx - 7.200} 111.800) scale(.600)" fill="currentColor" color="${FACTIONS[fa]}">${FMARK[fa]}</g>` : ''}
    ${t ? charmMark(t, 17, 119, 19) : ''}
    <text x="92" y="128" text-anchor="end" font-family="Georgia, 'Times New Roman', serif" font-size="${plus ? 23 : 26}" font-weight="700" font-style="italic" fill="url(#kn)">${RANKNAME[r.k]}</text></svg>`;
}
/* カードの読み上げ */
const cardNote = r => !r || r.k <= NONE ? '' : [RANKNAME[r.k], r.e === null ? '' : r.e > 25 ? L(`精錬${r.e - 25}`, `refine ${r.e - 25}`) : `+${r.e}`, r.c || ''].filter(Boolean).join(' ');
