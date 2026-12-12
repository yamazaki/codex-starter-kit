import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {notification} from '../scripts/auto-update.mjs';
import {automaticFixture} from './helpers/automatic-apply-fixture.mjs';
import {rollbackDistribution} from '../scripts/distribution-lib.mjs';

const repo = path.resolve(import.meta.dirname,'..');
const sample = {
  previousVersion:'0.79.2-codex.1',version:'0.81.3-codex.1',status:'updated',
  summary:{ADD:0,UPDATE:5,SAME:59,PRESERVE:1},language:'ja',
  snapshotId:'hidden-id',changes:[{target:'hidden-target'}]
};

test('startup shows only version, count and release notes in the selected language', () => {
  assert.equal(notification(sample), [
    '✅ Codex Starter Kit を自動更新しました',
    '0.79.2-codex.1 → 0.81.3-codex.1',
    '5ファイルを更新しました。',
    'リリースノート https://github.com/yamazaki/codex-starter-kit/releases/tag/v0.81.3-codex.1'
  ].join('\n'));
  assert.match(notification({...sample, language:'en', summary:{ADD:1,UPDATE:2}}),/Updated 3 files\./);
  assert.match(notification({...sample, language:'en', status:'preview',summary:{ADD:0,UPDATE:1}}),/update available.*1 file would change\./s);
  assert.doesNotMatch(notification({...sample,summary:{ADD:0,UPDATE:0}}), /0ファイル/);
  for (const status of ['current','disabled','throttled']) assert.equal(notification({status}),null);
});

test('each successful automatic update emits one message even on successive checks', async t => {
  const f = await automaticFixture(t);
  const file = p => path.join(f.source,p);
  const meta = name => path.join(f.metadata,name+'.json');
  const manifest = () => JSON.parse(fs.readFileSync(meta('manifest')));
  // Inject only the offline release resolver into an isolated, registered runner.
  const engine = file('scripts/lib/kit-update.mjs');
  const code = fs.readFileSync(engine,'utf8');
  assert.ok(code.includes('acquire=acquireRelease'));
  fs.writeFileSync(engine,code.replace('acquire=acquireRelease','acquire=()=>({root:'+JSON.stringify(f.source)+'})'));
  fs.copyFileSync(path.join(repo,'scripts/auto-update.mjs'),file('scripts/auto-update.mjs'));
  f.runKitUpdate(f.roots,{localRoot:f.source,registration:'enable'});
  const start = () => {
    const child = spawnSync(process.execPath,[
      path.join(f.roots.codexHome,'hooks/codex-starter-kit/updater/scripts/auto-update.mjs'),
      '--home',path.dirname(f.roots.agentsHome),'--codex-home',f.roots.codexHome,'--expected-auto-mode','apply'
    ],{encoding:'utf8',timeout:15000});
    assert.equal(child.status,0,child.stderr);
    assert.equal(child.stderr,'');
    return child.stdout.trim();
  };
  for (const next of ['0.81.3-codex.2','0.81.3-codex.3']) {
    const old = manifest();
    fs.writeFileSync(file('VERSION'),next+'\n');
    fs.appendFileSync(file('distribution/files/common/skills/prompt-patterns/SKILL.md'),'\nFixture update.\n');
    if (fs.existsSync(meta('update-check'))) {
      assert.equal(start(),'');
      assert.equal(manifest().kitVersion,old.kitVersion);
      fs.writeFileSync(meta('update-check'),JSON.stringify({checkedAt:Date.now()-3601000}));
    }
    const output = JSON.parse(start());
    assert.deepEqual(Object.keys(output),['systemMessage']);
    assert.ok(output.systemMessage.includes(old.kitVersion+' → '+next));
    assert.match(output.systemMessage,/1ファイルを更新しました/);
    assert.equal(manifest().kitVersion,next);
    assert.equal(start(),'');
    if (next.endsWith('.3')) {
      rollbackDistribution(manifest().lastSnapshotId,f.roots);
      assert.deepEqual(manifest(),old);
    }
  }
});

test('the previous runner upgrades only the notification script without changing Hook trust inputs', async t => {
  const f = await automaticFixture(t);
  const file = p => path.join(f.source,p);
  const manifest = () => JSON.parse(fs.readFileSync(path.join(f.metadata,'manifest.json')));
  const hooks = () => fs.readFileSync(path.join(f.roots.codexHome,'hooks.json'));
  const prefix = 'hooks/codex-starter-kit/updater/';
  const script = 'scripts/auto-update.mjs';
  const runner = path.join(f.roots.codexHome,prefix,script);
  fs.writeFileSync(file('VERSION'),'0.81.3-codex.1\n');
  f.runKitUpdate(f.roots,{localRoot:f.source});
  const before = manifest();
  const hookDefinition = hooks();
  assert.deepEqual(fs.readFileSync(runner),fs.readFileSync(path.join(repo,'porting/baselines/0.81.3-codex.1',script)));
  fs.writeFileSync(file('VERSION'),'0.81.3-codex.2\n');
  fs.copyFileSync(path.join(repo,script),file(script));
  const result = f.runKitUpdate(f.roots,{automatic:true,acquire:f.acquire});
  assert.equal(result.status,'updated');
  assert.deepEqual(result.changes.map(c=>[c.action,c.target]),[['UPDATE',prefix+script]]);
  assert.equal(result.hookReview,false);
  assert.deepEqual(hooks(),hookDefinition);
  assert.deepEqual(fs.readFileSync(runner),fs.readFileSync(path.join(repo,script)));
  assert.equal(f.runKitUpdate(f.roots,{localRoot:f.source}).status,'current');
  rollbackDistribution(result.snapshotId,f.roots);
  assert.deepEqual(manifest(),before);
});
