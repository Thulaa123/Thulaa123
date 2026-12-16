import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { arrow, heading, icon, move, rect, square, text } from './svg.mjs';

// Each integer is a five-bit row, high bit on the left.
const glyphs = {
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
  J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31], ' ':[0,0,0,0,0,0,0]
};

async function portrait({ file, left, top, size, background = 140, rightEdge = 40 }, t) {
  const pixels = await sharp(fileURLToPath(new URL(file, import.meta.url)))
    .extract({ left, top, width: size, height: size }).resize(40, 40).greyscale().raw().toBuffer();
  const rows = Array(79).fill('');
  // Ignore the wall at the edge and keep highlights inside the silhouette.
  for (let y = 0; y < 40; y++) {
    const row = pixels.subarray(y * 40, y * 40 + rightEdge);
    const first = row.findIndex(v => v < background);
    const last = row.findLastIndex(v => v < background);
    for (let x = 0; x < 40; x++) {
      const level = Math.min(6, Math.max(0, Math.floor((row[x] - 25) / 20)));
      const color = x < first || x > last ? t.grid[0] : t.face[level];
      rows[x + y] += square(31 + x * 9, 31 + y * 9, 7.7, color, 1.65);
    }
  }
  return rows.map((row, i) => move('appear', i * 14, row)).join('\n');
}

function wordmark(name, t) {
  const word = name.toUpperCase();
  if (!/^[A-Z ]{1,8}$/.test(word)) throw new Error('Use up to eight letters for the header');
  const cols = word.length * 6 - 1;
  const pitch = Math.min(20, Math.floor(795 / cols)), size = pitch - 3;
  const base = [], noise = [], letters = [];
  for (let x = 0; x < cols; x++) {
    let col = '', glow = '';
    for (let y = 0; y < 7; y++) {
      const cell = c => square(443 + x * pitch, 181 + (y - 3) * pitch - Math.floor(size / 2), size, c, 3);
      const seed = ((x * 97 + y * 43 + x * y * 7 + 3) ** 3 % 101);
      base.push(cell(t.grid[0]));
      if (seed % 4) noise.push(cell(t.grid[1 + seed % 3]));
      if (x % 6 < 5 && (glyphs[word[Math.floor(x / 6)]][y] & (16 >> (x % 6)))) {
        col += cell(t.grid[4]);
        glow += cell(t.face[6]);
      }
    }
    if (col) letters.push(move('pop', 340 + 27 * x, col), move('shine', 820 + 27 * x, glow));
  }
  return [base.join(''), '<g opacity="0" class="noise">' + noise.join('') + '</g>', ...letters].join('\n');
}

export async function header(c, t) {
  const body = [
    await portrait(c.photo, t),
    text(442, 76, 25, t.muted, '@' + c.username),
    text(1190, 76, 23, t.ink, new URL(c.website).hostname, 'end'), arrow(1204, 57, t.grid[4]),
    wordmark(c.name, t),
    text(442, 311, 36, t.ink, c.role),
    `<path d="M1042 298a12 12 0 1 1 24 0q0 7-12 19-12-12-12-19Z" fill="none" stroke="${t.grid[4]}" stroke-width="3"/>
    <circle cx="1054" cy="298" r="4" fill="${t.grid[4]}"/>`,
    text(1080, 311, 25, t.ink, c.location),
    text(442, 360, 26, t.muted, c.focus)
  ].join('\n');
  return { w: 1280, h: 420, body, url: c.website,
    alt: `${c.fullName}, ${c.role} in ${c.location}. ${c.focus}. Visit my website.` };
}

export function about(c, t) {
  const body = [heading(t, 'git log --graph'), text(1240, 57, 23, t.muted, 'About me', 'end'),
    move('line', 30, rect(48, 111, 4, 52 * (c.about.length - 1), t.grid[2], 2))];
  c.about.forEach(({ message, date }, i) => {
    const hash = createHash('sha1').update(message).digest('hex').slice(0, 7);
    const y = 119 + 52 * i;
    const label = i ? '' : '(HEAD -> main) ';
    const size = Math.min(24, Math.floor(840 / (0.6 * (label + message).length)));
    body.push(move('appear', i * 350, square(41, y - 17, 18, i ? t.grid[3] : t.grid[4], 4) +
      text(82, y, 23, t.muted, hash) +
      text(211, y, size, t.grid[4], label) + text(211 + size * .6 * label.length, y, size, t.ink, message) +
      text(1240, y, 23, t.muted, date, 'end')));
  });
  return { w: 1280, h: 115 + c.about.length * 52, body: body.join('\n'),
    alt: 'About me. ' + c.about.map(row => row.message + ' (' + row.date + ').').join(' ') };
}

export function stack(c, t) {
  const body = [heading(t, 'Tech stack')];
  c.stack.forEach(([title, logo], i) => {
    const x = 36 + (i % 8) * 153, y = 94 + Math.floor(i / 8) * 153;
    body.push(move('flip', i * 92, rect(x, y, 137, 137, t.grid[0], 15) +
      icon(logo, x + 41, y + 22, 55, t.ink) +
      text(x + 68.5, y + 112, Math.min(20, Math.floor(199 / title.length)), t.ink, title, 'middle')));
  });
  return { w: 1280, h: 114 + Math.ceil(c.stack.length / 8) * 153, body: body.join('\n'),
    alt: 'Tech stack. ' + c.stack.map(([name]) => name).join(', ') };
}
