const path = require('path');
const { rcedit } = require('rcedit');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const exePath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  const iconPath = path.resolve(context.packager.projectDir, 'build', 'icon.ico');

  console.log(`  • [ICTC afterPack] Embedding icon ${iconPath} into ${exePath}`);
  await rcedit(exePath, {
    icon: iconPath,
    'version-string': {
      CompanyName: 'ICTC Tech Suite Open Source',
      FileDescription: 'ICTC WinKit — Bộ Công Cụ Kỹ Thuật Viên Windows All-in-One',
      ProductName: 'ICTC WinKit',
      InternalName: 'ICTC WinKit',
      OriginalFilename: 'ICTC WinKit.exe',
    },
    'file-version': context.packager.appInfo.version,
    'product-version': context.packager.appInfo.version,
  });
  console.log('  • [ICTC afterPack] Icon embedded successfully.');
};
