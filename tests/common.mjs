// Gemeinsame Prüfungen für Detailseiten (im iframe der Startseite, keine externen Requests).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const read = (p) => readFileSync(join(root, p), 'utf8');
export const size = (p) => statSync(join(root, p)).size;
export function walk(dir = root, out = []) {
  for (const n of readdirSync(dir)) {
    if (n === '.git' || n === 'node_modules') continue;
    const f = join(dir, n);
    statSync(f).isDirectory() ? walk(f, out) : out.push(f);
  }
  return out;
}
export const textFiles = () => walk().filter((f) => /\.(html|css|js|mjs|md|json|yml|txt)$/.test(f) || f.endsWith('.gitignore') || f.endsWith('CNAME'));

// Muster zusammengesetzt, damit der persönliche Pfad nicht im Klartext im Repo steht
const SECRET = new RegExp(['/home/', 'luport', '-dev|BEGIN [A-Z ]*PRIVATE KEY|ghp_[A-Za-z0-9]{20}|sk-[A-Za-z0-9]{20}'].join(''));

export function commonChecks({ redirect, parentTarget }) {
  test('index.html: eingebettet ohne eigene Navigation, Direktaufruf öffnet den Viewer', () => {
    const h = read('index.html');
    assert.match(h, /className\+=' embedded'/);
    assert.match(h, /window\.self!==window\.top/);
    assert.ok(h.includes(redirect), `Weiterleitung fehlt: ${redirect}`);
    assert.match(h, /luport:height/);
    assert.match(h, /luport:lang/);
    assert.match(h, /ResizeObserver/);
    assert.ok(h.includes(parentTarget), `Ziel-Origin fehlt: ${parentTarget}`);
    assert.match(read('css/detail-base.css'), /html\.embedded \.topbar\{display:none\}/);
  });

  test('Marke Luport verlinkt auf luport.de, Impressum und Datenschutz zentral', () => {
    const h = read('index.html');
    assert.match(h, /<a class="brand" href="https:\/\/luport\.de\/" target="_top">/);
    assert.ok(h.includes('href="https://luport.de/impressum.html" target="_top"'));
    assert.ok(h.includes('href="https://luport.de/datenschutz.html" target="_top"'));
  });

  test('DE und EN gleich oft vorhanden', () => {
    const h = read('index.html');
    const de = (h.match(/data-lang="de"/g) || []).length;
    const en = (h.match(/data-lang="en"/g) || []).length;
    assert.ok(de > 10 && de === en, `de=${de} en=${en}`);
  });

  test('keine externen Requests beim Laden', () => {
    for (const f of walk().filter((x) => /\.(html|css)$/.test(x))) {
      const t = readFileSync(f, 'utf8');
      for (const m of t.matchAll(/\b(?:src|poster)="([^"]*)"/g)) assert.ok(!/^(https?:)?\/\//.test(m[1]), `${f}: ${m[0]}`);
      for (const m of t.matchAll(/<link\b[^>]*\bhref="([^"]*)"/g)) assert.ok(!/^(https?:)?\/\//.test(m[1]), `${f}: ${m[0]}`);
      for (const m of t.matchAll(/url\(\s*['"]?([^'")]*)/g)) assert.ok(!/^(https?:)?\/\//.test(m[1]), `${f}: url ${m[1]}`);
      assert.ok(!/@import/.test(t), f);
    }
    const h = read('index.html');
    assert.ok(!/<script\b[^>]*\bsrc=/i.test(h), 'keine externen Skripte');
    assert.ok(!/fonts\.(googleapis|gstatic)|cdn\.|analytics|gtag|matomo/i.test(h));
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|new WebSocket/.test(h));
  });

  test('README: Urheberhinweis, .gitignore mit .env', () => {
    assert.match(read('README.md'), /© Fabrizio La Verde \/ Luport\. Alle Rechte vorbehalten\./);
    assert.match(read('README.md'), /© Fabrizio La Verde \/ Luport\. All rights reserved\./);
    assert.match(read('.gitignore'), /^\.env$/m);
  });

  test('keine Zugangsdaten oder persönlichen Pfade im Repo', () => {
    for (const f of textFiles()) {
      if (f.includes('/tests/')) continue;
      const t = readFileSync(f, 'utf8');
      assert.ok(!SECRET.test(t), f);
    }
  });
}
