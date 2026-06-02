# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-file 🍅 Pomodoro timer + to-do MVP (`index.html`) that doubles as a teaching project for Claude Code extensibility — the `.claude/` directory contains a custom skill, a subagent, and a pre-commit hook that are themselves part of the subject matter, not just dev tooling.

## Commands

- **Run the app:** open `index.html` directly in a browser. There is no dev server, build step, or install — it is plain HTML/CSS/vanilla JS with zero dependencies and works offline.
- **Lint:** `npm run lint` — runs `scripts/check-html.js`, a dependency-free structural check of `index.html`.
- **Build:** `npm run build` — placeholder (echoes a message). There is nothing to bundle for a single HTML file; replace when a real build is needed.
- **Test:** `npm test` — placeholder. No real tests yet, so there is no single-test command.

## Architecture

### `index.html` (the app)
Everything lives in one file: `<style>` for layout/colors/the SVG progress ring, markup for the timer + task list, and a `<script>` holding all logic. Key things to know before editing:

- **State is a handful of module-level variables** in the script: `mode` (`'focus' | 'break'`), `remainingSeconds`, `running`, `pomoCount`, and `tasks[]`. There is no framework — `renderTimer()` and `renderTasks()` are called manually after any state change.
- **Timer durations are the `DURATIONS` constant** at the top of the script (`{ focus: 25*60, break: 5*60 }`, in seconds). Change values there to adjust lengths — and temporarily shrink them (e.g. to 5s) to test auto mode-switch / alarm / 🍅 count quickly.
- **Persistence** is `localStorage` under keys `pomodoro_tasks` and `pomodoro_count`, via `save()` / `load()`. The completed-pomodoro count and the task list survive reload; the running timer does not.
- Focus↔break auto-transitions in `completePhase()`, which also fires a Web Audio beep (`beep()`) and a browser `Notification` (permission requested on first start).

### `.claude/` (Claude Code customizations — also the project's teaching content)
- **Pre-commit hook** — `.claude/settings.json` registers a `PreToolUse` hook on `Bash`, scoped with `"if": "Bash(git commit*)"`, that runs `.claude/hooks/pre-commit-check.js`. That script runs npm `lint` → `build` → `test` in order; on the first failure it returns `permissionDecision: "deny"` (blocking the commit) with the failing output; on success it emits only a `systemMessage` so the normal permission flow proceeds. **Scripts absent from `package.json` are skipped**, and it resolves the project root from `__dirname`, not the cwd. This is the Claude-hook equivalent of a git pre-commit hook.
- **Skill** — `.claude/skills/my-code-review/SKILL.md`. Reviews a diff/files across correctness, security, readability, performance, tests and reports `file:line` findings ranked by severity with concrete fixes. Named `my-code-review` **deliberately** to avoid colliding with Claude Code's built-in `/code-review` skill — keep this distinction if renaming.
- **Subagent** — `.claude/agents/code-reviewer.md`. A read-only reviewer (`tools: Read, Grep, Glob, Bash, Skill`) whose first step is to invoke the `my-code-review` skill and follow it as its playbook. The agent name (`code-reviewer`) and the skill name (`my-code-review`) are intentionally different.

## Gotchas

- **Not a git repository yet.** The pre-commit hook only fires on `git commit`, so `git init` is required before it can run live. New/edited `.claude/settings.json` also needs a session restart or one open of `/hooks` before the watcher loads it.
- **`scripts/check-html.js` hard-codes the path `../index.html`.** If you rename or move the app file, update that path. Its tag-balance regex requires a space or `>` after the tag name (e.g. `<head[\s>]`) specifically so `<head>` is not double-counted against `<header>` — preserve that if you extend it.
