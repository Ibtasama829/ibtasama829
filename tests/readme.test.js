const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');

const PALETTE = ['FBFAF7', 'FFFFFF', '1C1C1A', '6B6B66', 'E6E4DC', '0F6E56', 'E1F5EE', '5DCAA5'];
const ALLOWED_LINKS = [
  'mailto:ibtisama829@gmail.com',
  'https://www.linkedin.com/in/ibtasam-ali-411361251',
  'https://ibtasama829.github.io',
  'https://github.com/Ibtasama829/automation-portfolio/tree/main/01-lead-reply',
  'https://youtu.be/EK-uuSz1uL0',
  'https://github.com/Ibtasama829/automation-portfolio',
];
const ALLOWED_IMAGE_HOSTS = [
  'img.shields.io',
  'readme-typing-svg.demolab.com',
  'skillicons.dev',
  'komarev.com',
];

function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}

test('sections appear in order', () => {
  const headings = [
    "## What I can automate for you",
    "## Automations & business tools I've built",
    '## Tools I use',
    '## Also built',
    '## How I work',
    "## Let's talk",
  ];
  const lines = readme.split(/\r?\n/);
  let last = -1;
  for (const h of headings) {
    const idxs = lines.map((l, i) => (l.trim() === h ? i : -1)).filter((i) => i >= 0);
    assert.strictEqual(idxs.length, 1, `heading "${h}" should appear exactly once`);
    assert.ok(idxs[0] > last, `heading "${h}" is out of order`);
    last = idxs[0];
  }
});

test('banner is first and full width', () => {
  const m = readme.match(/<img\b[^>]*>/i);
  assert.ok(m, 'no <img> found');
  const tag = m[0];
  assert.match(tag, /src="\.\/assets\/banner\.svg"/);
  assert.match(tag, /width="100%"/);
  assert.match(tag, /alt="[^"]+"/);
});

test('contact badges', () => {
  for (const link of [
    'mailto:ibtisama829@gmail.com',
    'https://www.linkedin.com/in/ibtasam-ali-411361251',
    'https://ibtasama829.github.io',
  ]) {
    assert.ok(
      countOccurrences(readme, `href="${link}"`) >= 2,
      `${link} should be linked at least twice`
    );
  }
});

test('only allowed links', () => {
  const targets = [];
  for (const m of readme.matchAll(/href=(?:"([^"]*)"|'([^']*)')/g)) targets.push(m[1] !== undefined ? m[1] : m[2]);
  for (const m of readme.matchAll(/(^|[^!])\[[^\]]*\]\(([^)\s]+)[^)]*\)/g)) targets.push(m[2]);
  assert.ok(targets.length > 0);
  for (const t of targets) {
    assert.ok(ALLOWED_LINKS.includes(t), `link not allowed: ${t}`);
  }
});

test('only allowed image hosts', () => {
  const urls = [];
  for (const m of readme.matchAll(/\b(?:src|srcset)="([^"]*)"/g)) urls.push(m[1]);
  assert.ok(urls.length > 0);
  for (const u of urls) {
    if (u.startsWith('./assets/')) continue;
    assert.match(u, /^https:\/\//, `image must be https: ${u}`);
    const host = new URL(u.replace(/&amp;/g, '&')).hostname;
    assert.ok(ALLOWED_IMAGE_HOSTS.includes(host), `image host not allowed: ${host}`);
  }
});

test('palette only in badge colours', () => {
  const urls = [...readme.matchAll(/\b(?:src|srcset)="(https:\/\/[^"]*)"/g)].map((m) => m[1]);
  const found = [];
  for (const u of urls) {
    if (!/img\.shields\.io|readme-typing-svg|komarev\.com/.test(u)) continue;
    for (const m of u.matchAll(/(?:color|Color|bg|background)=([0-9A-Fa-f]{6})(?![0-9A-Za-z])/g)) found.push(m[1]);
    for (const m of u.matchAll(/-([0-9A-Fa-f]{6})(?=[?.&]|$)/g)) found.push(m[1]);
  }
  assert.ok(found.length > 0, 'expected some colours in badge URLs');
  for (const c of found) {
    assert.ok(PALETTE.includes(c.toUpperCase()), `colour not in palette: ${c}`);
  }
});

test('dark mode typing text', () => {
  const pictures = [...readme.matchAll(/<picture>[\s\S]*?<\/picture>/gi)].map((m) => m[0]);
  const ok = pictures.some((p) => {
    const src = p.match(/<source\b[^>]*media="\(prefers-color-scheme: dark\)"[^>]*>/i);
    const img = p.match(/<img\b[^>]*>/i);
    if (!src || !img) return false;
    const srcset = src[0].match(/srcset="([^"]*)"/);
    const imgSrc = img[0].match(/src="([^"]*)"/);
    if (!srcset || !imgSrc) return false;
    return (
      srcset[1].startsWith('https://readme-typing-svg.demolab.com') &&
      imgSrc[1].startsWith('https://readme-typing-svg.demolab.com') &&
      /color=5DCAA5/.test(srcset[1]) &&
      /color=0F6E56/.test(imgSrc[1])
    );
  });
  assert.ok(ok, 'no matching <picture> with dark-mode typing text');
});

test('projects and statuses', () => {
  const projects = {
    'Instant lead reply': 'Live',
    'Gym Manager': 'In progress',
    KnitTrack: 'Built',
    SignVerse: 'In progress',
    Clipper: 'In progress',
  };
  for (const [name, status] of Object.entries(projects)) {
    assert.ok(readme.includes(name), `${name} missing`);
    const h = `<h3>${name}</h3>`;
    const i = readme.indexOf(h);
    assert.ok(i >= 0, `${h} heading missing`);
    const after = readme.slice(i + h.length, i + h.length + 200);
    assert.ok(after.includes(`<b>Status: ${status}</b>`), `${name} should be followed by status "${status}"`);
  }
});

test('lead reply proof', () => {
  assert.ok(readme.includes('https://youtu.be/EK-uuSz1uL0'));
  assert.ok(readme.includes('01-lead-reply'));
});

test('SignVerse honesty', () => {
  assert.match(readme, /fingerspelling/i);
  assert.ok(!/full ASL translation/i.test(readme));
  assert.ok(!/translates sign language/i.test(readme));
});

test('privacy and hype', () => {
  const phone1 = /(\+92|0)3\d{2}[- ]?\d{7}/;
  const phone2 = /(?:\+?92|\b0)[\s-]?3\d{2}[\s-]?\d{3}[\s-]?\d{4}/;
  for (const s of ['0300-1234567', '+92 300 1234567', '0300 123 4567']) {
    assert.ok(phone1.test(s) || phone2.test(s), `phone regex self-check failed: ${s}`);
  }
  assert.ok(phone2.test('+92 300 1234567') && phone2.test('0300 123 4567'), 'phone2 self-check');
  assert.ok(!phone1.test(readme), 'phone-like number found');
  assert.ok(!phone2.test(readme), 'phone-like number found (spaced)');
  assert.ok(!/\d{5}-\d{7}-\d/.test(readme), 'CNIC digits found');
  assert.ok(!readme.includes('CNIC'));
  for (const w of ['expert', 'guru', '10x', 'world-class']) {
    assert.ok(!readme.toLowerCase().includes(w), `hype word found: ${w}`);
  }
});

test('no stats widgets', () => {
  for (const w of ['github-readme-stats', 'github-profile-trophy', 'streak-stats', 'activity-graph', 'snk']) {
    assert.ok(!readme.includes(w), `stats widget found: ${w}`);
  }
});

test('no leftovers', () => {
  for (const w of ['your-email-here', 'Coming Soon', 'Fun Fact', 'TODO', 'lorem']) {
    assert.ok(!readme.toLowerCase().includes(w.toLowerCase()), `leftover found: ${w}`);
  }
});

test('every img has alt text', () => {
  const imgs = readme.match(/<img\b[^>]*>/gi) || [];
  assert.ok(imgs.length > 0);
  for (const tag of imgs) assert.match(tag, /\balt="[^"]+"/, `missing alt: ${tag.slice(0, 80)}`);
});

test('no auto-send claims', () => {
  const low = readme.toLowerCase();
  for (const w of ['you do nothing', 'i reply to your leads', 'goes out by email', 'weekly report']) {
    assert.ok(!low.includes(w), `claim found: ${w}`);
  }
});

test('no linkedin logo param (icon removed from simple-icons)', () => {
  assert.ok(!readme.includes('logo=linkedin'));
});
