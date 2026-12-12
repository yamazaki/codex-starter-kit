import path from 'node:path';
import fs from 'node:fs';
import {artifactDigest, upstreamAcceptedPlan} from './upstream-release-candidate.mjs';
import {behaviorArtifactHashes} from './behavior-version.mjs';

export const workflowVersion = '0.81.3-codex.1';
export const notificationVersion = '0.81.3-codex.2';
const notificationPlan = 'docs/testing/notification-release-evidence.json';
const notificationChanges = ['scripts/auto-update.mjs','tests/update-windows-command.test.mjs'];
export const workflowPlan = 'docs/testing/upstream-0813-release-evidence.json';
const target = 'b3ac1bc1e1ec2f5c579cfe26c90681a8266b06b4';
const previous = '475212e627d490c57e593693c049a98cabe76b59';
const controls = ['command-map','config-map','feature-map','permissions-map','fidelity-contract'].map(n=>'porting/'+n+'.json');
const instructions = [
  'agents/planner.toml', 'skills/verification-loop/SKILL.md', 'skills/prompt-patterns/SKILL.md',
  'skills/starter-kit-workflows/references/commands/plan.md',
  'skills/starter-kit-workflows/references/commands/verify.md'
].map(p=>'distribution/files/common/'+p);
const reviewed = () => [
  ...instructions, ...controls, 'upstream/source.json', 'upstream/ledger/0.81.3.md',
  'porting/upstream-0813-delta.json', 'tests/workflows-0813.test.mjs', upstreamAcceptedPlan,
  'release/automatic-update-compatibility.json', 'docs/work/release/REL-0008-upstream-0813.md'
];

export function workflowHashes(base) {
  return Object.fromEntries(reviewed().map(p=>[p,artifactDigest(base,p)]));
}

// Only the five instructions and the fidelity inventory may differ in the payload.
// The older evidence refers to the original files and is tested independently.
export function validWorkflowRelease(base, manifest, version = workflowVersion) {
  const revision = version === notificationVersion;
  if (revision && !validNotificationEvidence(base, manifest)) return false;
  if (!revision && version !== workflowVersion) return false;
  const read = p => JSON.parse(fs.readFileSync(path.join(base,p)));
  artifactDigest(base,workflowPlan);
  artifactDigest(base,'release/'+workflowVersion+'.json');
  if (revision) manifest = read('release/'+workflowVersion+'.json');
  const plan = read(workflowPlan);
  if (manifest.status !== 'accepted' || manifest.releaseVersion !== workflowVersion ||
      manifest.upstream?.version !== '0.81.3' || manifest.upstream.commit !== target ||
      manifest.upstream.acceptedBaseCommit !== previous || manifest.acceptance?.ownerAccepted !== true ||
      manifest.acceptance.acceptedDate !== '2026-12-12' ||
      manifest.acceptance.evidence !== 'docs/work/release/REL-0008-upstream-0813.md' ||
      manifest.behaviorEvidence?.status !== 'confirmed' || manifest.behaviorEvidence.plan !== workflowPlan ||
      plan.schemaVersion !== 1 || plan.targetVersion !== workflowVersion || plan.targetCommit !== target ||
      plan.newModelRuns !== 0 || plan.ownerAccepted !== true ||
      JSON.stringify(workflowHashes(base)) !== JSON.stringify(plan.artifacts)) return false;

  const source = read('upstream/source.json');
  const delta = read('porting/upstream-0813-delta.json');
  if (source.lastAcceptedCommit !== target || source.lastScannedCommit !== target ||
      delta.targetCommit !== target || delta.baseCommit !== previous || delta.commits.length !== 10 ||
      delta.commits.at(-1) !== target || delta.changes.length !== 34 ||
      new Set(delta.changes.map(c=>c.path)).size !== 34) return false;
  for (const change of delta.changes) {
    const rule = delta.requirements.find(r=>r.id===change.requirement);
    if (!rule?.reason || rule.disposition !== (change.targets.length ? 'ADAPT' : 'DROP')) return false;
    for (const file of change.targets) artifactDigest(base,file);
  }
  const prior = read(upstreamAcceptedPlan);
  for (const p of instructions) {
    if (artifactDigest(base,'porting/baselines/0.79.2-codex.1/'+p) !== prior.historicalArtifacts[p]) return false;
  }
  const current = behaviorArtifactHashes(base);
  const expected = {...prior.historicalArtifacts};
  for (const p of [...instructions,'porting/fidelity-contract.json']) expected[p] = plan.artifacts[p];
  if (JSON.stringify(current) !== JSON.stringify(expected)) return false;
  for (const [p,hash] of Object.entries({...prior.runtimeArtifacts,...prior.adaptedTests,...prior.reviewArtifacts})) {
    const original = revision && notificationChanges.includes(p)
      ? 'porting/baselines/'+workflowVersion+'/'+p : p;
    if (artifactDigest(base,original) !== hash) return false;
  }
  return true;
}

function validNotificationEvidence(base, manifest) {
  const record = 'docs/work/release/REL-0009-notifications.md';
  artifactDigest(base,'release/'+notificationVersion+'.json');
  artifactDigest(base,notificationPlan);
  const proof = JSON.parse(fs.readFileSync(path.join(base,notificationPlan)));
  if (manifest.schemaVersion !== 1 || manifest.releaseVersion !== notificationVersion ||
      manifest.status !== 'accepted' || manifest.acceptance?.ownerAccepted !== true ||
      manifest.acceptance.evidence !== record || manifest.acceptance.acceptedDate !== '2026-12-12' ||
      manifest.upstream?.version !== '0.81.3' || manifest.upstream.commit !== target ||
      manifest.upstream.acceptedBaseCommit !== target ||
      manifest.behaviorEvidence?.status !== 'confirmed' || manifest.behaviorEvidence.plan !== notificationPlan ||
      proof.schemaVersion !== 1 || proof.sourceVersion !== workflowVersion ||
      proof.targetVersion !== notificationVersion || proof.status !== 'reviewed' ||
      proof.upstreamCommit !== target || proof.newModelRuns !== 0) return false;
  const files = [...notificationChanges, 'tests/update-notification.test.mjs', workflowPlan, record];
  return files.length === Object.keys(proof.artifacts).length &&
    files.every(p => artifactDigest(base,p) === proof.artifacts[p]);
}
