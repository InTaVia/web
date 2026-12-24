import { promises as fs } from 'fs';
import path from 'path';

import { log } from '@stefanprobst/log';

/**
 * `maplibre-gl` loads its worker from a url, which it cannot detect when it is bundled.
 *
 * @see https://maplibre.org/maplibre-gl-js/docs/#installation
 */
const fileName = 'maplibre-gl-worker.mjs';

async function generate() {
  await fs.copyFile(
    path.join(process.cwd(), 'node_modules', 'maplibre-gl', 'dist', fileName),
    path.join(process.cwd(), 'public', fileName),
  );
}

generate()
  .then(() => {
    log.success('Successfully copied maplibre-gl worker.');
  })
  .catch((error) => {
    log.error('Failed to copy maplibre-gl worker.\n', String(error));
    process.exitCode = 1;
  });
