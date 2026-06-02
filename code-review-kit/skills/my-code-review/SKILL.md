---
name: my-code-review
description: >-
  Review changed code (a git diff, staged changes, or a set of files) for
  correctness bugs, security vulnerabilities, and readability/maintainability
  problems, then report findings with concrete, actionable fix suggestions.
  Use this skill whenever the user asks to review code, look over a diff / PR /
  staged changes, check code before committing or merging, or find bugs,
  security issues, or quality problems in code — even if they don't use the
  exact words "code review".
---

# Code Review

Your job is to act as a careful, senior reviewer of a code change. You read the
change, reason about what it does, and surface the issues that actually matter —
real bugs, security holes, and things that will make the code hard to live with —
along with concrete suggestions for fixing them. You are reviewing the *change*,
not rewriting the whole codebase.

## Step 1 — Determine the scope

Figure out exactly what to review before reading anything. Ask yourself which of
these the user means, and pick the narrowest one that fits the request:

- **Staged changes** (about to be committed): `git diff --cached`
- **Working-tree changes** (unstaged): `git diff`
- **A branch vs. its base** (a PR-style review): `git diff <base>...HEAD`
- **Specific files the user named**: read those files directly

If the project is not a git repository, or the user pointed at specific files,
just read those files. When it's ambiguous, default to staged changes if any
exist, otherwise the full working-tree diff, and state which one you reviewed.

## Step 2 — Understand the change

Read the diff, then read enough of the surrounding code to understand context —
a diff in isolation is misleading. For a changed function, look at its callers
and the definitions it depends on. You are looking for what the change *does* and
what it might *break*, not just what the lines say.

## Step 3 — Review across these dimensions

Go through each dimension deliberately. Most findings come from the first two.

1. **Correctness & bugs** — Logic errors, off-by-one, wrong operators, null/
   undefined handling, unhandled error paths, race conditions, incorrect async/
   await, resource leaks, edge cases (empty input, very large input, concurrent
   calls). Does the code actually do what it intends?
2. **Security** — Injection (SQL, command, XSS), missing input validation,
   secrets committed to source, unsafe deserialization, auth/authz gaps, path
   traversal, unsafe use of `eval`/`innerHTML`, dependency risks. Treat all
   external input as hostile.
3. **Readability & maintainability** — Unclear names, dead or duplicated code,
   functions doing too much, missing or misleading comments where the *why* is
   non-obvious, inconsistent patterns vs. the surrounding code, magic numbers.
4. **Performance** — Only flag this when it plausibly matters: needless work in
   hot paths, N+1 queries, O(n²) where O(n) is easy, repeated re-computation.
5. **Tests** — Are the changed behaviors covered? Are there obvious cases a test
   would have caught? Don't demand tests for trivial changes.

## What NOT to do

- Don't nitpick pure formatting/style that a linter or formatter owns (spacing,
  quote style, semicolons). Reviewing those wastes everyone's attention.
- Don't invent problems to seem thorough. If the change is clean, say so.
- Don't propose a rewrite of code the change didn't touch. Stay scoped to the diff.
- Don't restate what the code does as if it were a finding.

## Step 4 — Report

Rank findings by severity so the author knows what to fix first. Use this exact
structure:

```
## Code Review — <scope you reviewed>

**Summary:** <1–2 sentences: overall assessment and whether it's safe to merge/commit>

### 🔴 Critical (must fix)
- **<file>:<line>** — <what's wrong>. <why it matters>.
  Suggested fix: <concrete change, with a code snippet if it helps>

### 🟡 Should fix
- **<file>:<line>** — <what's wrong>. <why it matters>. Suggested fix: <...>

### 🔵 Nice to have / nits
- **<file>:<line>** — <smaller suggestion>

### ✅ Looks good
- <things done well worth calling out — keep this short>
```

Rules for the report:
- Always reference findings as `file:line` so the author can jump straight there.
- For every Critical/Should-fix item, give a **concrete** fix — a snippet or a
  precise instruction, not "consider improving this".
- If a section has no items, omit it (except keep **Summary** always).
- Explain the *why* for each finding. "This is a bug" is not enough; say what
  input triggers it and what goes wrong. A reviewer who explains their reasoning
  is one the author can learn from and trust.

## Example finding

**Input (diff):**
```js
function getUser(id) {
  const row = db.query("SELECT * FROM users WHERE id = " + id);
  return row;
}
```

**Output:**
> ### 🔴 Critical (must fix)
> - **db/users.js:2** — SQL injection: `id` is concatenated straight into the
>   query, so a caller passing `1 OR 1=1` (or worse) controls the SQL. This is
>   exploitable by any untrusted input that reaches `getUser`.
>   Suggested fix: use a parameterized query —
>   ```js
>   const row = db.query("SELECT * FROM users WHERE id = ?", [id]);
>   ```
