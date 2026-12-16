import { percentages, streaks } from './metrics.mjs';
import { heading, move, rect, square, text } from './svg.mjs';

const number = n => n.toLocaleString('en-US');
const date = (iso, year = false) => new Date(iso).toLocaleDateString('en-US',
  { timeZone: 'UTC', month: 'short', day: 'numeric', year: year ? 'numeric' : undefined });
const range = days => {
  if (!days.length) return 'No active days';
  if (days.length === 1) return date(days[0].date, true);
  return date(days[0].date) + ' – ' + date(days.at(-1).date, true);
};
const sampleLabel = (d, t, right = 594) => d.sample ? text(right, 55, 19, t.grid[4], 'Sample data', 'end') : '';
const prefix = d => d.sample ? 'Sample data. ' : '';

export function stats(d, t) {
  const entries = [['Commits', d.commits], ['PRs', d.prs], ['Issues', d.issues], ['Stars', d.stars], ['Repos', d.repos]];
  const body = [heading(t, 'GitHub stats'), sampleLabel(d, t)];
  const max = Math.log1p(Math.max(1, ...entries.map(([, value]) => value)));
  entries.forEach(([label, value], i) => {
    const x = 84 + i * 115;
    const rows = Math.ceil(10 * Math.log1p(value) / max);
    for (let j = 0; j < rows; j++) {
      let row = '';
      for (let k = 0; k < 4; k++) {
        row += square(x - 37 + k * 19, 308 - j * 19, 16, t.grid[4 - Math.floor(j * 3 / rows)], 3);
      }
      body.push(move('drop', i * 140 + j * 77, row));
    }
    body.push(text(x, 311 - 19 * rows, value > 99999 ? 22 : 27, t.ink, number(value), 'middle'),
      text(x, 359, 22, t.ink, label, 'middle'));
  });
  body.push(rect(37, 380, 324, 2, t.border, 1), rect(384, 380, 210, 2, t.border, 1),
    text(199, 415, 20, t.muted, 'Past year', 'middle'), text(489, 415, 20, t.muted, 'Total', 'middle'));
  return { w: 630, h: 448, body: body.join('\n'),
    alt: prefix(d) + `Past year on GitHub: ${d.commits} commits, ${d.prs} pull requests and ${d.issues} issues. ${d.stars} stars on original public repositories, ${d.repos} public repositories. Logarithmic scale.` };
}

export function languages(d, t) {
  const shares = percentages(d.languages);
  const body = [heading(t, 'Languages'), sampleLabel(d, t)];
  const colors = shares.flatMap(({ value }, i) => Array(value).fill(t.chart[i]));
  for (let j = 0; j < 100; j++) {
    body.push(move('pop', j * 15, square(36 + j % 10 * 26, 101 + Math.floor(j / 10) * 26, 22, colors[j] ?? t.grid[0], 4)));
  }
  shares.forEach(({ name, value }, i) => {
    const y = 123 + i * 45;
    body.push(square(320, y - 17, 17, t.chart[i]), text(351, y, Math.min(22, 285 / name.length), t.ink, name),
      text(594, y, 22, t.ink, value + '%', 'end'));
  });
  body.push(text(36, 413, 20, t.muted, '1 square = 1% of code by bytes'));
  return { w: 630, h: 448, body: body.join('\n'),
    alt: prefix(d) + 'Languages by bytes in original public repositories. ' + shares.map(s => s.name + ' ' + s.value + '%').join(', ') };
}

export function streak(d, t) {
  const days = d.days;
  const { best, current, total } = streaks(days);
  const offset = new Date(days[0].date).getUTCDay();
  const step = Math.floor(851 / Math.ceil((days.length + offset) / 7));
  const body = [heading(t, 'Contributions'), sampleLabel(d, t, 484),
    text(881, 56, 20, t.muted, date(days[0].date, true) + ' – ' + date(days.at(-1).date, true), 'end')];
  const highlights = [];
  let previous = -100;
  days.forEach((day, i) => {
    const col = Math.floor((i + offset) / 7);
    const x = 36 + col * step, y = 127 + (i + offset) % 7 * step;
    if (day.date.endsWith('-01') && x - previous > 49 && x < 845) {
      body.push(text(x, 109, 18, t.muted, date(day.date).split(' ')[0]));
      previous = x;
    }
    body.push(move('pop', col * 17 + i % 7 * 22, square(x, y, step - 3, t.grid[day.level], 2.6)));
    const j = best.indexOf(day);
    if (j >= 0) highlights.push(move('trace', 1390 + j * Math.min(85, 840 / best.length),
      square(x, y, step - 3, t.ink, 2.6)));
  });
  body.push(...highlights, text(36, 299, 19, t.muted, 'Less'));
  t.grid.forEach((color, i) => body.push(square(98 + i * 21, 284, 16, color)));
  body.push(text(212, 299, 19, t.muted, 'More'), square(686, 284, 16, t.ink),
    text(717, 299, 19, t.muted, 'Longest streak'), rect(916, 35, 2, 264, t.border, 1));
  const duration = run => run.length + (run.length === 1 ? ' day' : ' days');
  const metrics = [
    ['Total', number(total), 'Over the past year'],
    ['Current', duration(current), range(current)],
    ['Longest', duration(best), range(best)]
  ];
  metrics.forEach(([label, value, detail], i) => {
    const y = 62 + i * 98;
    body.push(text(955, y, 23, t.ink, label), text(1242, y, 27, t.grid[4], value, 'end'),
      text(955, y + 36, 19, t.muted, detail));
  });
  return { w: 1280, h: 336, body: body.join('\n'),
    alt: prefix(d) + `${number(total)} contributions from ${date(days[0].date, true)} to ${date(days.at(-1).date, true)}. Current streak: ${duration(current)} (${range(current)}). Longest streak: ${duration(best)} (${range(best)}).` };
}
