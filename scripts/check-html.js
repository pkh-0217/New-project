#!/usr/bin/env node
/**
 * Minimal HTML lint for the single-file app.
 *
 * Real enough to catch structural breakage (so the pre-commit hook has
 * something meaningful to gate on), cheap enough to need zero dependencies.
 * Swap in htmlhint / eslint-plugin-html later for a fuller check.
 */
const fs = require('fs');
const path = require('path');

const file = path.resolve(__dirname, '..', 'index.html');

let html = '';
try {
  html = fs.readFileSync(file, 'utf8');
} catch (_) {
  console.error(`lint: cannot read ${file}`);
  process.exit(1);
}

const problems = [];

if (!/<!doctype html>/i.test(html)) {
  problems.push('missing <!DOCTYPE html>');
}

// Check that the core structural tags are balanced. Patterns require a space or
// '>' after the tag name so <head> does not collide with <header>.
for (const tag of ['html', 'head', 'body']) {
  const opens = (html.match(new RegExp(`<${tag}[\\s>]`, 'gi')) || []).length;
  const closes = (html.match(new RegExp(`</${tag}\\s*>`, 'gi')) || []).length;
  if (opens !== closes) {
    problems.push(`unbalanced <${tag}> / </${tag}> (${opens} open vs ${closes} close)`);
  }
}

if (problems.length) {
  console.error('lint: index.html has problems:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

console.log('lint: index.html looks well-formed ✅');
