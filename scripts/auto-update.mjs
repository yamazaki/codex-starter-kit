#!/usr/bin/env node
import path from 'node:path';
import {resolveInstallRoots} from './install-paths.mjs';
import {installedState, runKitUpdate, readUpdateConfig, RELEASE_REPOSITORY} from './lib/kit-update.mjs';
import {parseUpdateArguments} from './update.mjs';

export function autoUpdateMain(args) {
  const options = parseUpdateArguments(args);
  if (options.configure || options.fromLocal || options.hook || options.check || options.register) {
    throw Error('automatic entry accepts target roots only');
  }
  const roots = resolveInstallRoots({
    platform: process.platform,
    home: options.home ?? process.env.HOME ?? process.env.USERPROFILE,
    codexHome: options.codexHome ?? process.env.CODEX_HOME ?? null
  });
  const mode = readUpdateConfig(roots).autoMode;
  if (mode === 'off') return {status:'disabled'};
  if (!['check','apply'].includes(options.expectedAutoMode) || mode !== options.expectedAutoMode) {
    throw Error('automatic mode changed; regenerate and review Hook definition');
  }
  // Read the selected locale and old version before the updater replaces its manifest.
  const {manifest} = installedState(roots);
  const result = runKitUpdate(roots, {automatic:true});
  return {...result, previousVersion:manifest.kitVersion, language:manifest.selection?.language};
}

export function notification(result) {
  if (['disabled','current','throttled'].includes(result.status)) return null;
  const {status, previousVersion, version, summary, language} = result;
  const applied = status === 'updated';
  if (!applied && status !== 'preview') throw Error('unknown automatic update result');
  const count = summary.ADD + summary.UPDATE;
  const url = 'https://github.com/' + RELEASE_REPOSITORY + '/releases/tag/v' + version;
  const versions = previousVersion + ' → ' + version;
  if (language === 'en') {
    const title = applied ? '✅ Codex Starter Kit updated automatically' : 'Codex Starter Kit update available';
    const files = count === 1 ? 'file' : 'files';
    const details = applied ? 'Updated ' + count + ' ' + files + '.' : count + ' ' + files + ' would change.';
    return title + '\n' + versions + (count ? '\n' + details : '') + '\nRelease notes: ' + url;
  }
  const title = applied ? '✅ Codex Starter Kit を自動更新しました' : 'Codex Starter Kit の更新があります';
  const details = applied ? 'ファイルを更新しました。' : 'ファイルが更新対象です。';
  return title + '\n' + versions + (count ? '\n' + count + details : '') + '\nリリースノート ' + url;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  try {
    const systemMessage = notification(autoUpdateMain(process.argv.slice(2)));
    if (systemMessage) console.log(JSON.stringify({systemMessage}));
  } catch (error) {
    const message={systemMessage:'Codex Starter Kit automatic update stopped. Run update.mjs --check to inspect configuration, conflicts or recovery.'};
    if(error.installationLock||error.automaticPolicy)message.systemMessage+=' '+error.message;
    // Background check hooks cannot block. A synchronous apply hook can stop
    // startup when an interrupted transaction cannot be declared consistent.
    let options={};try{options=parseUpdateArguments(process.argv.slice(2));}catch{}
    if(error.updateIncomplete&&options.expectedAutoMode==='apply'){message.continue=false;message.stopReason='Incomplete starter-kit update requires reviewed recovery before this session continues.';}
    console.log(JSON.stringify(message));
  }
}
