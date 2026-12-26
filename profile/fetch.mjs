#!/usr/bin/env node
/**
 * Fetches public GitHub data via GraphQL and saves to profile/data/github.json.
 * Requires GITHUB_TOKEN in the environment. Without it, exits cleanly with a message.
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_PATH = join(__dirname, 'data', 'github.json');
const CONFIG_PATH = join(__dirname, 'config.json');

const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('No GITHUB_TOKEN found. Skipping fetch (sample data will be used).');
  process.exit(0);
}

const config = JSON.parse(await import('node:fs/promises').then(fs => fs.readFile(CONFIG_PATH, 'utf8')));
const username = config.username;

if (!username || username === 'YOUR-USERNAME') {
  console.error('Please set a real username in profile/config.json');
  process.exit(1);
}

const query = `
query($login: String!) {
  user(login: $login) {
    name
    login
    avatarUrl
    followers { totalCount }
    following { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: STARGAZERS, direction: DESC}) {
      totalCount
      nodes {
        name
        stargazerCount
        primaryLanguage { name }
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            contributionCount
            date
            color
          }
        }
      }
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
    }
    pullRequests(first: 1) { totalCount }
    issues(first: 1) { totalCount }
  }
}
`;

async function fetchGitHub() {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'github-profile-squares',
    },
    body: JSON.stringify({ query, variables: { login: username } }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API error ${res.status}: ${text}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(JSON.stringify(json.errors, null, 2));
  }

  const user = json.data.user;
  if (!user) {
    throw new Error(`User "${username}" not found`);
  }

  const langMap = new Map();
  let totalLangSize = 0;
  for (const repo of user.repositories.nodes) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node.name;
      const size = edge.size;
      langMap.set(name, (langMap.get(name) || 0) + size);
      totalLangSize += size;
    }
  }

  const languages = [...langMap.entries()]
    .map(([name, size]) => ({
      name,
      size,
      percent: totalLangSize > 0 ? Math.round((size / totalLangSize) * 100) : 0,
    }))
    .sort((a, b) => b.size - a.size)
    .slice(0, 12);

  const percentSum = languages.reduce((s, l) => s + l.percent, 0);
  if (percentSum > 0 && percentSum !== 100) {
    languages[0].percent += 100 - percentSum;
  }

  const days = [];
  for (const week of user.contributionsCollection.contributionCalendar.weeks) {
    for (const d of week.contributionDays) {
      days.push({
        date: d.date,
        count: d.contributionCount,
        color: d.color,
      });
    }
  }

  let longest = 0;
  let current = 0;
  let longestStart = null;
  let longestEnd = null;
  let tempStart = null;

  for (let i = 0; i < days.length; i++) {
    if (days[i].count > 0) {
      if (current === 0) tempStart = days[i].date;
      current++;
      if (current > longest) {
        longest = current;
        longestStart = tempStart;
        longestEnd = days[i].date;
      }
    } else {
      current = 0;
    }
  }

  let currentStreak = 0;
  let currentStart = null;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) {
      currentStreak++;
      currentStart = days[i].date;
    } else if (currentStreak > 0) {
      break;
    }
  }

  const totalStars = user.repositories.nodes.reduce((s, r) => s + r.stargazerCount, 0);

  const data = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    name: user.name,
    followers: user.followers.totalCount,
    following: user.following.totalCount,
    repos: user.repositories.totalCount,
    stars: totalStars,
    commits: user.contributionsCollection.totalCommitContributions,
    pullRequests: user.contributionsCollection.totalPullRequestContributions,
    issues: user.contributionsCollection.totalIssueContributions,
    totalContributions: user.contributionsCollection.contributionCalendar.totalContributions,
    languages,
    calendar: days,
    streak: {
      longest,
      longestStart,
      longestEnd,
      current: currentStreak,
      currentStart,
    },
  };

  await mkdir(dirname(DATA_PATH), { recursive: true });
  await writeFile(DATA_PATH, JSON.stringify(data, null, 2));
  console.log(`Fetched data for ${username} → ${DATA_PATH}`);
}

fetchGitHub().catch((err) => {
  console.error(err);
  process.exit(1);
});