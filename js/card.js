/* 育成を重ねた英雄のカード。枠がランク、上の星が武器、左の丸がアクセサリ、右下の文字がランク。
   枠、星、記号の絵は、どれもこのアプリのために描いたもの。 */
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
const charmMark = (t, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1c1a3c" stroke="url(#kp)" stroke-width="${r * .16}"/><g transform="translate(${x - r * .66} ${y - r * .66}) scale(${(r * .055).toFixed(3)})" fill="none" stroke="currentColor" color="${charmTone(t)}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${CMARK[t]}</g>`;
const charmIcon = (t, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${charmMark(t, 12, 12, 11)}</svg>`;

/* 色の並び。1度だけページに置き、どのカードからも使う */
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="kp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8ff0f5"/><stop offset=".35" stop-color="#c9a8ff"/><stop offset=".65" stop-color="#ffb3e0"/><stop offset="1" stop-color="#fff0a0"/></linearGradient>
  <linearGradient id="kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd76a"/><stop offset="1" stop-color="#f08a24"/></linearGradient>
  <linearGradient id="kf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c25a16"/><stop offset=".5" stop-color="#ef8f2a"/><stop offset="1" stop-color="#a8430f"/></linearGradient>
  <linearGradient id="ks" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0a04a"/><stop offset="1" stop-color="#a8621c"/></linearGradient>
  <linearGradient id="kv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef4fb"/><stop offset="1" stop-color="#8ea4c2"/></linearGradient>
  <linearGradient id="kr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dd6a5a"/><stop offset="1" stop-color="#8a2b33"/></linearGradient>
  <linearGradient id="kl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d27a"/><stop offset="1" stop-color="#b98a1e"/></linearGradient>
  <linearGradient id="kd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1310" stop-opacity="0"/><stop offset="1" stop-color="#1b1310" stop-opacity=".72"/></linearGradient></defs></svg>`);

const RANKNAME = { '-9': '', '-4': 'L+', '-3': 'M', '-2': 'M+', '-1': 'S', 0: 'S+', 1: 'P1', 2: 'P2', 3: 'P3', 4: 'P4' };
const star = (x, y, r) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 5 * i - Math.PI / 2, q = i % 2 ? r * .46 : r; return (x + q * Math.cos(a)).toFixed(1) + ',' + (y + q * Math.sin(a)).toFixed(1); }).join(' ');
/* 星。+5ごとに1つ増え、+25で6つ、精錬1〜3で金、精錬4で虹色になる */
function starRow(e) {
  if (e === null || e === undefined || e < 5) return '';
  const n = e >= 25 ? 6 : e / 5, fill = e >= 29 ? 'url(#kp)' : e > 25 ? 'url(#kg)' : '#e4f8ff', line = e >= 29 ? '#7a4fa8' : e > 25 ? '#8a3f0c' : '#3f7ea8';
  return Array.from({ length: n }, (_, i) => `<polygon points="${star(50 + (i - (n - 1) / 2) * 15, 14, 9.500)}" fill="${fill}" stroke="${line}" stroke-width="1.600" stroke-linejoin="round"/>${e >= 29 ? `<circle cx="${50 + (i - (n - 1) / 2) * 15}" cy="14.500" r="2.200" fill="#fff3a8"/>` : ''}`).join('');
}
const wing = f => `<g${f ? ' transform="matrix(-1 0 0 1 100 0)"' : ''}><path d="M44-2C34-9 12-10-8-13c1 8 5 11 9 13-4 0-7-1-9-2 2 8 6 11 11 12-3 1-6 1-8 0 2 6 6 9 11 9 4-10 18-14 38-13z" fill="#fff" stroke="#7d93b4" stroke-width="2" stroke-linejoin="round"/><path d="M3 34c-9 10-6 20 0 27 5-9 6-18 0-27z" fill="url(#kf)" stroke="#8a3f0c" stroke-width="1.200"/><path d="M48 138c-20 1-46 2-54-14-3-7-1-14 4-20 0 12 6 18 20 20 12 2 22 4 30 14z" fill="#fff" stroke="#7d93b4" stroke-width="2" stroke-linejoin="round"/></g>`;
const jewel = (x, y, r) => `<path d="M${x} ${y - r}l${r * .72} ${r}-${r * .72} ${r}-${r * .72}-${r}z" fill="#ffe27a" stroke="#8a3f0c" stroke-width="1.600" stroke-linejoin="round"/>`;
function frame(k) {
  const paint = k >= 4 ? 'url(#kf)' : k >= 0 ? 'url(#ks)' : k === -1 ? 'url(#kv)' : k >= -3 ? 'url(#kr)' : k === -4 ? 'url(#kl)' : '#9a9086', dark = k >= 0 ? '#6d3a10' : k === -1 ? '#5a6d88' : k >= -3 ? '#571a20' : k === -4 ? '#7c5a10' : '#6f675f';
  const box = `<rect x="4" y="4" width="92" height="126" rx="${k >= 0 ? 10 : 6}" fill="none" stroke="${dark}" stroke-width="9"/><rect x="4" y="4" width="92" height="126" rx="${k >= 0 ? 10 : 6}" fill="none" stroke="${paint}" stroke-width="6"/>`;
  if (k >= 4) return `${box}${wing(0)}${wing(1)}<path d="M50-16l5 9 9-5-3 13H39l-3-13 9 5z" fill="url(#kg)" stroke="#8a3f0c" stroke-width="1.800" stroke-linejoin="round"/>${jewel(50, 136, 8)}`;
  if (k > 0) return `${box}${Array.from({ length: k }, (_, i) => jewel(50 + (i - (k - 1) / 2) * 17, 1, 9)).join('')}${jewel(50, 132, 6)}`;
  if (k === -2) return `${box}${jewel(4, 4, 8)}${jewel(96, 4, 8)}`;
  return box;
}
/* r は { k, e, c }。c はそろえたアクセサリの種類。ないときは、いつもの六角の印を出す */
function card(h, r) {
  if (!r || r.k <= NONE) return medal(h, true);
  const p = piece(h === 'Twins' ? 'Elijah' : h), u = faceOf(h), fa = facOf(h), t = r.c;
  return `<svg class="kc" viewBox="-10 -18 120 164" aria-hidden="true"><rect x="5" y="5" width="90" height="124" rx="8" fill="${p.color}"/>
    ${u ? `<svg x="7" y="7" width="86" height="120" viewBox="0 0 86 120"><image href="${esc(u)}" x="-9.500" width="105" height="120" preserveAspectRatio="xMidYMid slice"/></svg>` : `<g transform="translate(22 32) scale(2.350)" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">${SVGS[jobIcon(h)] || ''}</g>`}
    <rect x="7" y="88" width="86" height="39" fill="url(#kd)"/>${frame(r.k)}${starRow(r.e)}
    ${FMARK[fa] ? `<circle cx="18" cy="116" r="11.500" fill="#fffdf8" stroke="#6d5a49" stroke-width="1.200"/><g transform="translate(9.500 107.500) scale(.710)" fill="currentColor" color="${FACTIONS[fa]}">${FMARK[fa]}</g>` : ''}
    ${t && CMARK[t] ? charmMark(t, 18, 84, 18) : ''}
    <text x="91" y="124" text-anchor="end" font-family="Georgia, 'Times New Roman', serif" font-size="30" font-weight="700" font-style="italic" fill="#fffdf6" stroke="#241a14" stroke-width="5.500" paint-order="stroke" stroke-linejoin="round">${RANKNAME[r.k]}</text></svg>`;
}
/* カードの読み上げ */
const cardNote = r => !r || r.k <= NONE ? '' : [RANKNAME[r.k], r.e === null ? '' : r.e > 25 ? L(`精錬${r.e - 25}`, `refine ${r.e - 25}`) : `+${r.e}`, r.c || ''].filter(Boolean).join(' ');
