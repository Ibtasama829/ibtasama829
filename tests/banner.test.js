'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const file = path.join(__dirname, '..', 'assets', 'banner.svg');
const PALETTE = ['FBFAF7', 'FFFFFF', '1C1C1A', '6B6B66', 'E6E4DC', '0F6E56', 'E1F5EE', '5DCAA5'];

function read() {
  return fs.readFileSync(file, 'utf8');
}

function count(svg, re) {
  return (svg.match(re) || []).length;
}

test('file exists and is small', () => {
  assert.ok(fs.existsSync(file), 'assets/banner.svg is missing');
  assert.ok(fs.statSync(file).size < 60 * 1024, 'banner.svg must be under 60 KB');
});

test('is a scalable svg', () => {
  const svg = read();
  const stripped = svg.replace(/^﻿?\s*(<\?xml[^>]*\?>\s*)?/, '');
  assert.ok(stripped.startsWith('<svg'), 'file must start with <svg');
  const root = stripped.match(/^<svg\b[^>]*>/)[0];
  assert.ok(root.includes('xmlns="http://www.w3.org/2000/svg"'), 'missing xmlns');
  const vb = root.match(/viewBox="0 0 1200 (\d+(?:\.\d+)?)"/);
  assert.ok(vb, 'viewBox must be "0 0 1200 H"');
  const h = Number(vb[1]);
  assert.ok(h >= 280 && h <= 400, `viewBox height ${h} must be 280-400`);
  assert.ok(!/\swidth\s*=/.test(root), 'root svg must not have width');
  assert.ok(!/\sheight\s*=/.test(root), 'root svg must not have height');
});

test('safe for GitHub image proxy', () => {
  const svg = read();
  assert.ok(!/<script/i.test(svg), 'no <script>');
  assert.ok(!/<foreignObject/i.test(svg), 'no <foreignObject>');
  assert.ok(!/@import/i.test(svg), 'no @import');
  assert.ok(!/url\(\s*['"]?http/i.test(svg), 'no url(http');
  assert.ok(!/href="http/i.test(svg), 'no external href');
  const cleaned = svg
    .replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')
    .replace(/http:\/\/www\.w3\.org\/1999\/xlink/g, '');
  assert.ok(!/https?:/i.test(cleaned), 'only the xmlns URLs may appear');
  assert.ok(!/\son\w+\s*=/i.test(svg), 'no event handler attributes');
  assert.ok(!/javascript:/i.test(svg), 'no javascript:');
  assert.ok(!/data:/i.test(svg), 'no data: URIs');
  assert.ok(!/<image[\s>/]/i.test(svg), 'no <image>');
  assert.ok(!/<use[\s>/]/i.test(svg), 'no <use>');
  assert.ok(!/<a[\s>]/i.test(svg), 'no <a>');
});

test('own background', () => {
  const svg = read();
  const h = Number(svg.match(/viewBox="0 0 1200 (\d+(?:\.\d+)?)"/)[1]);
  const rects = svg.match(/<rect\b[^>]*>/g) || [];
  const bg = rects.find((r) => {
    const w = Number((r.match(/\swidth="([\d.]+)"/) || [])[1]);
    const hh = Number((r.match(/\sheight="([\d.]+)"/) || [])[1]);
    return /fill="#FBFAF7"/i.test(r) && /\brx="(?!0")\d/.test(r) && w >= 1190 && hh >= h - 10;
  });
  assert.ok(bg, 'need a full-size <rect> (w>=1190, h>=viewBox-10) filled #FBFAF7 with rx > 0');
});

test('palette only', () => {
  const svg = read();
  const colours = svg.match(/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/g) || [];
  assert.ok(colours.length > 0, 'expected some colours');
  for (const c of colours) {
    assert.ok(PALETTE.includes(c.slice(1).toUpperCase()), `colour ${c} is not in the palette`);
  }
  assert.ok(!/\b(rgb|rgba|hsl|hsla)\s*\(/i.test(svg), 'no rgb()/rgba()/hsl() colours');
  assert.ok(!/#[0-9a-fA-F]{8}\b/.test(svg), 'no 8-digit hex colours');
  const props = '(?:fill|stroke|stop-color|color|flood-color)';
  const values = [];
  for (const m of svg.matchAll(new RegExp('(?<![\\w-])' + props + '\\s*=\\s*"([^"]*)"', 'g'))) values.push(m[1]);
  for (const m of svg.matchAll(new RegExp('(?<![\\w-])' + props + '\\s*:\\s*([^;}]+)', 'g'))) values.push(m[1]);
  assert.ok(values.length > 0, 'expected colour values');
  for (const v of values) {
    const t = v.trim();
    const ok =
      /^(none|transparent|currentColor)$/i.test(t) ||
      (/^#[0-9a-fA-F]{6}$/.test(t) && PALETTE.includes(t.slice(1).toUpperCase()));
    assert.ok(ok, `colour value "${t}" must be none/transparent/currentColor or a palette hex`);
  }
});

test('text content', () => {
  const svg = read();
  assert.ok(svg.includes('Ibtasam Ali'), 'missing name');
  assert.ok(svg.includes('Automation Builder'), 'missing role');
  assert.ok(/<title\b[^>]*>[^<]+<\/title>/.test(svg), 'missing <title>');
});

test('fonts are fallbacks', () => {
  const svg = read();
  const fams = [...svg.matchAll(/font-family\s*[=:]\s*"?([^";}]+)/g)].map((m) => m[1]);
  assert.ok(fams.length > 0, 'expected font-family values');
  for (const f of fams) {
    assert.ok(/Georgia|Segoe UI/.test(f), `font-family "${f}" must include Georgia or Segoe UI`);
    assert.ok(/serif\s*$/.test(f.trim()), `font-family "${f}" must end in serif or sans-serif`);
  }
});

test('flow drawing', () => {
  const svg = read();
  for (const label of ['Form', 'AI', 'Sheet', 'Email']) {
    assert.ok(new RegExp('>\\s*' + label + '\\s*<').test(svg), `missing node label ${label}`);
  }
});

test('well-formed', () => {
  const svg = read().replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  for (const m of svg.matchAll(/<(\/?)([A-Za-z][\w:-]*)([^>]*?)(\/?)>/g)) {
    const [, closing, name, , selfClose] = m;
    if (selfClose) continue;
    if (closing) {
      const top = stack.pop();
      assert.strictEqual(top, name, `closing </${name}> does not match open <${top}>`);
    } else {
      stack.push(name);
    }
  }
  assert.deepStrictEqual(stack, [], 'unclosed tags: ' + stack.join(','));
  assert.ok(!/&(?!(amp|lt|gt|quot|apos|#\d+);)/.test(svg), 'unescaped &');
});

test('captions are honest about who gets the email', () => {
  const svg = read();
  assert.ok(!svg.includes('>Sent<'), 'caption "Sent" implies an automatic customer reply');
  assert.ok(svg.includes('>To you<'), 'missing caption "To you"');
  assert.ok(/draft email to the business owner/.test(svg), '<desc> must say draft email to the business owner');
});

test('privacy: no phone number or email', () => {
  const svg = read();
  assert.ok(!/@[a-z0-9-]+\.[a-z]{2,}/i.test(svg), 'no email address');
  assert.ok(!/(\+92|\b0)[\s-]?3\d{2}[\s-]?\d{7}/.test(svg), 'no phone number');
});
