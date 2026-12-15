import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commonChecks, read, size, walk } from './common.mjs';

commonChecks({ redirect: "location.replace(location.origin+'/#3d-pipeline')", parentTarget: 'location.origin' });

test('Titel, Untertitel, Pflichthinweis zu Blender', () => {
  const h = read('index.html');
  assert.match(h, /Luport 3D Pipeline/);
  assert.match(h, /KI-gesteuerte 3D-Produktion mit Blender/);
  assert.match(h, /Nicht mit der Blender Foundation verbunden\. Blender ist eine Marke der Blender Foundation\./);
});

test('Namen und Aussagen: kein früherer Projektname, kein Repo-Link, keine Installationsbefehle, nicht Open Source, keine Drittanbieter-Namen', () => {
  const h = read('index.html');
  // gesperrte Begriffe zusammengesetzt, damit sie nicht im Klartext im Repo stehen
  const ban = (...parts) => new RegExp(parts.join(''), 'i');
  assert.ok(!ban('blender', '[- ]?', 'gpt').test(h));
  assert.ok(!/github\.com/i.test(h));
  assert.ok(!/git clone|pip install|npm install|install\.py|python3 /i.test(h));
  assert.ok(!/open[- ]source/i.test(h));
  assert.ok(!ban('open', 'ai|co', 'dex|chat', 'gpt').test(h));
  assert.ok(!ban('mixa', 'mo|blender', 'kit|cur', 'ly').test(h));
  assert.ok(!/<img[^>]*blender[-_]?logo/i.test(h));
});

test('ehrliche Grenzen: Linux, Blender 5.2.2, keine Filmqualität; Kosten nur wie belegt', () => {
  const h = read('index.html');
  assert.match(h, /Linux/);
  assert.match(h, /5\.2\.2/);
  assert.match(h, /Filmqualität/);
  assert.match(h, /ohne Lizenz- oder Abokosten für Software und Assets/);
  assert.match(h, /MCP/);
  assert.match(h, /Poly Haven/);
  assert.match(h, /ambientCG/);
  assert.match(h, /Prüfsumm/);
});

test('Medien: nur die freigegebenen Dateien, Größen eingehalten', () => {
  const files = walk().filter((f) => /\.(png|jpe?g|webp|gif|mp4|svg)$/i.test(f)).map((f) => f.replace(/.*\/3d-pipeline\//, ''));
  assert.deepEqual(files.sort(), ['media/composition-v001.webp', 'media/composition-v002.webp', 'media/composition-v003.webp', 'media/landscape-test.mp4', 'media/landscape-test.webp']);
  assert.ok(size('media/landscape-test.webp') <= 300 * 1024);
  assert.ok(size('media/landscape-test.mp4') <= 2 * 1024 * 1024);
  for (const n of [1, 2, 3]) assert.ok(size(`media/composition-v00${n}.webp`) <= 150 * 1024);
});

test('Video: stumm, Schleife, playsinline, Poster, alle Bilder mit Alt-Text', () => {
  const h = read('index.html');
  const v = /<video\b[^>]*>/.exec(h)?.[0] ?? '';
  for (const a of ['muted', 'loop', 'playsinline', 'poster="media/landscape-test.webp"']) assert.ok(v.includes(a), a);
  assert.ok(h.includes('src="media/landscape-test.mp4"'));
  assert.ok(!/<video[^>]*\bautoplay\b[^>]*>(?![^<]*muted)/.test(h) || v.includes('muted'));
  for (const m of h.matchAll(/<img\b[^>]*>/g)) assert.match(m[0], /alt="[^"]+"/);
  assert.match(h, /composition-v001\.webp/);
  assert.match(h, /composition-v003\.webp/);
});

test('Herkunft der Beispielszene: prozedural, keine externen Assets', () => {
  const h = read('index.html');
  assert.match(h, /prozedural/);
  assert.match(h, /procedural/);
  assert.match(h, /Testszene/);
});
