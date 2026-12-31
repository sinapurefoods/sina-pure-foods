import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const jobs = [
  { source: 'index.html', target: 'android-app/app/src/main/assets/main', desktop: 'desktop/resources/main', name: 'main' },
  { source: 'daily-app/index.html', target: 'android-app/app/src/main/assets/daily', desktop: 'desktop/resources/daily', name: 'daily' }
];

for (const job of jobs) {
  const html = await fs.readFile(path.join(root, job.source), 'utf8');
  const matches = [...html.matchAll(/<script\s+type=["']module["']\s*>([\s\S]*?)<\/script>/gi)];
  if (matches.length !== 1) throw new Error(`${job.source}: expected exactly one inline module script, found ${matches.length}`);
  const entry = path.join(root, 'native-apps', `.generated-${job.name}.mjs`);
  await fs.writeFile(entry, matches[0][1], 'utf8');
  const result = await build({ entryPoints: [entry], bundle: true, write: false, platform: 'browser', format: 'esm', target: ['chrome120'], minify: false, sourcemap: false });
  await fs.rm(entry, { force: true });
  const bundled = result.outputFiles[0].text;
  const replacement = `<script type="module" src="./native-auth-sync.js"></script>`;
  const packaged = html.replace(matches[0][0], replacement);
  for (const out of [job.target, job.desktop]) {
    await fs.mkdir(path.join(root, out), { recursive: true });
    await fs.writeFile(path.join(root, out, 'index.html'), packaged, 'utf8');
    await fs.writeFile(path.join(root, out, 'native-auth-sync.js'), bundled, 'utf8');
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
  console.log(`Bundled ${job.source} -> ${job.target} and ${job.desktop}`);
}
