// Builds the Microsoft Store package (.appx).
// electron-builder caches the Windows packaging tools in a folder whose name contains "@",
// and Windows can't load makeappx.exe's side-by-side DLLs from there ("side-by-side
// configuration is incorrect"). So copy the tools to a plain folder and point the build at it.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const root = path.join(__dirname, '..');
const kitDir = path.join(root, 'build', 'windows-kits');

function findCachedKit() {
  const cache = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'electron-builder', 'Cache');
  const base = path.join(cache, 'win-codesign@1.1.0');
  if (!fs.existsSync(base)) return null;
  const bundle = fs.readdirSync(base).find((d) => d.startsWith('windows-kits-bundle-'));
  return bundle ? path.join(base, bundle) : null;
}

if (!fs.existsSync(path.join(kitDir, 'makeappx.exe'))) {
  let src = findCachedKit();
  if (!src) {
    // first run: let electron-builder download the tools (this attempt fails at the packaging step)
    try { execSync('npx electron-builder --win appx --publish never', { cwd: root, stdio: 'ignore' }); } catch (_) {}
    src = findCachedKit();
  }
  if (!src) { console.error('Could not find the Windows packaging tools.'); process.exit(1); }
  fs.cpSync(path.join(src, 'x64'), kitDir, { recursive: true });
  if (fs.existsSync(path.join(src, 'appxAssets'))) {
    fs.cpSync(path.join(src, 'appxAssets'), path.join(kitDir, 'appxAssets'), { recursive: true });
  }
  console.log('Copied Windows packaging tools to', kitDir);
}

execSync('npx electron-builder --win appx --publish never', {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, ELECTRON_BUILDER_WINDOWS_KITS_PATH: kitDir },
});
