import { readFile } from 'node:fs/promises';
import subset from 'subset-font';
import * as icons from 'simple-icons';

export const themes = {
  dark: {
    bg: '#081526', border: '#1C3654', ink: '#ECF5FF', muted: '#A0B9D3',
    grid: ['#10243D', '#163E72', '#195CA9', '#2584F6', '#64BBFF'],
    face: ['#123E82', '#125BB4', '#147CE4', '#359DFF', '#70BFFF', '#A6DDFF', '#E0F5FF'],
    chart: ['#449DFF', '#57D9EA', '#B7DAFF', '#AC9BFF', '#3BC5AB', '#627E9E']
  },
  light: {
    bg: '#F4F9FF', border: '#CDDEF2', ink: '#0B203C', muted: '#496581',
    grid: ['#E2EEFC', '#B0D5FF', '#69AFFF', '#2075DA', '#0750AF'],
    face: ['#071E4F', '#0B3682', '#0B55B9', '#1576E7', '#3D99FD', '#77BAFF', '#B6DEFF'],
    chart: ['#1569D8', '#10A2C6', '#84BFFF', '#7460CC', '#118B7B', '#8297B4']
  }
};

export const esc = v => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const rect = (x, y, w, h, fill, r = 3, attrs = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${attrs}/>`;
export const square = (x, y, size, color, r) => rect(x, y, size, size, color, r);
export const text = (x, y, size, color, value, anchor = 'start', extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}"${extra}>${esc(value)}</text>`;
export const move = (type, delay, body) =>
  `<g class="${type}" style="animation-delay:${Math.round(delay)}ms">${body}</g>`;
export const arrow = (x, y, c) =>
  `<path d="M${x} ${y + 18}l18 -18m-16 0h16v16" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export function heading(t, title, x = 36, y = 58) {
  const mark = [[0, 0, 4], [15, 0, 3], [0, 15, 2]].map(([dx, dy, n], i) =>
    move('pop', i * 95, square(x + dx, y - 24 + dy, 12, t.grid[n], 2))).join('');
  return mark + text(x + 44, y, 30, t.ink, title);
}

export function icon(name, x, y, size, fill) {
  const mark = icons['si' + name];
  const fallback = {
    Linkedin: '<rect x="1.5" y="1.5" width="21" height="21" rx="3"/><path d="M6.5 10v8M6.5 6.5v.1M11 10v8m0-4.5c0-5 7-5 7 0V18"/>',
    Email: '<rect x="1.5" y="4" width="21" height="16" rx="2"/><path d="m2 5 10 8 10-8"/>'
  };
  if (!mark && !fallback[name]) throw new Error('Unknown logo: ' + name);
  const shape = mark ? `<path fill="${fill}" d="${mark.path}"/>`
    : `<g fill="none" stroke="${fill}" stroke-width="2" stroke-linecap="round">${fallback[name]}</g>`;
  return `<g transform="translate(${x} ${y}) scale(${size / 24})">${shape}</g>`;
}

const font = await readFile(new URL('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2', import.meta.url));
const fonts = new Map();
const css = `
text{font-family:'JetBrains Mono',monospace;font-weight:600;font-variant-ligatures:none}
.shine{opacity:0}
@media (prefers-reduced-motion:no-preference){
  .pop,.flip,.drop,.line,.appear,.shine,.trace,.noise{animation:pop 12s cubic-bezier(.2,.7,.3,1) infinite backwards;transform-box:fill-box;transform-origin:center}
  .flip{animation-name:flip}.drop{animation-name:drop}.appear{animation-name:appear}
  .line{animation-name:line;transform-origin:top}.noise{animation-name:noise}
  .shine{animation-name:shine}.trace{animation-name:trace}
}
@keyframes pop{0%,88%,100%{opacity:0;transform:scale(.15)}4%,83%{opacity:1;transform:scale(1)}}
@keyframes drop{0%{opacity:0;transform:translateY(-18px)}4%,82%{opacity:1;transform:none}87%,100%{opacity:0;transform:translateY(6px)}}
@keyframes flip{0%,89%,100%{opacity:0;transform:scaleX(0)}5%,82%{opacity:1;transform:scaleX(1)}}
@keyframes line{0%,90%,100%{transform:scaleY(0)}11%,81%{transform:scaleY(1)}}
@keyframes appear{0%,88%,100%{opacity:0}4%,83%{opacity:1}}
@keyframes noise{0%,90%,100%{opacity:.75}11%,79%{opacity:0}}
@keyframes shine{0%,4%,13%,100%{opacity:0}8%{opacity:.44}}
@keyframes trace{0%,88%,100%{opacity:0}2%,82%{opacity:1}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

export async function svg(t, { w, h, body, alt }) {
  const letters = [...new Set([...body.matchAll(/<text[^>]*>([^<]*)<\/text>/g)]
    .map(match => match[1].replaceAll('&amp;', '&').replaceAll('&gt;', '>').replaceAll('&lt;', '<')).join(''))].sort().join('');
  if (!fonts.has(letters)) {
    const data = await subset(font, letters, { targetFormat: 'woff2', keepFeatures: [], noHinting: true });
    fonts.set(letters, data.toString('base64'));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
<title>${esc(alt)}</title>
<style>
@font-face{font-family:'JetBrains Mono';font-weight:600;src:url(data:font/woff2;base64,${fonts.get(letters)}) format('woff2')}
${css}</style>
${rect(1, 1, w - 2, h - 2, t.bg, 24, ` stroke="${t.border}" stroke-width="2"`)}
${body}
</svg>\n`;
}
