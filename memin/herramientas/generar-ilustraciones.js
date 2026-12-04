// Genera las ilustraciones PROVISIONALES de productos, logotipos y banners (SVG).
// Reemplazables por fotografías oficiales con el mismo nombre de archivo (o cambiando la ruta en prototipo/js/data.js).
// Uso: node herramientas/generar-ilustraciones.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', 'recursos');
const W = (rel, svg) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, svg.trim() + '\n'); };

const BLUE = '#3D4498', CREAM = '#F5F1DB', PINK = '#EED7E9', NAVY = '#23285F';

// Marca de agua pequeña para que nunca se confunda con una foto oficial
const tagProv = (x = 300, y = 584) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="13" font-weight="700" fill="${NAVY}" opacity=".38" letter-spacing="2">IMAGEN PROVISIONAL</text>`;

function blob(color, seed = 0) {
  const shapes = [
    'M300 70c112 0 214 70 222 190 9 132-76 262-214 270C162 538 70 452 66 318 62 182 176 70 300 70z',
    'M316 66c128 10 216 104 208 230-8 140-96 236-226 238C166 536 72 438 76 300 80 160 186 56 316 66z',
    'M290 74c140-6 236 92 232 226-4 140-106 232-236 230-132-2-222-98-218-234 4-128 96-216 222-222z'
  ];
  return `<path d="${shapes[seed % 3]}" fill="${color}"/>`;
}

function pearls(kind, color, cx = 300, y0 = 456) {
  const pts = [[-62, 0], [-30, 6], [2, 0], [34, 6], [64, -2], [-46, -24], [-14, -20], [18, -24], [50, -22], [-28, -46], [6, -44], [38, -46]];
  return pts.map(([dx, dy]) => {
    const x = cx + dx, y = y0 + dy;
    if (kind === 'tapioca') return `<circle cx="${x}" cy="${y}" r="12" fill="#3B2418"/><circle cx="${x - 4}" cy="${y - 4}" r="3" fill="#fff" opacity=".35"/>`;
    if (kind === 'jelly') return `<rect x="${x - 10}" y="${y - 10}" width="20" height="20" rx="4" fill="${color}" opacity=".85"/>`;
    return `<circle cx="${x}" cy="${y}" r="12" fill="${color}"/><circle cx="${x - 4}" cy="${y - 4}" r="4" fill="#fff" opacity=".55"/>`;
  }).join('');
}

// Vaso de bubble tea: capas planas, perlas, tapa domo y bombilla ancha
function drink(o) {
  const { bg, top, bottom, pearl = 'tapioca', pearlColor = '#3B2418', foam, garnish, straw = BLUE, seed = 0 } = o;
  const cup = 'M196 196h208l-22 318a26 26 0 0 1-26 24H244a26 26 0 0 1-26-24z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img">
  <rect width="600" height="600" fill="${CREAM}"/>
  ${blob(bg, seed)}
  <defs><clipPath id="c"><path d="${cup}"/></clipPath></defs>
  <rect x="318" y="60" width="26" height="380" rx="8" fill="${straw}" transform="rotate(12 331 250)"/>
  <g clip-path="url(#c)">
    <rect x="180" y="190" width="240" height="360" fill="${top}"/>
    <path d="M180 360c40-18 80 14 120-2s80-20 120 0v190H180z" fill="${bottom}"/>
    ${foam ? `<rect x="180" y="196" width="240" height="56" fill="${foam}"/><path d="M180 252c30 10 60-8 90 4s60 10 90-2 40 6 60 0v8H180z" fill="${foam}"/>` : ''}
    ${pearls(pearl, pearlColor)}
    <rect x="214" y="200" width="16" height="300" rx="8" fill="#fff" opacity=".22"/>
  </g>
  <path d="${cup}" fill="none" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M184 196c0-58 52-92 116-92s116 34 116 92z" fill="#fff" opacity=".7" stroke="${NAVY}" stroke-width="6"/>
  <rect x="178" y="188" width="244" height="18" rx="9" fill="#fff" stroke="${NAVY}" stroke-width="6"/>
  ${garnish || ''}
  ${tagProv()}
</svg>`;
}

function mug(o) {
  const { bg, liquid, foam = '#F7EBDD', seed = 1 } = o;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img">
  <rect width="600" height="600" fill="${CREAM}"/>
  ${blob(bg, seed)}
  <path d="M250 150c-14-26 14-40 0-66M300 150c-14-26 14-40 0-66M350 150c-14-26 14-40 0-66" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"/>
  <path d="M400 260h28a46 46 0 0 1 0 92h-30" fill="none" stroke="${NAVY}" stroke-width="16"/>
  <path d="M180 200h240v200a80 80 0 0 1-80 80h-80a80 80 0 0 1-80-80z" fill="#fff" stroke="${NAVY}" stroke-width="6"/>
  <ellipse cx="300" cy="206" rx="112" ry="20" fill="${liquid}"/>
  <path d="M232 204c20-12 40 8 68-2s48-8 68 2" fill="none" stroke="${foam}" stroke-width="8" stroke-linecap="round"/>
  <rect x="190" y="300" width="220" height="40" fill="${liquid}" opacity=".9"/>
  <ellipse cx="300" cy="500" rx="150" ry="18" fill="${NAVY}" opacity=".12"/>
  ${tagProv()}
</svg>`;
}

function roll(o) {
  const { bg, dough = '#E9B872', swirl = '#9B5B2A', topping = '', seed = 2 } = o;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img">
  <rect width="600" height="600" fill="${CREAM}"/>
  ${blob(bg, seed)}
  <ellipse cx="300" cy="440" rx="200" ry="34" fill="#fff" stroke="${NAVY}" stroke-width="6"/>
  <circle cx="300" cy="320" r="140" fill="${dough}" stroke="${NAVY}" stroke-width="6"/>
  <path d="M300 320m-10 0a10 10 0 1 1 20 0 30 30 0 1 1-60 0 50 50 0 1 1 100 0 70 70 0 1 1-140 0 90 90 0 1 1 180 0 110 110 0 1 1-220 0" fill="none" stroke="${swirl}" stroke-width="14" stroke-linecap="round"/>
  ${topping}
  ${tagProv()}
</svg>`;
}

function mochi(o) {
  const { bg, colors, seed = 0 } = o;
  const pos = colors.length === 1 ? [[300, 330, 130]] : [[210, 360, 92], [390, 360, 92], [300, 250, 92], [300, 430, 0]].slice(0, colors.length);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img">
  <rect width="600" height="600" fill="${CREAM}"/>
  ${blob(bg, seed)}
  <ellipse cx="300" cy="470" rx="190" ry="26" fill="${NAVY}" opacity=".12"/>
  ${colors.map((c, i) => { const [x, y, r] = pos[i]; if (!r) return ''; return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .86}" fill="${c}" stroke="${NAVY}" stroke-width="6"/><ellipse cx="${x - r * .35}" cy="${y - r * .35}" rx="${r * .22}" ry="${r * .14}" fill="#fff" opacity=".6"/>`; }).join('')}
  ${tagProv()}
</svg>`;
}

function cake(o) {
  const { bg, base = '#C98B4E', body = '#FFF4D6', top = '#F6B93B', seed = 1 } = o;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img">
  <rect width="600" height="600" fill="${CREAM}"/>
  ${blob(bg, seed)}
  <ellipse cx="300" cy="460" rx="210" ry="30" fill="#fff" stroke="${NAVY}" stroke-width="6"/>
  <path d="M140 420V300l300-110v230z" fill="${body}" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M140 420v-30l300-20v50z" fill="${base}"/>
  <path d="M140 300l300-110v34L140 330z" fill="${top}" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M140 420V300l300-110v230z" fill="none" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"/>
  ${tagProv()}
</svg>`;
}

function brownie(o) {
  const { bg, seed = 2 } = o;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img">
  <rect width="600" height="600" fill="${CREAM}"/>
  ${blob(bg, seed)}
  <ellipse cx="300" cy="460" rx="210" ry="30" fill="#fff" stroke="${NAVY}" stroke-width="6"/>
  <rect x="160" y="300" width="280" height="140" rx="14" fill="#5A3420" stroke="${NAVY}" stroke-width="6"/>
  <path d="M170 312h260" stroke="#7A4A2E" stroke-width="12" stroke-linecap="round"/>
  <ellipse cx="300" cy="262" rx="92" ry="70" fill="#FFF6E6" stroke="${NAVY}" stroke-width="6"/>
  <path d="M236 250c20 30 48-8 70 18s44-8 58 6" fill="none" stroke="#5A3420" stroke-width="10" stroke-linecap="round"/>
  ${tagProv()}
</svg>`;
}

// Combo: miniaturas compuestas
function combo(o) {
  const { bg, cups, extra = 'roll', seed = 0 } = o;
  const miniCup = (x, top, bottom, s = 1) => `<g transform="translate(${x} ${130 + (1 - s) * 120}) scale(${s})">
    <path d="M0 60h120l-12 180a14 14 0 0 1-14 13H26a14 14 0 0 1-14-13z" fill="${top}" stroke="${NAVY}" stroke-width="5"/>
    <path d="M6 150c20-8 40 6 60-1s40-8 54 0l-10 88a14 14 0 0 1-14 13H26a14 14 0 0 1-14-13z" fill="${bottom}"/>
    <circle cx="36" cy="225" r="8" fill="#3B2418"/><circle cx="60" cy="230" r="8" fill="#3B2418"/><circle cx="84" cy="225" r="8" fill="#3B2418"/>
    <path d="M2 60c0-34 26-54 58-54s58 20 58 54z" fill="#fff" opacity=".8" stroke="${NAVY}" stroke-width="5"/>
    <rect x="68" y="-40" width="14" height="110" rx="5" fill="${BLUE}" transform="rotate(10 75 15)"/>
  </g>`;
  const n = cups.length;
  const span = n === 4 ? 104 : 150;
  const start = 300 - ((n - 1) * span) / 2 - 60;
  const extraSvg = extra === 'mochi'
    ? `<ellipse cx="450" cy="440" rx="62" ry="54" fill="#F6A6C1" stroke="${NAVY}" stroke-width="6"/>`
    : extra === 'roll2'
      ? `<circle cx="160" cy="450" r="56" fill="#E9B872" stroke="${NAVY}" stroke-width="6"/><circle cx="440" cy="450" r="56" fill="#E9B872" stroke="${NAVY}" stroke-width="6"/><path d="M160 450m-6 0a6 6 0 1 1 12 0 18 18 0 1 1-36 0 30 30 0 1 1 60 0" fill="none" stroke="#5A3420" stroke-width="8"/><path d="M440 450m-6 0a6 6 0 1 1 12 0 18 18 0 1 1-36 0 30 30 0 1 1 60 0" fill="none" stroke="#9B5B2A" stroke-width="8"/>`
      : `<circle cx="450" cy="440" r="64" fill="#E9B872" stroke="${NAVY}" stroke-width="6"/><path d="M450 440m-8 0a8 8 0 1 1 16 0 24 24 0 1 1-48 0 40 40 0 1 1 80 0" fill="none" stroke="#5A3420" stroke-width="10"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img">
  <rect width="600" height="600" fill="${CREAM}"/>
  ${blob(bg, seed)}
  ${cups.map((c, i) => miniCup(start + i * span, c[0], c[1], n === 4 ? .85 : 1)).join('')}
  ${extraSvg}
  ${tagProv()}
</svg>`;
}

const fruitSlices = (color, seeds = '#2b2b2b') => `<circle cx="430" cy="196" r="44" fill="${color}" stroke="${NAVY}" stroke-width="6"/><circle cx="430" cy="196" r="28" fill="#fff" opacity=".35"/><circle cx="420" cy="190" r="4" fill="${seeds}"/><circle cx="440" cy="200" r="4" fill="${seeds}"/><circle cx="428" cy="208" r="4" fill="${seeds}"/>`;
const star = (x, y, r, c = '#FFE27A') => `<path d="M${x} ${y - r}l${r * .3} ${r * .7} ${r * .7} ${r * .3}-${r * .7} ${r * .3}-${r * .3} ${r * .7}-${r * .3}-${r * .7}-${r * .7}-${r * .3} ${r * .7}-${r * .3}z" fill="${c}"/>`;

const P = {
  'bt-maracuya': drink({ bg: '#FCE3A6', top: '#FBE08A', bottom: '#F6B93B', pearl: 'pop', pearlColor: '#F39C12', garnish: fruitSlices('#F6C34A') }),
  'bt-fresa': drink({ bg: PINK, top: '#F9C6D3', bottom: '#F28BA8', pearl: 'pop', pearlColor: '#E8436B', garnish: fruitSlices('#F25C7A', '#FFE7A0'), seed: 1 }),
  'bt-taro': drink({ bg: '#DCD3F2', top: '#D6C8F0', bottom: '#B9A2E0', seed: 2 }),
  'bt-brown-sugar': drink({ bg: '#F1DCC4', top: '#FFF7EC', bottom: '#B77B4A', seed: 0 }),
  'ft-mango-pitahaya': drink({ bg: '#FFD9B0', top: '#E84393', bottom: '#FFB347', pearl: 'pop', pearlColor: '#FFD166', garnish: fruitSlices('#E84393', '#2b2b2b'), seed: 1 }),
  'ft-durazno': drink({ bg: '#FFE0C7', top: '#FFE1C2', bottom: '#FFB27D', pearl: 'jelly', pearlColor: '#FF8C5A', seed: 2 }),
  'ft-lychee': drink({ bg: '#F7E6EC', top: '#FBF1F4', bottom: '#F4C9D6', pearl: 'jelly', pearlColor: '#F7A8C0', garnish: fruitSlices('#FFF1F4', '#7a4a3a'), seed: 0 }),
  'mt-clasico': drink({ bg: '#EED9BF', top: '#E8D0B0', bottom: '#C9A27A', seed: 1 }),
  'mt-matcha': drink({ bg: '#DDEBC8', top: '#F4F7EC', bottom: '#8DB46A', seed: 2 }),
  'mt-thai': drink({ bg: '#FFDDBB', top: '#FBD6B0', bottom: '#F0A35E', seed: 0 }),
  'es-galaxia': drink({ bg: '#CFD2F2', top: '#B57EDC', bottom: BLUE, pearl: 'pop', pearlColor: '#9BE7FF', straw: '#B8478F', garnish: star(150, 150, 26) + star(470, 120, 18) + star(460, 300, 14), seed: 1 }),
  'es-cheese-uva': drink({ bg: '#E4D3EE', top: '#9B59B6', bottom: '#6C3483', foam: '#FFF8E7', pearl: 'jelly', pearlColor: '#C39BD3', seed: 2 }),
  'es-yogurt-frutilla': drink({ bg: PINK, top: '#FFE4EC', bottom: '#F7A1B8', pearl: 'pop', pearlColor: '#E8436B', foam: '#FFFFFF', seed: 0 }),
  'hc-milk-tea': mug({ bg: '#EED9BF', liquid: '#C9A27A' }),
  'hc-taro': mug({ bg: '#DCD3F2', liquid: '#A98BD6', seed: 2 }),
  'hc-matcha-latte': mug({ bg: '#DDEBC8', liquid: '#8DB46A', seed: 0 }),
  'rl-oreo': roll({ bg: '#DADCEF', swirl: '#2D2A2A', topping: '<circle cx="240" cy="250" r="10" fill="#2D2A2A"/><circle cx="350" cy="230" r="8" fill="#2D2A2A"/><circle cx="380" cy="340" r="10" fill="#2D2A2A"/><circle cx="230" cy="380" r="8" fill="#2D2A2A"/><path d="M200 230c40 20 70-12 100 6s70-10 100 8" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>' }),
  'rl-canela': roll({ bg: '#F3DFC6', seed: 1, topping: '<path d="M196 260c40 20 70-12 100 6s70-10 110 8" fill="none" stroke="#FFF8EC" stroke-width="12" stroke-linecap="round"/>' }),
  'rl-nutella': roll({ bg: '#EAD7C7', swirl: '#5A3420', seed: 0, topping: '<path d="M196 250c40 24 70-12 100 6s70-10 110 8" fill="none" stroke="#5A3420" stroke-width="16" stroke-linecap="round"/>' }),
  'mc-fresa': mochi({ bg: PINK, colors: ['#F6A6C1'] }),
  'mc-matcha': mochi({ bg: '#DDEBC8', colors: ['#B5D39A'], seed: 1 }),
  'mc-mango': mochi({ bg: '#FFE6B0', colors: ['#FFD166'], seed: 2 }),
  'mc-box': mochi({ bg: '#E9E2F5', colors: ['#F6A6C1', '#B5D39A', '#FFD166'], seed: 0 }),
  'ps-cheesecake-maracuya': cake({ bg: '#FCE3A6' }),
  'ps-brownie': brownie({ bg: '#EAD7C7' }),
  'cb-duo': combo({ bg: '#DADCEF', cups: [['#FBE08A', '#F6B93B'], ['#F9C6D3', '#F28BA8']], extra: 'roll' }),
  'cb-antojo': combo({ bg: PINK, cups: [['#D6C8F0', '#B9A2E0']], extra: 'mochi', seed: 1 }),
  'cb-amigos': combo({ bg: '#FFE0C7', cups: [['#FBE08A', '#F6B93B'], ['#F9C6D3', '#F28BA8'], ['#D6C8F0', '#B9A2E0'], ['#E8D0B0', '#C9A27A']], extra: 'roll2', seed: 2 })
};
for (const [id, svg] of Object.entries(P)) W(`productos/${id}.svg`, svg);

// Categorías (íconos ilustrados pequeños)
const catIcon = (inner, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="${bg}"/>${inner}</svg>`;
const cupMini = (top, bottom, pearl = '#3B2418') => `<path d="M38 40h44l-5 54a6 6 0 0 1-6 5H49a6 6 0 0 1-6-5z" fill="${top}" stroke="${NAVY}" stroke-width="3"/><path d="M40 70c10-4 18 3 26-1s12-3 15 0l-3 25a6 6 0 0 1-6 5H49a6 6 0 0 1-6-5z" fill="${bottom}"/><circle cx="52" cy="92" r="4" fill="${pearl}"/><circle cx="62" cy="94" r="4" fill="${pearl}"/><circle cx="70" cy="91" r="4" fill="${pearl}"/><path d="M36 40c0-14 10-22 24-22s24 8 24 22z" fill="#fff" stroke="${NAVY}" stroke-width="3"/><rect x="62" y="6" width="7" height="40" rx="3" fill="${BLUE}" transform="rotate(10 65 26)"/>`;
const CATS = {
  'bubble-tea': catIcon(cupMini('#FBE08A', '#F6B93B', '#F39C12'), '#FCE3A6'),
  'fruit-tea': catIcon(cupMini('#E84393', '#FFB347', '#FFD166'), '#FFD9B0'),
  'milk-tea': catIcon(cupMini('#E8D0B0', '#C9A27A'), '#EED9BF'),
  'especiales': catIcon(cupMini('#B57EDC', BLUE, '#9BE7FF'), '#CFD2F2'),
  'calientes': catIcon(`<path d="M34 46h48v30a18 18 0 0 1-18 18H52a18 18 0 0 1-18-18z" fill="#fff" stroke="${NAVY}" stroke-width="3"/><path d="M82 54h6a10 10 0 0 1 0 20h-6" fill="none" stroke="${NAVY}" stroke-width="4"/><ellipse cx="58" cy="48" rx="22" ry="5" fill="#C9A27A"/><path d="M48 38c-4-6 4-10 0-16M60 38c-4-6 4-10 0-16M72 38c-4-6 4-10 0-16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`, '#EED9BF'),
  'rolls': catIcon(`<circle cx="60" cy="62" r="30" fill="#E9B872" stroke="${NAVY}" stroke-width="3"/><path d="M60 62m-3 0a3 3 0 1 1 6 0 9 9 0 1 1-18 0 15 15 0 1 1 30 0 21 21 0 1 1-42 0" fill="none" stroke="#9B5B2A" stroke-width="4" stroke-linecap="round"/>`, '#F3DFC6'),
  'mochis': catIcon(`<ellipse cx="60" cy="66" rx="30" ry="26" fill="#F6A6C1" stroke="${NAVY}" stroke-width="3"/><ellipse cx="50" cy="56" rx="7" ry="4" fill="#fff" opacity=".6"/>`, PINK),
  'postres': catIcon(`<path d="M28 86V64l64-22v44z" fill="#FFF4D6" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><path d="M28 64l64-22v8L28 72z" fill="#F6B93B"/>`, '#FCE3A6'),
  'combos': catIcon(`<g transform="translate(-14 4) scale(.8)">${cupMini('#FBE08A', '#F6B93B')}</g><g transform="translate(36 4) scale(.8)">${cupMini('#F9C6D3', '#F28BA8')}</g>`, '#DADCEF'),
  'promociones': catIcon(`<path d="M30 52l30-26 30 26v34a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6z" fill="#fff" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><text x="60" y="80" text-anchor="middle" font-family="Fredoka, Arial" font-weight="700" font-size="22" fill="#B8478F">%</text>`, '#F4D9EA')
};
for (const [id, svg] of Object.entries(CATS)) W(`productos/categorias/${id}.svg`, svg);

// Logotipos provisionales
W('logos/memin-provisional.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 120" role="img" aria-label="MEMIN (logotipo provisional)">
  <title>MEMIN — logotipo provisional, reemplazar por el oficial</title>
  <g transform="translate(8 8)">
    <path d="M22 34h60l-7 68a8 8 0 0 1-8 7H37a8 8 0 0 1-8-7z" fill="${PINK}" stroke="${BLUE}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M18 34c0-18 14-28 34-28s34 10 34 28z" fill="#fff" stroke="${BLUE}" stroke-width="5"/>
    <circle cx="40" cy="64" r="6" fill="${BLUE}"/><circle cx="64" cy="64" r="6" fill="${BLUE}"/>
    <path d="M44 82c6 5 12 5 18 0" fill="none" stroke="${BLUE}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="44" cy="98" r="4" fill="${BLUE}"/><circle cx="56" cy="100" r="4" fill="${BLUE}"/><circle cx="66" cy="97" r="4" fill="${BLUE}"/>
    <path d="M38 8L30-2M66 8l8-10" stroke="${BLUE}" stroke-width="4" stroke-linecap="round"/><circle cx="29" cy="-3" r="4" fill="${BLUE}"/><circle cx="75" cy="-3" r="4" fill="${BLUE}"/>
  </g>
  <text x="118" y="84" font-family="Fredoka, 'Arial Rounded MT Bold', Arial, sans-serif" font-weight="700" font-size="66" fill="${BLUE}" letter-spacing="1">memin</text>
</svg>`);
W('logos/memin-isotipo.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="MEMIN (isotipo provisional)">
  <rect width="120" height="120" rx="28" fill="${BLUE}"/>
  <g transform="translate(8 14)">
    <path d="M22 34h60l-7 58a8 8 0 0 1-8 7H37a8 8 0 0 1-8-7z" fill="${PINK}" stroke="${CREAM}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M18 34c0-18 14-26 34-26s34 8 34 26z" fill="${CREAM}"/>
    <circle cx="40" cy="60" r="6" fill="${BLUE}"/><circle cx="64" cy="60" r="6" fill="${BLUE}"/>
    <path d="M44 76c6 5 12 5 18 0" fill="none" stroke="${BLUE}" stroke-width="4" stroke-linecap="round"/>
    <path d="M38 10L32 2M66 10l6-8" stroke="${CREAM}" stroke-width="4" stroke-linecap="round"/><circle cx="31" cy="1" r="4" fill="${CREAM}"/><circle cx="73" cy="1" r="4" fill="${CREAM}"/>
  </g>
</svg>`);
W('logos/memin-blanco.svg', fs.readFileSync(path.join(ROOT, 'logos/memin-provisional.svg'), 'utf8').replaceAll(BLUE, CREAM).replace(`fill="${PINK}"`, `fill="${PINK}"`));
W('logos/amicornios-provisional.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 96" role="img" aria-label="AMICORNIOS (marca provisional)">
  <title>AMICORNIOS — marca tipográfica provisional</title>
  <rect x="4" y="8" width="80" height="80" rx="18" fill="#111827"/>
  <path d="M26 72 44 22l18 50" fill="none" stroke="#E9C46A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M33 56h22" stroke="#E9C46A" stroke-width="7" stroke-linecap="round"/>
  <path d="M58 18l10-8-1 12" fill="#8ECAE6"/>
  <text x="102" y="58" font-family="Inter, Arial, sans-serif" font-weight="700" font-size="38" fill="#111827" letter-spacing="3">AMICORNIOS</text>
  <text x="104" y="82" font-family="Inter, Arial, sans-serif" font-weight="500" font-size="14" fill="#6B7280" letter-spacing="4">SOFTWARE A MEDIDA</text>
</svg>`);
W('logos/favicon.svg', fs.readFileSync(path.join(ROOT, 'logos/memin-isotipo.svg'), 'utf8'));

// Banners (fondos ilustrados; el texto va en HTML para que sea editable y accesible)
const embed = (svg, tf, k) => svg.trim()
  .replace(/^<svg[^>]*>/, `<g transform="${tf}">`).replace(/<\/svg>$/, '</g>')
  .replace(/<rect width="600" height="600" fill="[^"]+"\/>/, '')
  .replace(/<text[^>]*>IMAGEN PROVISIONAL<\/text>/, '')
  .replace('id="c"', `id="c${k}"`).replace('url(#c)', `url(#c${k})`);
W('banners/hero.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="Ilustración provisional de bubble teas">
  ${embed(P['es-galaxia'], 'translate(160 20) scale(.62)', 1)}
  ${embed(P['bt-fresa'], 'translate(-10 200) scale(.62)', 2)}
  ${embed(P['bt-maracuya'], 'translate(240 220) scale(.62)', 3)}
  ${tagProv(300, 594)}
</svg>`);
console.log('Ilustraciones generadas en', ROOT);
