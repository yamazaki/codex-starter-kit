import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {createDistributionPlan, applyDistributionPlan, rollbackDistribution} from '../scripts/distribution-lib.mjs';

const repo = path.resolve(import.meta.dirname, '..');
const root = 'distribution/files/common/';
const commands = root + 'skills/starter-kit-workflows/references/commands/';
const read = p => fs.readFileSync(path.join(repo, p), 'utf8');
const skill = read(root+'skills/verification-loop/SKILL.md');
function temporary(t) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'workflow-0813-')));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}

test('planner and local fallback both start with checkable outcomes', () => {
  const entry = read(commands+'plan.md');
  const planner = read(root+'agents/planner.toml');
  assert.match(planner, /sandbox_mode = "read-only"/);
  assert.match(entry, /unavailable or delegation is not authorized/);
  assert.match(entry, /eval.md/);
  for (const doc of [entry, planner]) {
    const output = doc.split('## Output')[1];
    assert.match(output, /Done criteria.*?\[human-check\].*?Non-goals and guardrails.*?Verification.*?Files or modules likely affected.*?Steps.*?only where order.*?Risks, assumptions, and open questions/s);
    assert.doesNotMatch(doc, /Proposed steps|step-by-step/);
  }
  assert.match(read(root+'skills/prompt-patterns/SKILL.md'),/Goal-and-Check Brief.*Goal:.*Guardrails:.*Done:.*Check:.*Escalate when:.*Preserve approval.*missing check first.*sequencing carries risk/s);
});

test('verification contract distinguishes incomplete coverage from failure and readiness', () => {
  const entry = read(commands+'verify.md');
  assert.match(entry, /commands run.*not verified.*reason.*residual risk.*not available.*INCOMPLETE/s);
  assert.doesNotMatch(entry, /Overall PASS\/FAIL/);
  for (const rule of ['quick` = Build', 'pre-commit` = Build, Types, Lint, Tests, Security',
    'full` and `pre-pr` = all six phases', 'SKIPPED (mode)', 'N/A with a reason',
    'Any in-scope check is FAIL | FAIL', 'No FAIL, but an in-scope check is NOT RUN | INCOMPLETE',
    'PR readiness is judged only in `pre-pr`', 'Overall is PASS', 'Base unknown -> NOT READY',
    'Dirty tree -> NOT READY', 'SHA not recorded -> NOT READY', 'index differs from working tree',
    'key output line', 'files and line ranges', 'Not verified (reason)', 'Residual risk',
    'repository-relative paths', 'Redact sensitive values']) assert.ok(skill.includes(rule), rule);
});

test('documented Git checks expose committed, staged, unstaged and untracked changes', t => {
  const cwd = temporary(t);
  const git = (...args) => execFileSync('git',args,{cwd,encoding:'utf8'});
  const check = cmd => {
    assert.ok(skill.includes('`git '+cmd+'`'));
    return git(...cmd.replace('<base>','baseline').split(' '));
  };
  git('init','-q','--template=','--initial-branch=main');
  const save = value => fs.writeFileSync(path.join(cwd,'file'),value+'\n');
  for (const value of ['first','second']) {
    save(value);
    git('add','file');
    git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','commit.gpgsign=false','commit','-qm',value);
    if(value==='first') git('branch','baseline');
  }
  assert.match(check('diff <base>...HEAD'),/\+second/);
  assert.equal(check('status --porcelain'),'');
  fs.writeFileSync(path.join(cwd,'new file'),'fixture');
  assert.match(check('ls-files --others --exclude-standard'),/new file/);
  save('staged');
  git('add','file');
  save('unstaged');
  assert.match(check('diff HEAD'),/\+unstaged/);
  assert.match(check('diff --cached'),/\+staged/);
  assert.match(check('status --porcelain'),/MM file/);
});

test('isolated 0.79.2 payload upgrades exactly five instructions and rolls back', t => {
  const dir = temporary(t);
  const roots = {codexHome:path.join(dir,'codex'),agentsHome:path.join(dir,'home/.agents')};
  const old = path.join(dir,'old');
  fs.cpSync(path.join(repo,'distribution'),path.join(old,'distribution'),{recursive:true});
  fs.cpSync(path.join(repo,'porting/baselines/0.79.2-codex.1/distribution'),path.join(old,'distribution'),{recursive:true});
  const plan = (base,kitVersion) => createDistributionPlan({catalogPath:path.join(base,'distribution/catalog.json'),roots,
    selection:{profile:'standard',language:'ja',components:[]},kitVersion});
  applyDistributionPlan(plan(old,'0.79.2-codex.1'),roots);
  const next = () => plan(repo,'0.81.3-codex.1');
  assert.equal(next().summary.UPDATE,5);
  const result = applyDistributionPlan(next(),roots);
  assert.equal(next().summary.UPDATE,0);
  rollbackDistribution(result.snapshotId,roots);
  assert.equal(next().summary.UPDATE,5);
});
