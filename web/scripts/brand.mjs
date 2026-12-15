// Shared vector geometry for the GarunYaan lockup, mobile and browser icons.
// Run with node scripts/brand.mjs from web/.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const images = new URL('../public/images/', import.meta.url);
const res = new URL('../../mobile/android/src/main/res/', import.meta.url);
const wing = `
  <path fill="url(#plume)" d="M0 20Q46 62 150 111L165 118Q180 148 198 147Q208 147 210 135L215 101L229 75V118L216 152L229 205V332L213 315L222 255L207 308L193 293L211 241L187 287L175 271Q208 230 203 221Q197 199 155 209L173 194Q124 225 95 197L165 178L100 184Q75 185 51 154L148 161L69 146Q33 141 17 94L136 136L53 98Q8 82 0 20Z"/>
  <path fill="url(#sun)" d="M87 68Q103 83 150 105Q159 109 163 116Q173 139 196 161Q220 181 221 243Q216 195 192 173Q165 151 155 122Q106 98 87 68Z"/>
  <path fill="url(#sun)" d="M229 75L212 123L204 120Q215 94 229 75ZM144 130Q157 172 198 191Q160 166 144 130ZM145 221L156 218Q164 239 178 252Q157 242 145 221Z"/>
  <path fill="url(#sky)" d="M0 20Q45 61 151 112L120 97Q20 69 0 20ZM17 94L135 135L143 148Q45 123 17 94ZM51 154L149 160L158 168Q78 176 51 154ZM95 197L165 178L174 183Q123 208 95 197Z"/>
  <path fill="#71ecff" opacity=".7" d="M26 52Q54 78 113 103Q50 70 26 52Z"/>
  <path fill="url(#sky)" d="M151 96Q171 75 197 44L163 102ZM196 74L229 0V50Z"/>
`;
const lettering = `
  <path d="M91 16L77 30C50 5 21 24 21 50C21 76 45 89 70 77V62H51V45H90V87Q73 100 50 100C-16 100 -16 0 51 0Q76 0 91 16Z"/>
  <path id="a" fill-rule="evenodd" d="M98 98L140 2H160L202 98H179L170 77H129L120 98ZM137 58H163L150 26Z"/>
  <path fill-rule="evenodd" d="M212 98V2H254C295 2 305 49 274 64L296 98H271L251 68H233V98ZM233 21V49H253C274 49 274 21 253 21Z"/>
  <path d="M308 2H329V57C329 89 372 89 372 57V2H393V58C393 114 308 114 308 58Z"/>
  <path id="n" d="M412 98V2H432L478 61V2H499V98H481L433 37V98Z"/>
  <path d="M508 2H533L556 42L581 2H605L567 61V98H545V61Z"/>
  <use href="#a" x="499"/><use href="#a" x="599"/><use href="#n" x="378"/>
`;
function logo(dark, mode) {
  const icon = mode === 'icon';
  const banner = mode === 'logo';
  const gradient = (id, colors, diagonal = false) =>
    `<linearGradient id="${id}" x2="${diagonal ? '85%' : '0%'}" y2="100%">${colors.map((c,i) =>
      `<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
  const [width, height] = icon ? [512,512] : banner ? [1374,334] : [460,334];
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    ${gradient('plume',dark ? ['39ddfa','357acb','5358b8','5aa7ec'] : ['1479b6','203996','271865','3545a8'])}
    ${gradient('sky',dark ? ['54f0ff','24bded','5061c9'] : ['25cdf0','157bb1','3936a8'])}
    ${gradient('sun',['e6ae46','ffe78c','d29536'])}
    ${gradient('night',['1079bd','163c78','19174f'],true)}
    <g id="wing">${wing}</g>
  </defs>
  ${icon ? '<rect width="512" height="512" rx="119" fill="url(#night)"/>' : ''}
  <g transform="${icon ? 'translate(30 92) scale(.987)' : 'translate(1 1)'}">
    <use href="#wing"/><use href="#wing" transform="translate(458 0) scale(-1 1)"/>
    <path fill="#201969" opacity=".36" d="M229 0L262 74L229 50ZM229 75L248 124L229 118ZM229 205V332L245 315Z"/>
  </g>
  ${banner ? `<g fill="${dark ? '#ffffff' : '#0b2549'}" transform="translate(490 77)">${lettering}</g>
  <text x="493" y="247" fill="${dark ? '#c8e7ff' : '#101f35'}" font-family="Arial, sans-serif" font-size="51" font-weight="500" textLength="874" lengthAdjust="spacingAndGlyphs">FLIGHT &#8226; MOBILITY &#8226; TECHNOLOGY</text>` : ''}
</svg>`.replaceAll('<use href=', '<use xlink:href=');
}
for (const [name, dark, mode] of [['mark',false,'mark'],['icon',true,'icon'],['logo-light',false,'logo'],['logo-dark',true,'logo']]) {
  const source = logo(dark, mode);
  const filename = 'garunyaan-' + name;
  await writeFile(new URL(filename + '.svg', images), source);
  const png = await sharp(Buffer.from(source)).png().toBuffer();
  await writeFile(new URL(filename + '.png', images), png);
  if (mode === 'logo') await writeFile(new URL('drawable-nodpi/' + filename.replaceAll('-','_') + '.png', res), png);
}
const foreground = logo(true, 'mark').replace('width="460" height="334" viewBox="0 0 460 334"', 'width="648" height="648" viewBox="-153 -216 766 766"');
await writeFile(new URL('drawable-nodpi/beacon_wings.png',res), await sharp(Buffer.from(foreground)).png().toBuffer());
