const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico');

async function main() {
  const root = path.resolve(__dirname, '..');
  const out = path.join(__dirname, 'assets');
  await fs.mkdir(out, { recursive: true });

  const mainPng = path.join(root, 'icons', 'icon-512.png');
  const mainIco = await pngToIco(mainPng);
  await fs.writeFile(path.join(out, 'daftar-hesab.ico'), mainIco);

  const dailySvg = await fs.readFile(path.join(root, 'daily-app', 'icon.svg'));
  const dailyPng = await sharp(dailySvg).resize(512, 512).png().toBuffer();
  const dailyIco = await pngToIco(dailyPng);
  await fs.writeFile(path.join(out, 'daily-ledger.ico'), dailyIco);
}
main().catch(error => { console.error(error); process.exit(1); });
