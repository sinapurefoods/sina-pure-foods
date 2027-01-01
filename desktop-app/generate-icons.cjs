const fs = require('node:fs/promises');
const path = require('node:path');
const pngToIco = require('png-to-ico');

async function make(source, destination) {
  const input = path.resolve(__dirname, source);
  const output = path.resolve(__dirname, destination);
  await fs.mkdir(path.dirname(output), { recursive: true });
  const ico = await pngToIco(input);
  await fs.writeFile(output, ico);
}

(async () => {
  await make('../icons/icon-512.png', 'assets/main.ico');
  await make('../daily-app/icons/icon-512.png', 'assets/daily.ico');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
