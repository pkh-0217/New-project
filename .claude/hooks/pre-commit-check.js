#!/usr/bin/env node
/**
 * Pre-commit check hook — Claude Code PreToolUse (Bash matcher).
 *
 * Scoped to `git commit` via `"if": "Bash(git commit*)"` in
 * .claude/settings.json, this runs lint -> build -> test (npm scripts) BEFORE
 * the commit is allowed to execute. If any *defined* script fails, the commit
 * is blocked and the failing output is fed back to Claude so it can fix things.
 * Scripts that aren't present in package.json are skipped, so the hook is
 * harmless on a project that hasn't set all three up yet.
 *
 * Uses the exec form (command: "node", args: [...]) so it runs the same way on
 * Windows, macOS, and Linux without depending on a particular shell.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Project root is two levels up from .claude/hooks/. Resolving from __dirname
// (not the cwd) keeps the checks correct no matter where the hook is invoked.
const projectRoot = path.resolve(__dirname, '..', '..');

// Best-effort drain of the hook payload on stdin so the pipe never breaks.
try { fs.readFileSync(0, 'utf8'); } catch (_) { /* no stdin is fine */ }

function block(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: reason,
    },
  }));
  process.exit(0);
}

function pass(message) {
  // No permissionDecision => the normal permission flow continues and the
  // commit proceeds. We only surface a short status message to the user.
  process.stdout.write(JSON.stringify({ systemMessage: message, suppressOutput: true }));
  process.exit(0);
}

let scripts = {};
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
  scripts = pkg.scripts || {};
} catch (_) {
  pass('pre-commit: no package.json found — skipping lint/build/test.');
}

// Run in this order; stop and block on the first failure.
const steps = ['lint', 'build', 'test'];
const ran = [];

for (const name of steps) {
  if (!scripts[name]) continue; // not configured -> skip silently
  const cmd = name === 'test' ? 'npm test' : `npm run ${name}`;
  try {
    execSync(cmd, { cwd: projectRoot, stdio: 'pipe' });
    ran.push(name);
  } catch (err) {
    const out = `${err.stdout ? err.stdout.toString() : ''}${err.stderr ? err.stderr.toString() : ''}`.trim();
    block(
      `🚫 커밋 차단 — "${name}" 단계 실패. 커밋 전에 아래 문제를 고쳐주세요:\n\n` +
      `${out.slice(-3000) || '(출력 없음)'}`
    );
  }
}

pass(ran.length
  ? `✅ 프리커밋 통과: ${ran.join(', ')}`
  : 'pre-commit: lint/build/test 스크립트가 없어 건너뜀.');
