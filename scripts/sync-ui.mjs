// Copies the bridge and the UI kit from extension-sdk into every app that has a ui/ folder.
// A package has to carry its own code. Run it after updating the SDK, then raise the apps' versions.
import { copyFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { root } from './lib.mjs';

const sdk = resolve(process.env.SAMAN_EXT_SDK ?? join(root, '..', 'extension-sdk'));
const files = ['bridge/bridge.js', 'ui/saman-ui.js', 'ui/saman-ui.css', 'ui/LICENSE-heroui.txt', 'ui/LICENSE-tailwindcss.txt'];

for (const dir of readdirSync(join(root, 'apps'))) {
  const ui = join(root, 'apps', dir, 'ui');
  if (!existsSync(ui)) continue;
  for (const file of files) copyFileSync(join(sdk, file), join(ui, file.split('/')[1]));
  console.log(`apps/${dir}/ui updated`);
}
