// Builds assets/tray.ico (several sizes) from assets/icon.png, so Windows can pick a sharp
// tray icon for every display scale (16 px at 100 %, 20 at 125 %, 24 at 150 %, 32 at 200 % ...).
// Usage: npx electron scripts/make-tray-icon.js
const { app, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

const SIZES = [16, 20, 24, 32, 40, 48, 64];
const root = path.join(__dirname, '..');

app.whenReady().then(() => {
  const src = nativeImage.createFromPath(path.join(root, 'assets', 'icon.png'));
  const pngs = SIZES.map((s) => src.resize({ width: s, height: s, quality: 'best' }).toPNG());

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(SIZES.length, 4);

  let offset = 6 + 16 * SIZES.length;
  const entries = SIZES.map((s, i) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(s, 0); // width
    e.writeUInt8(s, 1); // height
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(pngs[i].length, 8);
    e.writeUInt32LE(offset, 12);
    offset += pngs[i].length;
    return e;
  });

  const out = path.join(root, 'assets', 'tray.ico');
  fs.writeFileSync(out, Buffer.concat([header, ...entries, ...pngs]));
  console.log('Wrote', out, SIZES.join(', '));
  app.exit(0);
});
