# code-review-kit

A single Claude Code **plugin** that bundles three things which work together:

| Component | File | What it does |
|-----------|------|--------------|
| **Skill** | `skills/my-code-review/SKILL.md` | Reviews a diff / files across correctness, security, readability, performance, and tests; reports `file:line` findings ranked by severity with concrete fixes. Named `my-code-review` so it doesn't collide with the built-in `/code-review`. |
| **Subagent** | `agents/code-reviewer.md` | A read-only reviewer (`tools: Read, Grep, Glob, Bash, Skill`) whose first step is to invoke the `my-code-review` skill and follow it as its playbook. |
| **Hook** | `hooks/hooks.json` + `hooks/pre-commit-check.js` | A `PreToolUse` hook scoped with `"if": "Bash(git commit*)"`. Before a `git commit` runs, it executes npm `lint` → `build` → `test`; on the first failure it blocks the commit (`permissionDecision: "deny"`) with the failing output. Scripts absent from `package.json` are skipped. |

## Install (local marketplace)

This directory is both a single-plugin **marketplace** (`.claude-plugin/marketplace.json`)
and the **plugin** itself (`.claude-plugin/plugin.json`). To use it:

```
/plugin marketplace add C:\Users\heroc\OneDrive\desktop\JSH_Lecture_Projects_P1Ch1\code-review-kit
/plugin install code-review-kit@jsh-lecture-marketplace
```

Then restart Claude Code (or reload) so the skill, agent, and hook register.

## How the pieces differ from the in-project `.claude/` copies

- The hook script resolves the project being committed from `CLAUDE_PROJECT_DIR`
  / cwd (not `__dirname`), because a plugin is installed outside the project it
  acts on. The `.claude/` copy in the host project uses `__dirname` instead.
- `hooks/hooks.json` points at the script with `${CLAUDE_PLUGIN_ROOT}`, which
  Claude Code substitutes with this plugin's install path at runtime.

## Notes

- The hook only fires on `git commit`, so the target project must be a git repo.
- Once installed via the plugin, you can delete the host project's local
  `.claude/skills`, `.claude/agents`, and the pre-commit hook from
  `.claude/settings.json` to avoid running both copies.
