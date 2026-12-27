
#!/usr/bin/env node
/**
 * Renders every card (light + dark) as self-contained animated SVGs
 * and writes README.md. Uses sample data when github.json is missing.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as simpleIcons from 'simple-icons';

let sharp = null;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.warn('sharp not available – using placeholder avatar grid');
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const CARDS_DIR = join(__dirname, 'cards');
const CONFIG = JSON.parse(await readFile(join(__dirname, 'config.json'), 'utf8'));

let github = null;
let isSample = true;
try {
  github = JSON.parse(await readFile(join(__dirname, 'data', 'github.json'), 'utf8'));
  isSample = false;
} catch {
  github = {
    commits: 1284,
    pullRequests: 87,
    issues: 42,
    stars: 356,
    repos: 24,
    totalContributions: 1847,
    languages: [
      { name: 'TypeScript', percent: 42 },
      { name: 'JavaScript', percent: 28 },
      { name: 'Python', percent: 12 },
      { name: 'Rust', percent: 8 },
      { name: 'Go', percent: 6 },
      { name: 'CSS', percent: 4 },
    ],
    calendar: generateSampleCalendar(),
    streak: {
      longest: 47,
      longestStart: '2024-03-12',
      longestEnd: '2024-04-27',
      current: 12,
      currentStart: '2024-12-14',
    },
  };
}

function generateSampleCalendar() {
  const days = [];
  const start = new Date();
  start.setFullYear(start.getFullYear() - 1);
  for (let i = 0; i < 371; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const count = Math.random() < 0.35 ? Math.floor(Math.random() * 8) : 0;
    days.push({ date: d.toISOString().slice(0, 10), count });
  }
  return days;
}

const PALETTES = {
  red: {
    light: {
      card: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', secondary: '#7A5E5A',
      squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'], accent: '#E1141A',
    },
    dark: {
      card: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', secondary: '#A98F8B',
      squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'], accent: '#E1141A',
    },
  },
};
const COLORS = PALETTES[CONFIG.accent || 'red'] || PALETTES.red;

function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function sampleLabel(mode) {
  if (!isSample) return '';
  const c = COLORS[mode];
  return `<text x="20" y="28" font-family="ui-monospace,monospace" font-size="11" fill="${c.secondary}" opacity="0.7">Sample data</text>`;
}

function cardShell(w, h, mode, content, extraCss = '') {
  const c = COLORS[mode];
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><style>
    ${extraCss}
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style></defs>
  <rect width="${w}" height="${h}" rx="12" fill="${c.card}" stroke="${c.border}" stroke-width="1"/>
  ${content}
</svg>`;
}

const PIXEL_FONT = {
  A: [0b01110,0b10001,0b10001,0b11111,0b10001,0b10001,0b10001],
  B: [0b11110,0b10001,0b10001,0b11110,0b10001,0b10001,0b11110],
  C: [0b01110,0b10001,0b10000,0b10000,0b10000,0b10001,0b01110],
  D: [0b11110,0b10001,0b10001,0b10001,0b10001,0b10001,0b11110],
  E: [0b11111,0b10000,0b10000,0b11110,0b10000,0b10000,0b11111],
  F: [0b11111,0b10000,0b10000,0b11110,0b10000,0b10000,0b10000],
  G: [0b01110,0b10001,0b10000,0b10111,0b10001,0b10001,0b01110],
  H: [0b10001,0b10001,0b10001,0b11111,0b10001,0b10001,0b10001],
  I: [0b01110,0b00100,0b00100,0b00100,0b00100,0b00100,0b01110],
  J: [0b00111,0b00010,0b00010,0b00010,0b00010,0b10010,0b01100],
  K: [0b10001,0b10010,0b10100,0b11000,0b10100,0b10010,0b10001],
  L: [0b10000,0b10000,0b10000,0b10000,0b10000,0b10000,0b11111],
  M: [0b10001,0b11011,0b10101,0b10001,0b10001,0b10001,0b10001],
  N: [0b10001,0b11001,0b10101,0b10011,0b10001,0b10001,0b10001],
  O: [0b01110,0b10001,0b10001,0b10001,0b10001,0b10001,0b01110],
  P: [0b11110,0b10001,0b10001,0b11110,0b10000,0b10000,0b10000],
  Q: [0b01110,0b10001,0b10001,0b10001,0b10101,0b10010,0b01101],
  R: [0b11110,0b10001,0b10001,0b11110,0b10100,0b10010,0b10001],
  S: [0b01111,0b10000,0b10000,0b01110,0b00001,0b00001,0b11110],
  T: [0b11111,0b00100,0b00100,0b00100,0b00100,0b00100,0b00100],
  U: [0b10001,0b10001,0b10001,0b10001,0b10001,0b10001,0b01110],
  V: [0b10001,0b10001,0b10001,0b10001,0b10001,0b01010,0b00100],
  W: [0b10001,0b10001,0b10001,0b10101,0b10101,0b10101,0b01010],
  X: [0b10001,0b10001,0b01010,0b00100,0b01010,0b10001,0b10001],
  Y: [0b10001,0b10001,0b01010,0b00100,0b00100,0b00100,0b00100],
  Z: [0b11111,0b00001,0b00010,0b00100,0b01000,0b10000,0b11111],
  ' ': [0,0,0,0,0,0,0],
};

async function renderHeader(mode) {
  const c = COLORS[mode];
  const name = (CONFIG.shortName || 'NAME').toUpperCase().slice(0, 8);
  const w = 1280, h = 420;
  let avatarSvg = '';
  const avatarPath = join(__dirname, 'avatar.jpg');

  if (sharp) {
    try {
      const img = sharp(avatarPath).resize(40, 40, { fit: 'cover' });
      const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
      for (let y = 0; y < 40; y++) {
        for (let x = 0; x < 40; x++) {
          const i = (y * 40 + x) * info.channels;
          const lum = (0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2]) / 255;
          const level = mode === 'dark' ? Math.min(4, Math.floor((1 - lum) * 5)) : Math.min(4, Math.floor(lum * 5));
          const delay = ((x + y) * 0.012).toFixed(3);
          avatarSvg += `<rect x="${48 + x * 9}" y="${48 + y * 9}" width="8" height="8" rx="1.5" fill="${c.squares[level]}" class="sq" style="animation-delay:${delay}s"/>`;
        }
      }
    } catch { sharp = null; }
  }
  if (!avatarSvg) {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      const level = Math.floor(Math.random() * 5);
      const delay = ((x + y) * 0.012).toFixed(3);
      avatarSvg += `<rect x="${48 + x * 9}" y="${48 + y * 9}" width="8" height="8" rx="1.5" fill="${c.squares[level]}" class="sq" style="animation-delay:${delay}s"/>`;
    }
  }

  // Name – compact so full MELINA fits
  let nameSvg = '';
  const letterW = 4;
  const scale = 4;
  const startX = 400;
  const startY = 100;
  let col = 0;

  for (const ch of name) {
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
    for (let row = 0; row < 7; row++) {
      for (let bit = 0; bit < 5; bit++) {
        if (glyph[row] & (1 << (4 - bit))) {
          const delay = (col * 0.04 + row * 0.015).toFixed(3);
          nameSvg += `<rect x="${startX + (col * letterW + bit) * scale}" y="${startY + row * scale}" width="${scale - 1}" height="${scale - 1}" rx="1.2" fill="${c.squares[3]}" class="letter" style="animation-delay:${delay}s"/>`;
        }
      }
    }
    col += letterW;
  }

  const css = `.sq{opacity:0;animation:pop .4s ease-out forwards}.letter{opacity:0;animation:lightUp .5s ease-out forwards}
@keyframes pop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1)}}
@keyframes lightUp{from{opacity:0}to{opacity:1}}
.build{animation:cycle 12s ease-in-out infinite}
@keyframes cycle{0%{opacity:0}8%{opacity:1}78%{opacity:1}88%{opacity:0}100%{opacity:0}}`;

  const content = `<g class="build">${avatarSvg}${nameSvg}
    <text x="460" y="220" font-family="ui-monospace,monospace" font-size="22" fill="${c.text}">${escapeXml(CONFIG.role||'')}</text>
    <text x="460" y="255" font-family="ui-monospace,monospace" font-size="18" fill="${c.secondary}">${escapeXml(CONFIG.location||'')}</text>
    ${sampleLabel(mode)}</g>`;
  return cardShell(w, h, mode, content, css);
}

async function renderAbout(mode) {
  const c = COLORS[mode];
  const commits = CONFIG.about || [];
  let lines = '';
  commits.forEach((cm, i) => {
    const hash = Math.abs([...cm.message].reduce((h,ch)=>Math.imul(31,h)+ch.charCodeAt(0)|0,0)).toString(16).slice(0,7);
    const y = 70 + i * 55;
    const delay = (0.4 + i * 0.35).toFixed(2);
    lines += `<g class="commit" style="animation-delay:${delay}s">
      <circle cx="48" cy="${y}" r="6" fill="${c.accent}"/>
      ${i < commits.length-1 ? `<line x1="48" y1="${y+6}" x2="48" y2="${y+49}" stroke="${c.border}" stroke-width="2"/>` : ''}
      <text x="72" y="${y-6}" font-family="ui-monospace,monospace" font-size="14" fill="${c.secondary}">${hash}${i===0?' (HEAD -> main)':''}</text>
      <text x="72" y="${y+16}" font-family="ui-monospace,monospace" font-size="18" fill="${c.text}">${escapeXml(cm.message)}</text>
      <text x="1100" y="${y+6}" font-family="ui-monospace,monospace" font-size="14" fill="${c.secondary}" text-anchor="end">${cm.date||''}</text>
    </g>`;
  });
  const css = `.commit{opacity:0;animation:fadeIn .5s ease-out forwards}@keyframes fadeIn{to{opacity:1}}
.build{animation:cycle 13s ease-in-out infinite}@keyframes cycle{0%{opacity:0}10%{opacity:1}80%{opacity:1}90%{opacity:0}100%{opacity:0}}`;
  return cardShell(1280, 320, mode, `<g class="build"><text x="40" y="40" font-family="ui-monospace,monospace" font-size="16" fill="${c.secondary}">git log --graph --oneline</text>${lines}${sampleLabel(mode)}</g>`, css);
}

async function renderStack(mode) {
  const c = COLORS[mode];
  const tools = (CONFIG.stack || []).slice(0, 16);
  let tiles = '';
  tools.forEach((tool, i) => {
    const col = i % 8, row = Math.floor(i / 8);
    const x = 40 + col * 156, y = 60 + row * 156;
    const delay = (0.15 + i * 0.08).toFixed(2);

    let iconSvg = '';
    const aliases = {
      'html': 'html5', 'css': 'css3', 'sql': 'postgresql', 'bash': 'gnubash',
      'yaml': 'yaml', 'elastic': 'elasticsearch', 'elasticsearch': 'elasticsearch',
      'wireshark': 'wireshark', 'linux': 'linux', 'git': 'git', 'docker': 'docker',
      'python': 'python', 'javascript': 'javascript', 'fastapi': 'fastapi',
      'ubuntu': 'ubuntu', 'postgresql': 'postgresql', 'nginx': 'nginx',
      'kubernetes': 'kubernetes', 'go': 'go', 'rust': 'rust', 'github': 'github',
      'node.js': 'nodedotjs', 'nodejs': 'nodedotjs'
    };
    const raw = tool.toLowerCase();
    const slug = aliases[raw] || raw.replace(/[\s.+]/g, '').replace('++', 'plusplus');
    const iconKey = Object.keys(simpleIcons).find(k => {
      const ic = simpleIcons[k];
      return ic && (ic.slug === slug || ic.title.toLowerCase() === raw || ic.slug === raw.replace(/\s+/g, ''));
    });
    if (iconKey) {
      const ic = simpleIcons[iconKey];
      iconSvg = `<g transform="translate(${x + 42},${y + 28}) scale(0.55)" fill="#${ic.hex}">${ic.path}</g>`;
    } else {
      const initial = tool.trim().charAt(0).toUpperCase();
      iconSvg = `<rect x="${x + 42}" y="${y + 32}" width="56" height="56" rx="12" fill="${c.squares[2]}"/>
                 <text x="${x + 70}" y="${y + 68}" font-family="ui-monospace,monospace" font-size="28" fill="${c.text}" text-anchor="middle" font-weight="600">${initial}</text>`;
    }

    tiles += `<g class="tile" style="animation-delay:${delay}s">
      <rect x="${x}" y="${y}" width="140" height="140" rx="10" fill="${c.card}" stroke="${c.border}"/>
      ${iconSvg}
      <text x="${x + 70}" y="${y + 120}" font-family="ui-monospace,monospace" font-size="13" fill="${c.text}" text-anchor="middle">${escapeXml(tool)}</text>
    </g>`;
  });
  const css = `.tile{opacity:0;animation:flipIn .5s ease-out forwards}@keyframes flipIn{from{opacity:0;transform:rotateY(90deg)}to{opacity:1}}
.build{animation:cycle 12s ease-in-out infinite}@keyframes cycle{0%{opacity:0}8%{opacity:1}78%{opacity:1}88%{opacity:0}100%{opacity:0}}`;
  return cardShell(1280, 340, mode, `<g class="build"><text x="40" y="40" font-family="ui-monospace,monospace" font-size="16" fill="${c.secondary}">stack</text>${tiles}${sampleLabel(mode)}</g>`, css);
}

async function renderStats(mode) {
  const c = COLORS[mode];
  const stats = [
    { label: 'Commits', value: github.commits },
    { label: 'PRs', value: github.pullRequests },
    { label: 'Issues', value: github.issues },
    { label: 'Stars', value: github.stars },
    { label: 'Repos', value: github.repos },
  ];
  const maxVal = Math.max(...stats.map(s => s.value), 1);
  let towers = '';
  stats.forEach((s, i) => {
    const x = 40 + i * 115;
    const blocks = Math.max(1, Math.round((Math.log10(s.value + 1) / Math.log10(maxVal + 1)) * 12));
    let blocksSvg = '';
    for (let b = 0; b < blocks; b++) {
      const delay = (0.2 + i * 0.12 + b * 0.04).toFixed(2);
      const y = 280 - b * 15;
      const level = Math.min(4, Math.floor((b / blocks) * 5));
      blocksSvg += `<rect x="${x}" y="${y}" width="70" height="12" rx="2" fill="${c.squares[level]}" class="block" style="animation-delay:${delay}s"/>`;
    }
    towers += `<g>${blocksSvg}
      <text x="${x+35}" y="310" font-family="ui-monospace,monospace" font-size="20" fill="${c.text}" text-anchor="middle">${s.value}</text>
      <text x="${x+35}" y="335" font-family="ui-monospace,monospace" font-size="13" fill="${c.secondary}" text-anchor="middle">${s.label}</text></g>`;
  });
  const css = `.block{opacity:0;animation:drop .4s ease-out forwards}@keyframes drop{from{opacity:0;transform:translateY(-20px)}to{opacity:1}}
.build{animation:cycle 12s ease-in-out infinite}@keyframes cycle{0%{opacity:0}8%{opacity:1}78%{opacity:1}88%{opacity:0}100%{opacity:0}}`;
  return cardShell(630, 380, mode, `<g class="build"><text x="30" y="36" font-family="ui-monospace,monospace" font-size="16" fill="${c.secondary}">stats</text>${towers}${sampleLabel(mode)}</g>`, css);
}

async function renderLanguages(mode) {
  const c = COLORS[mode];
  const langs = github.languages || [];
  let grid = '', filled = 0, langIdx = 0, remaining = langs[0]?.percent || 0;
  const colors = langs.map((_, i) => c.squares[Math.min(4, 1 + (i % 4))]);
  for (let row = 0; row < 10; row++) for (let col = 0; col < 10; col++) {
    const delay = ((row * 10 + col) * 0.025).toFixed(3);
    let fill = c.squares[0];
    if (filled < 100 && langIdx < langs.length) {
      fill = colors[langIdx]; remaining--; filled++;
      if (remaining <= 0) { langIdx++; remaining = langs[langIdx]?.percent || 0; }
    }
    grid += `<rect x="${40 + col * 28}" y="${60 + row * 28}" width="24" height="24" rx="3" fill="${fill}" class="cell" style="animation-delay:${delay}s"/>`;
  }
  let legend = '';
  langs.slice(0, 6).forEach((l, i) => {
    legend += `<rect x="360" y="${60 + i * 28}" width="16" height="16" rx="2" fill="${colors[i]}"/>
      <text x="386" y="${73 + i * 28}" font-family="ui-monospace,monospace" font-size="14" fill="${c.text}">${escapeXml(l.name)} ${l.percent}%</text>`;
  });
  const css = `.cell{opacity:0;animation:pop .35s ease-out forwards}@keyframes pop{from{opacity:0;transform:scale(.4)}to{opacity:1}}
.build{animation:cycle 13s ease-in-out infinite}@keyframes cycle{0%{opacity:0}10%{opacity:1}80%{opacity:1}90%{opacity:0}100%{opacity:0}}`;
  return cardShell(630, 380, mode, `<g class="build"><text x="30" y="36" font-family="ui-monospace,monospace" font-size="16" fill="${c.secondary}">languages</text>${grid}${legend}${sampleLabel(mode)}</g>`, css);
}

async function renderStreak(mode) {
  const c = COLORS[mode];
  const days = github.calendar || [];
  const streak = github.streak || { longest: 0, current: 0 };
  let graph = '';
  const weeks = Math.ceil(days.length / 7);
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
    const idx = w * 7 + d;
    if (idx >= days.length) break;
    const level = days[idx].count === 0 ? 0 : Math.min(4, Math.ceil(days[idx].count / 3));
    const delay = (w * 0.015 + d * 0.01).toFixed(3);
    graph += `<rect x="${40 + w * 15}" y="${70 + d * 15}" width="12" height="12" rx="2" fill="${c.squares[level]}" class="day" style="animation-delay:${delay}s"/>`;
  }
  const css = `.day{opacity:0;animation:pop .3s ease-out forwards}@keyframes pop{from{opacity:0;transform:scale(.5)}to{opacity:1}}
.build{animation:cycle 14s ease-in-out infinite}@keyframes cycle{0%{opacity:0}8%{opacity:1}82%{opacity:1}92%{opacity:0}100%{opacity:0}}`;
  return cardShell(1280, 280, mode, `<g class="build"><text x="40" y="40" font-family="ui-monospace,monospace" font-size="16" fill="${c.secondary}">contribution streak</text>${graph}
    <text x="980" y="100" font-family="ui-monospace,monospace" font-size="14" fill="${c.secondary}">Total</text>
    <text x="980" y="128" font-family="ui-monospace,monospace" font-size="28" fill="${c.text}">${github.totalContributions}</text>
    <text x="980" y="170" font-family="ui-monospace,monospace" font-size="14" fill="${c.secondary}">Current streak</text>
    <text x="980" y="198" font-family="ui-monospace,monospace" font-size="28" fill="${c.accent}">${streak.current} days</text>
    <text x="980" y="240" font-family="ui-monospace,monospace" font-size="14" fill="${c.secondary}">Longest · ${streak.longest} days</text>
    ${sampleLabel(mode)}</g>`, css);
}

async function renderProjectCard(project, mode) {
  const c = COLORS[mode];
  const tags = (project.tags || []).map((t, i) =>
    `<rect x="${30 + i * 90}" y="150" width="80" height="24" rx="4" fill="${c.squares[1]}"/>
     <text x="${70 + i * 90}" y="167" font-family="ui-monospace,monospace" font-size="12" fill="${c.text}" text-anchor="middle">${escapeXml(t)}</text>`
  ).join('');
  const css = `.build{animation:cycle 12s ease-in-out infinite}@keyframes cycle{0%{opacity:0}8%{opacity:1}78%{opacity:1}88%{opacity:0}100%{opacity:0}}`;
  return cardShell(630, 200, mode, `<g class="build">
    <text x="30" y="40" font-family="ui-monospace,monospace" font-size="22" fill="${c.text}">${escapeXml(project.name)}</text>
    <text x="30" y="75" font-family="ui-monospace,monospace" font-size="15" fill="${c.secondary}">${escapeXml(project.description || '')}</text>
    <circle cx="40" cy="115" r="6" fill="${c.accent}"/>
    <text x="56" y="120" font-family="ui-monospace,monospace" font-size="14" fill="${c.text}">${escapeXml(project.language || '')}</text>
    ${tags}${sampleLabel(mode)}</g>`, css);
}

async function renderProjectsHeading(mode) {
  const c = COLORS[mode];
  return cardShell(1280, 60, mode, `<text x="40" y="38" font-family="ui-monospace,monospace" font-size="18" fill="${c.secondary}">projects</text>`);
}

async function renderLink(label, mode) {
  const c = COLORS[mode];
  const css = `.build{animation:cycle 11s ease-in-out infinite}@keyframes cycle{0%{opacity:0}10%{opacity:1}80%{opacity:1}90%{opacity:0}100%{opacity:0}}`;
  return cardShell(300, 80, mode, `<g class="build">
    <rect x="8" y="8" width="284" height="64" rx="10" fill="${c.card}" stroke="${c.border}"/>
    <text x="150" y="48" font-family="ui-monospace,monospace" font-size="18" fill="${c.text}" text-anchor="middle">${escapeXml(label)}</text></g>`, css);
}

async function renderFooter(mode) {
  const c = COLORS[mode];
  let bar = '';
  for (let i = 0; i < 40; i++) {
    const delay = (0.3 + i * 0.04).toFixed(2);
    const level = Math.min(4, Math.floor(i / 10) + 1);
    bar += `<rect x="${40 + i * 30}" y="55" width="24" height="16" rx="2" fill="${c.squares[level]}" class="bar" style="animation-delay:${delay}s"/>`;
  }
  const css = `.bar{opacity:0;animation:fill .3s ease-out forwards}@keyframes fill{to{opacity:1}}
.build{animation:cycle 10s ease-in-out infinite}@keyframes cycle{0%{opacity:0}12%{opacity:1}75%{opacity:1}88%{opacity:0}100%{opacity:0}}`;
  return cardShell(1280, 120, mode, `<g class="build">
    <text x="40" y="36" font-family="ui-monospace,monospace" font-size="16" fill="${c.secondary}">git push origin main</text>
    ${bar}
    <text x="40" y="100" font-family="ui-monospace,monospace" font-size="16" fill="${c.accent}">Everything up-to-date</text></g>`, css);
}

async function main() {
  await mkdir(CARDS_DIR, { recursive: true });
  const modes = ['light', 'dark'];
  const files = {};

  for (const mode of modes) {
    console.log(`Rendering ${mode} cards…`);
    files[`header-${mode}`] = await renderHeader(mode);
    files[`about-${mode}`] = await renderAbout(mode);
    files[`stack-${mode}`] = await renderStack(mode);
    files[`stats-${mode}`] = await renderStats(mode);
    files[`languages-${mode}`] = await renderLanguages(mode);
    files[`streak-${mode}`] = await renderStreak(mode);
    files[`projects-heading-${mode}`] = await renderProjectsHeading(mode);
    for (let i = 0; i < 4; i++) {
      const p = CONFIG.projects[i] || { name: `project-${i+1}`, description: '', language: '', tags: [] };
      files[`project-${i+1}-${mode}`] = await renderProjectCard(p, mode);
    }
    files[`link-instagram-${mode}`] = await renderLink('Instagram', mode);
    files[`link-github-${mode}`] = await renderLink('GitHub', mode);
    files[`link-linkedin-${mode}`] = await renderLink('LinkedIn', mode);
    files[`link-email-${mode}`] = await renderLink('Email', mode);
    files[`footer-${mode}`] = await renderFooter(mode);
  }

  for (const [name, svg] of Object.entries(files)) {
    await writeFile(join(CARDS_DIR, `${name}.svg`), svg);
  }
  console.log(`Wrote ${Object.keys(files).length} SVG cards`);

  const pic = (name, alt, width = '100%') =>
    `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <img src="profile/cards/${name}-light.svg" alt="${alt}" width="${width}" />
</picture>`;

  const projectLinks = (CONFIG.projects || []).map((p, i) =>
    `<a href="${p.url || '#'}">${pic(`project-${i+1}`, p.name, '49%')}</a>`
  ).join('\n');

  const linkButtons = [
    { key: 'instagram', label: 'Instagram' },
    { key: 'github', label: 'GitHub' },
    { key: 'linkedin', label: 'LinkedIn' },
    { key: 'email', label: 'Email' },
  ].map(l => `<a href="${CONFIG.links?.[l.key] || '#'}">${pic(`link-${l.key}`, l.label, '23%')}</a>`).join('\n');

  const readme = `<!-- Profile README generated by profile/render.mjs – do not edit by hand -->
<div align="center">

${pic('header', `${CONFIG.shortName} – header`)}

${pic('about', 'About me – git log')}

${pic('stack', 'Tech stack')}

${pic('stats', 'GitHub stats', '49%')}
${pic('languages', 'Languages', '49%')}

${pic('streak', 'Contribution streak')}

${pic('projects-heading', 'Projects')}

${projectLinks}

${linkButtons}

${pic('footer', 'Footer')}

</div>
`;

  await writeFile(join(ROOT, 'README.md'), readme);
  console.log('Wrote README.md');
}

main().catch(err => { console.error(err); process.exit(1); });