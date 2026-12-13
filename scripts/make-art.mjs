// Draws the flat product illustrations into public/images. Run with: node scripts/make-art.mjs
// The output is committed, so the site never depends on this script at runtime.
import { mkdirSync, writeFileSync } from 'node:fs';

const out = new URL('../public/images/', import.meta.url);
mkdirSync(out, { recursive: true });

const C = {
  crust: '#C98A3C', crustDark: '#9A5F22', crustLight: '#E8B66B', crumb: '#F3DDB0',
  choc: '#4A2C1D', chocLight: '#6B4028', rasp: '#B3264A', pist: '#5E7F4E', butter: '#F2C14E',
  cream: '#FFF8EA', espresso: '#2B1D16', rye: '#6E4A2E', ryeDark: '#4E321D', lemon: '#F6D860', icing: '#FFFDF7', carrot: '#E0862F',
};

const frame = (bg, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img">\n<rect width="400" height="300" fill="${bg}"/>\n<ellipse cx="200" cy="246" rx="140" ry="16" fill="${C.espresso}" opacity="0.12"/>\n${body}\n</svg>\n`;

const dots = (points, r, fill) => points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');

const croissant = (extra = '') => `
<path d="M70 190 C80 110 150 70 200 70 C250 70 320 110 330 190 C300 170 280 215 250 200 C230 190 215 225 200 225 C185 225 170 190 150 200 C120 215 100 170 70 190 Z" fill="${C.crust}"/>
<path d="M150 200 C150 140 175 95 200 72 C225 95 250 140 250 200 C230 190 215 225 200 225 C185 225 170 190 150 200 Z" fill="${C.crustLight}"/>
<path d="M112 186 C116 140 140 105 168 86 M288 186 C284 140 260 105 232 86 M176 200 C178 150 190 110 200 92 M224 200 C222 150 210 110 200 92" stroke="${C.crustDark}" stroke-width="5" fill="none" stroke-linecap="round"/>${extra}`;

const painAuChocolat = `
<rect x="90" y="110" width="220" height="120" rx="34" fill="${C.crust}"/>
<path d="M120 112 V228 M160 110 V230 M200 110 V230 M240 110 V230 M280 112 V228" stroke="${C.crustDark}" stroke-width="5" stroke-linecap="round"/>
<rect x="96" y="150" width="26" height="14" rx="7" fill="${C.choc}"/><rect x="96" y="178" width="26" height="14" rx="7" fill="${C.choc}"/>
<rect x="278" y="150" width="26" height="14" rx="7" fill="${C.choc}"/><rect x="278" y="178" width="26" height="14" rx="7" fill="${C.choc}"/>`;

const knot = `
<circle cx="200" cy="155" r="88" fill="${C.crust}"/>
<path d="M200 155 m-60 0 a60 60 0 1 1 120 0 a44 44 0 1 1 -88 0 a28 28 0 1 1 56 0 a14 14 0 1 1 -28 0" fill="none" stroke="${C.rye}" stroke-width="10" stroke-linecap="round"/>
${dots([[150, 105], [235, 95], [262, 150], [240, 215], [165, 222], [130, 165], [200, 130], [215, 190]], 5, C.icing)}`;

const danish = `
<rect x="110" y="70" width="180" height="170" rx="22" fill="${C.crust}" transform="rotate(8 200 155)"/>
<rect x="128" y="88" width="144" height="134" rx="14" fill="${C.crustLight}" transform="rotate(8 200 155)"/>
<circle cx="200" cy="155" r="48" fill="${C.lemon}"/>
${dots([[182, 142], [214, 140], [198, 166], [224, 168], [178, 170]], 13, C.rasp)}`;

const boule = (fill, dark, light) => `
<ellipse cx="200" cy="165" rx="130" ry="78" fill="${fill}"/>
<ellipse cx="200" cy="150" rx="112" ry="56" fill="${light}" opacity="0.35"/>
<path d="M130 140 C160 120 190 170 215 150 M165 120 C195 100 225 150 250 130 M200 175 C225 160 250 195 275 178" stroke="${dark}" stroke-width="7" fill="none" stroke-linecap="round"/>`;

const tinLoaf = (fill, dark, seeds) => `
<path d="M95 150 C95 70 305 70 305 150 L300 225 C300 232 292 238 284 238 H116 C108 238 100 232 100 225 Z" fill="${fill}"/>
<path d="M95 150 C95 70 305 70 305 150 C260 165 140 165 95 150 Z" fill="${dark}" opacity="0.55"/>
${seeds}`;

const focaccia = `
<rect x="70" y="105" width="260" height="125" rx="26" fill="${C.crustLight}"/>
<rect x="70" y="105" width="260" height="40" rx="20" fill="${C.crust}" opacity="0.6"/>
${dots([[115, 150], [170, 135], [230, 150], [285, 138], [140, 195], [200, 185], [260, 200]], 12, C.pist)}
${dots([[115, 150], [170, 135], [230, 150], [285, 138], [140, 195], [200, 185], [260, 200]], 4, C.espresso)}
<path d="M95 175 l14 -8 M215 215 l14 -8 M300 172 l14 -8 M160 165 l14 -8" stroke="${C.pist}" stroke-width="5" stroke-linecap="round"/>`;

const cake = (sponge, icing, topping) => `
<rect x="95" y="120" width="210" height="112" rx="10" fill="${sponge}"/>
<rect x="95" y="150" width="210" height="12" fill="${icing}"/><rect x="95" y="190" width="210" height="12" fill="${icing}"/>
<ellipse cx="200" cy="120" rx="105" ry="26" fill="${icing}"/>
<path d="M95 120 v22 c14 14 28 14 42 0 c14 14 28 14 42 0 c14 14 28 14 42 0 c14 14 28 14 42 0 c14 14 28 14 42 0 v-22 Z" fill="${icing}"/>
${topping}`;

const brownie = `
<rect x="105" y="95" width="190" height="140" rx="12" fill="${C.choc}"/>
<rect x="105" y="95" width="190" height="34" rx="12" fill="${C.chocLight}"/>
<path d="M130 150 l30 14 l-12 22 l36 10 M225 140 l24 24 l-26 18 l34 22" stroke="${C.chocLight}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

const cookie = `
<circle cx="200" cy="155" r="92" fill="${C.crustLight}"/>
<circle cx="200" cy="155" r="92" fill="none" stroke="${C.crust}" stroke-width="8"/>
${dots([[160, 120], [228, 112], [250, 170], [200, 160], [165, 195], [225, 215], [140, 160]], 10, C.choc)}
${dots([[190, 105], [255, 138], [180, 225], [130, 190]], 5, C.crust)}`;

const shortbread = [0, 1, 2]
  .map((i) => {
    const x = 105 + i * 68;
    return `<rect x="${x}" y="80" width="54" height="160" rx="8" fill="${C.crumb}" stroke="${C.crustLight}" stroke-width="5"/>${dots(
      [[x + 17, 110], [x + 37, 110], [x + 17, 145], [x + 37, 145], [x + 17, 180], [x + 37, 180], [x + 17, 215], [x + 37, 215]], 4, C.crust)}`;
  })
  .join('');

const art = {
  'butter-croissant': frame('#FBE9C7', croissant()),
  'pain-au-chocolat': frame('#F6DFD3', painAuChocolat),
  'almond-croissant': frame('#EFE6CF', croissant(dots([[150, 150], [185, 120], [225, 125], [255, 155], [200, 165], [120, 172], [282, 172]], 9, C.cream))),
  'cinnamon-knot': frame('#F7DCC9', knot),
  'raspberry-danish': frame('#FBDDE3', danish),
  'country-sourdough': frame('#EADFCB', boule(C.crust, C.cream, C.crustLight)),
  'seeded-rye': frame('#E6DCCF', tinLoaf(C.rye, C.ryeDark, dots([[130, 120], [165, 105], [200, 112], [240, 104], [272, 122], [150, 138], [225, 136], [185, 130]], 5, C.crumb))),
  'olive-focaccia': frame('#E3EBD8', focaccia),
  'brioche-loaf': frame('#FCEBC0', tinLoaf(C.butter, C.crust, `<path d="M150 100 V150 M200 92 V155 M250 100 V150" stroke="${C.crustDark}" stroke-width="5" stroke-linecap="round" opacity="0.6"/>`)),
  'gluten-free-oat-loaf': frame('#E8E4D2', tinLoaf(C.crustLight, C.crust, dots([[135, 122], [170, 104], [205, 114], [245, 104], [270, 124], [155, 140], [230, 138]], 7, C.cream))),
  'lemon-drizzle-cake': frame('#FBF1C4', cake(C.lemon, C.icing, `<circle cx="200" cy="112" r="20" fill="${C.lemon}" stroke="${C.butter}" stroke-width="5"/><path d="M200 94 V130 M182 112 H218" stroke="${C.butter}" stroke-width="3"/>`)),
  'chocolate-celebration-cake': frame('#F1D9DE', cake(C.choc, C.chocLight, `${dots([[150, 110], [200, 104], [250, 110]], 11, C.rasp)}<rect x="197" y="60" width="6" height="40" fill="${C.butter}"/><path d="M200 44 c8 10 4 18 0 18 c-4 0 -8 -8 0 -18 Z" fill="${C.carrot}"/>`)),
  'carrot-walnut-cake': frame('#F8E2C8', cake(C.carrot, C.icing, dots([[155, 112], [200, 106], [245, 112]], 10, C.rye))),
  'vegan-chocolate-brownie': frame('#E2EAD9', brownie),
  'oat-raisin-cookie': frame('#F4E3C5', cookie),
  'almond-shortbread': frame('#F3EBDD', shortbread),
};

for (const [slug, svg] of Object.entries(art)) writeFileSync(new URL(`${slug}.svg`, out), svg);
console.log(`Drew ${Object.keys(art).length} illustrations.`);
