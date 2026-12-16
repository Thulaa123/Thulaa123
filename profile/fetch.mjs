// Use the workflow's repository-scoped token. Do not use a token with private repo access.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const base = new URL('./', import.meta.url);
const { username: login } = JSON.parse(await readFile(new URL('config.json', base)));
const token = process.env.GITHUB_TOKEN;

async function graphql(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(45000)
  });
  if (!response.ok) throw new Error('GitHub returned ' + response.status);
  const { data, errors } = await response.json();
  if (errors?.length) throw new Error(errors.map(e => e.message).join('\n'));
  return data;
}

const activity = `query Calendar($login: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar { weeks { contributionDays { date contributionCount contributionLevel } } }
    }
  }
}`;

const projects = `query PublicRepos($login: String!, $after: String) {
  user(login: $login) {
    followers { totalCount }
    repositories(first: 50, after: $after, privacy: PUBLIC, ownerAffiliations: [OWNER]) {
      pageInfo { hasNextPage endCursor }
      nodes {
        isFork stargazerCount
        languages(first: 100, orderBy: {field: SIZE, direction: DESC}) {
          totalSize edges { size node { name } }
        }
      }
    }
  }
}`;

async function collect() {
  const { user: { contributionsCollection: c } } = await graphql(activity, { login });
  const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
  const days = c.contributionCalendar.weeks.flatMap(w => w.contributionDays)
    .map(d => ({ date: d.date, count: d.contributionCount, level: levels.indexOf(d.contributionLevel) }));
  if (days.length < 365 || days.some(d => d.level < 0)) throw new Error('Incomplete calendar');
  const data = { login, days, commits: c.totalCommitContributions,
    prs: c.totalPullRequestContributions, issues: c.totalIssueContributions,
    repos: 0, stars: 0, followers: 0, languages: {} };
  let after = null;
  do {
    const { user } = await graphql(projects, { login, after });
    data.followers = user.followers.totalCount;
    for (const repo of user.repositories.nodes) {
      data.repos++;
      if (repo.isFork) continue;
      data.stars += repo.stargazerCount;
      let remainder = repo.languages.totalSize;
      for (const { node, size } of repo.languages.edges) {
        data.languages[node.name] = (data.languages[node.name] ?? 0) + size;
        remainder -= size;
      }
      if (remainder) data.languages.Other = (data.languages.Other ?? 0) + remainder;
    }
    const { hasNextPage, endCursor } = user.repositories.pageInfo;
    after = hasNextPage ? endCursor : null;
  } while (after);
  await mkdir(new URL('data/', base), { recursive: true });
  await writeFile(new URL('data/github.json', base), JSON.stringify(data, null, 2) + '\n');
  console.log('Fetched public profile for ' + login + ' through ' + days.at(-1).date);
}

if (token) await collect();
else console.log('No GITHUB_TOKEN. Keeping any cached data. Without a cache the preview uses labeled sample data.');
