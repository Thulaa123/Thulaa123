// Group the long tail before assigning the 100 squares by largest remainder.
export function percentages(languages) {
  const sorted = Object.entries(languages).filter(([name, n]) => n > 0 && name !== 'Other')
    .sort(([a, n], [b, m]) => m - n || a.localeCompare(b, 'en'));
  const top = sorted.slice(0, 5);
  const rest = sorted.slice(5).reduce((sum, [, n]) => sum + n, languages.Other ?? 0);
  if (rest) top.push(['Other', rest]);
  const total = top.reduce((sum, [, n]) => sum + n, 0);
  const shares = top.map(([name, n]) => {
    const exact = n * 100 / total;
    return { name, value: Math.floor(exact), fraction: exact % 1 };
  });
  const left = 100 - shares.reduce((sum, item) => sum + item.value, 0);
  for (const item of [...shares].sort((a, b) => b.fraction - a.fraction).slice(0, left)) item.value++;
  return shares.filter(item => item.value);
}

export function streaks(days) {
  let start = 0, best = [], total = 0;
  days.forEach(({ count }, i) => {
    total += count;
    if (!count) start = i + 1;
    else if (i - start + 1 >= best.length) best = days.slice(start, i + 1);
  });
  // An unfinished day needn't break a run that extended through yesterday.
  const end = days.length - (days.at(-1)?.count === 0 ? 1 : 0);
  let i = end;
  while (i > 0 && days[i - 1].count) i--;
  return { total, best, current: days.slice(i, end) };
}

export function sample(login) {
  const days = Array.from({ length: 365 }, (_, i) => {
    const level = (i * 13 % 23) % 5;
    return { date: new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10), count: level, level };
  });
  return { login, sample: true, days, commits: 123, prs: 24, issues: 12, stars: 18,
    repos: 10, followers: 7, languages: { JavaScript: 35, Python: 24, Go: 23, Dart: 12, HTML: 6 } };
}
