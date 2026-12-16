import { arrow, heading, icon, move, rect, square, text } from './svg.mjs';

export function projectsTitle(c, t) {
  return { w: 1280, h: 96, alt: 'Explore all my repositories', url: 'https://github.com/' + c.username + '?tab=repositories',
    body: heading(t, 'Selected projects') + text(1192, 56, 22, t.muted, 'All repositories', 'end') + arrow(1218, 38, t.grid[4]) };
}

export function project(p, t) {
  const body = [text(34, 61, Math.min(29, 860 / p.name.length), t.ink, p.name), arrow(573, 40, t.grid[4])];
  const lines = [''];
  for (const word of p.description.split(' ')) {
    if ((lines.at(-1) + ' ' + word).trim().length > 39) lines.push('');
    lines[lines.length - 1] = (lines.at(-1) + ' ' + word).trim();
  }
  if (lines.length > 3) throw new Error('Shorten the description for ' + p.name);
  lines.forEach((line, i) => body.push(move('appear', 110 * i, text(34, 113 + i * 32, 23, t.muted, line))));
  body.push(`<circle cx="44" cy="220" r="9" stroke="${t.muted}" stroke-width="1" fill="${p.color}"/>`,
    text(65, 227, 20, t.ink, p.language));
  let end = 596;
  p.tags.toReversed().forEach((tag, i) => {
    const width = tag.length * 11.4 + 28;
    body.push(move('pop', 330 + i * 100, rect(end - width, 201, width, 38, t.grid[0], 8) +
      text(end - width / 2, 227, 19, t.grid[4], tag, 'middle')));
    end -= width + 10;
  });
  return { w: 630, h: 272, url: p.url, body: body.join('\n'), alt: p.name + ' (' + p.language + '). ' + p.description };
}

export function link([title, logo, url], t) {
  const x = 148 - (title.length * 15 + 56) / 2;
  return { w: 296, h: 100, url, alt: title + ' — ' + url.replace(/^mailto:|^https:\/\/(www\.)?/, ''),
    body: move('flip', 80, icon(logo, x, 31, 38, t.grid[4])) + text(x + 55, 59, 25, t.ink, title) };
}

export function footer(t) {
  const body = [text(36, 62, 25, t.grid[4], '$'), text(67, 62, 25, t.ink, 'git push origin main')];
  for (let i = 0; i < 26; i++) {
    body.push(square(412 + i * 19, 45, 15, t.grid[0]),
      move('pop', i * 58, square(412 + i * 19, 45, 15, t.grid[4])));
  }
  body.push(move('appear', 1570, text(1243, 61, 23, t.ink, 'Everything up-to-date', 'end')));
  return { w: 1280, h: 106, alt: 'git push origin main — Everything up-to-date', body: body.join('\n') };
}
