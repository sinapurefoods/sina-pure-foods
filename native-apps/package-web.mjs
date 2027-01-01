import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// These repository assets are binary ICO files despite their historical .b64 filenames.
// Read and copy their bytes directly; decoding them as Base64 corrupts the ICO header.
const MAIN_ICON = await fs.readFile(path.join(root, 'native-apps/windows-main-icon.ico.b64'));
const DAILY_ICON = await fs.readFile(path.join(root, 'native-apps/windows-daily-icon.ico.b64'));

const jobs = [
  { source: 'index.html', target: 'android-app/app/src/main/assets/main', desktop: 'native-apps/resources/main', name: 'main' },
  { source: 'daily-app/index.html', target: 'android-app/app/src/main/assets/daily', desktop: 'native-apps/resources/daily', name: 'daily' }
];

for (const job of jobs) {
  const html = await fs.readFile(path.join(root, job.source), 'utf8');
  const matches = [...html.matchAll(/<script\\s+type=["']module["']\\s*>([\\s\\S]*?)<\\/script>/gi)];
  if (matches.length !== 1) throw new Error(job.source + ': expected exactly one inline module script, found ' + matches.length);
  const entry = path.join(root, 'native-apps', '.generated-' + job.name + '.mjs');
  await fs.writeFile(entry, matches[0][1], 'utf8');
  const result = await build({ entryPoints: [entry], bundle: true, write: false, platform: 'browser', format: 'esm', target: ['chrome120'], minify: false, sourcemap: false });
  await fs.rm(entry, { force: true });
  const bundled = result.outputFiles[0].text;
  // Keep the bundled module inline for local Android WebView and desktop loading.
  const replacement = '<script type="module">\\n' + bundled + '\\n</script>';
  const packaged = html.replace(matches[0][0], replacement);
  // Desktop apps use a same-origin local API proxy to avoid CORS failures on random localhost ports.
  const desktopPackaged = packaged.replace(/(['"])https:\\/\\/sina-pure-api-2026\\.sinapurefoods\\.workers\\.dev\\1/g, 'location.origin');
  if (desktopPackaged === packaged) throw new Error(job.source + ': API endpoint was not found for desktop proxying');
  for (const out of [job.target, job.desktop]) {
    await fs.mkdir(path.join(root, out), { recursive: true });
    await fs.writeFile(path.join(root, out, 'index.html'), out === job.desktop ? desktopPackaged : packaged, 'utf8');
  }
  const iconDir = job.name === 'main' ? 'icons' : 'daily-app/icons';
  for (const out of [job.target, job.desktop]) {
    const dest = path.join(root, out, 'icons');
    await fs.rm(dest, { recursive: true, force: true });
    await fs.cp(path.join(root, iconDir), dest, { recursive: true });
  }
  const manifest = job.name === 'main' ? 'manifest.webmanifest' : 'daily-app/manifest.webmanifest';
  for (const out of [job.target, job.desktop]) {
    await fs.copyFile(path.join(root, manifest), path.join(root, out, 'manifest.webmanifest'));
  }
  const iconBytes = job.name === 'main' ? MAIN_ICON : DAILY_ICON;
  await fs.writeFile(path.join(root, job.desktop, 'app.ico'), iconBytes);
  console.log('Bundled ' + job.source + ' -> ' + job.target + ' and ' + job.desktop);
}
