import fs from 'node:fs';
import path from 'node:path';

export function historical05File(root, relative) {
  // Files unchanged until 0.81.3 have their first archived copy at 0.79.2.
  for (const version of ['0.78.1-codex.5', '0.79.2-codex.1']) {
    const file = path.join(root, 'porting/baselines', version, relative);
    if (fs.existsSync(file)) return file;
  }
  return path.join(root, relative);
}
