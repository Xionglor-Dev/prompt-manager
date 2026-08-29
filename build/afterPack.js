'use strict';

// electron-builder afterPack hook.
//
// We ship without an Apple Developer certificate ("identity": null), which makes
// electron-builder skip signing entirely. An unsigned bundle downloaded from the
// internet is rejected by Gatekeeper on macOS 15+ with "PromptVault is damaged
// and can't be opened" and no way to override it in the UI.
//
// Ad-hoc signing the bundle (identity "-") turns that into the normal
// "Apple could not verify..." dialog, which the user can accept once via
// System Settings > Privacy & Security > Open Anyway.
const { execFileSync } = require('child_process');
const path = require('path');

module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;

  const appName = `${context.packager.appInfo.productFilename}.app`;
  const appPath = path.join(context.appOutDir, appName);

  execFileSync('codesign', ['--force', '--deep', '--sign', '-', appPath], { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', appPath], { stdio: 'inherit' });
  console.log(`  • ad-hoc signed ${appName}`);
};
