---
name: verification-loop
description: Run a comprehensive verification loop for completed Codex code or configuration changes before handoff, commit, or pull request creation.
---

# Verification Loop Skill

A comprehensive verification system for Codex changes.

## When to Use

Invoke this skill:
- After completing a feature or significant code change
- Before creating a PR
- When you want to ensure quality gates pass
- After refactoring

## Verification Phases

Default to full. Apply the mode below before selecting checks. On a blocking failure report the failure and give reasons for checks left unrun. Only make repairs within the authorized scope.

Pick the right command for each phase from the project's own configuration (package.json scripts, Makefile, CI workflow, etc.). The commands below are examples, not prescriptions. Summarize long output instead of pasting it verbatim.

### Phase 1: Build Verification
Check that the project builds. Examples: `npm run build`, `cargo check`, `go build ./...`, `shellcheck -S warning *.sh`.

If the build fails, stop dependent checks and report the blocker.

### Phase 2: Type Check
Run the project's type checker if it has one. Examples: `npx tsc --noEmit` (TypeScript), `pyright .` or `mypy .` (Python).

Report all type errors. Stop dependent checks on critical errors.

### Phase 3: Lint Check
Run the project's linter. Examples: `npm run lint`, `ruff check .`, `shellcheck`.

### Phase 4: Test Suite
Run the project's test suite, with coverage if available. Examples: `npm test -- --coverage`, `pytest --cov`, `bash tests/run-unit-tests.sh`.

Report:
- Total tests: X
- Passed: X
- Failed: X
- Coverage: X% (against the project's target)

### Change Set (used by Phases 5 and 6)
Review the same change set in both phases:
- Tracked changes, staged and unstaged: `git diff HEAD --stat` and `git diff HEAD`
- Untracked files: `git ls-files --others --exclude-standard` (read each one)
- pre-commit: also `git diff --cached` — this is what the next commit contains
- pre-pr: also `git diff <base>...HEAD` against the PR base branch

Read file contents locally. Redact sensitive values from all evidence. If a required diff cannot be obtained, report the affected review as NOT RUN with the reason.

### Phase 5: Security Scan
Check for leaked secrets in the change set:
- If a dedicated scanner is available (gitleaks, trufflehog), use it.
- Otherwise, use the available secure-change-review skill or manually inspect the change set.
- At minimum, review the added lines of the change set for credentials, tokens, and keys. Do not report PASS based on a repository-wide grep.

Also check for leftover debug output (e.g., `console.log`, `print`) in the changed files.

### Phase 6: Diff Review
Review each file in the change set for:
- Unintended changes
- Missing error handling
- Potential edge cases

Listing the diff is not a review: report PASS only with the files and line ranges you read and what you found.

## Modes and Verdict

Checks in scope per mode: `quick` = Build (+ Types if the project has a type checker); `pre-commit` = Build, Types, Lint, Tests, Security; `full` and `pre-pr` = all six phases.

Each check gets one status:
- `PASS` / `FAIL` — the check ran.
- `NOT RUN` — in scope but not executed; give the reason.
- `N/A` — the project has no such mechanism; give the reason.
- `SKIPPED (mode)` — out of scope for this mode; does not affect the verdict.

If the index differs from the working tree (pre-commit), tests ran against the working tree: say so in the evidence, and mark in-scope checks that could not cover the staged content `NOT RUN` (reason: index differs from working tree).

Overall verdict:

| Condition | Overall |
|---|---|
| Any in-scope check is FAIL | FAIL |
| No FAIL, but an in-scope check is NOT RUN | INCOMPLETE |
| Every in-scope check is PASS or N/A with a reason | PASS |

PR readiness is judged only in `pre-pr`. Report `READY for PR` only when all of these hold; otherwise `NOT READY`:
- Overall is PASS.
- The base branch was identified and `git diff <base>...HEAD` was covered by Security and Diff. Base unknown -> NOT READY.
- `git status --porcelain` was empty when verifying, so results do not depend on uncommitted edits. Dirty tree -> NOT READY.
- The verified commit SHA is in the report. SHA not recorded -> NOT READY.

`quick`, `full`, and `pre-commit` do not judge PR readiness.

## Output Format

Back each status with evidence:
- Automated check: `<command> -> <key output line>`.
- Review (Security without a scanner, Diff): the files and line ranges read, and the concrete findings.
- UI change: if the project's test runner or a browser tool produced screenshots or traces, give their repository-relative paths. If none were produced, list the visual check under Not verified. Never require a tool the project does not have.

```
VERIFICATION REPORT
==================
Mode:      [quick|full|pre-commit|pre-pr]
Commit:    <SHA> (working tree clean: yes/no)

Build:     [status] — evidence: ...
Types:     [status] — evidence: ...
Lint:      [status] — evidence: ...
Tests:     [status] (X/Y passed, Z% coverage) — evidence: ...
Security:  [status] — evidence: ...
Diff:      [status] (X files) — evidence: ...

Overall:   [PASS|FAIL|INCOMPLETE]
PR:        [READY for PR|NOT READY|not judged in this mode]

Commands run:
- ...
Not verified (reason):
- ...
Residual risk:
- ...
Issues to Fix:
1. ...
```

## Integration with Hooks

This skill complements repository automation and Hooks but provides deeper verification.
Hooks catch issues immediately; this skill provides comprehensive review.
If you need periodic automated re-verification, use an approved Hook or automation; instructions in this skill body cannot schedule themselves.
