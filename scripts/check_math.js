#!/usr/bin/env node
/* Render every TeX snippet in js/data.js with the bundled KaTeX.
 *
 * Mirrors renderMath()'s delimiter regex and trailing control-space guard
 * from js/app.js, so it catches source snippets KaTeX would reject before
 * a student ever opens the question.
 *
 * Usage: node scripts/check_math.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const katex = require(path.join(ROOT, 'vendor', 'katex', 'katex.min.js'));
const src = fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8');
const prefix = 'window.AMC_DATA = ';
const start = src.indexOf(prefix) + prefix.length;
const end = src.lastIndexOf(';');
const data = JSON.parse(src.slice(start, end).replace(/<\\\//g, '</'));

const RE = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g;
const stats = { fields: 0, formulas: 0, inline: 0, display: 0, leftover: 0 };
const errors = [];

function test(field, raw, qid) {
  stats.fields++;
  RE.lastIndex = 0;
  let m;
  while ((m = RE.exec(raw))) {
    const display = m[2] !== undefined;
    let tex = (display ? m[2] : m[1]).trim();
    if (/\\$/.test(tex) && tex.match(/\\+$/)[0].length % 2 === 1) tex += ' ';
    stats.formulas++;
    if (display) stats.display++; else stats.inline++;
    try {
      katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'ignore', trust: false });
    } catch (e) {
      errors.push(`${qid} ${field} [${tex.slice(0, 100)}] :: ${String(e.message || e).slice(0, 160)}`);
    }
  }
  const rest = raw.replace(RE, '');
  if (rest.indexOf('\\(') !== -1 || rest.indexOf('\\[') !== -1) {
    stats.leftover++;
    errors.push(`${qid} ${field}: delimiter left unmatched by renderMath regex`);
  }
}

for (const qid of Object.keys(data.questions)) {
  const q = data.questions[qid];
  test('question', q.question, qid);
  test('solution', q.solution, qid);
  for (const k of Object.keys(q.choices)) test('choice' + k, q.choices[k], qid);
  q.hints.forEach((h, i) => test('hint' + (i + 1), h, qid));
}

console.log(`KaTeX ${katex.version}: checked ${stats.formulas} formulas ` +
  `(${stats.inline} inline, ${stats.display} display) across ${stats.fields} fields`);
if (errors.length) {
  console.error(`FAILED: ${errors.length} problem(s)`);
  errors.slice(0, 30).forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
console.log('OK — every formula renders with the bundled KaTeX');
