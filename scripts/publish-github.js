const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = pkg.version;
const productName = pkg.build?.productName || 'ICTC WinKit';
const slug = productName.replace(/\s+/g, '-');
const tag = `v${version}`;
const updatesDir = path.join(rootDir, 'updates');

const files = [
  path.join(updatesDir, 'latest.yml'),
  path.join(updatesDir, `${slug}-Setup-${version}.exe`),
  path.join(updatesDir, `${slug}-Setup-${version}.exe.blockmap`),
  path.join(updatesDir, `${slug}-${version}.exe`),
].filter((f) => fs.existsSync(f));

if (files.length < 2) {
  console.error('Thiếu file trong updates/. Hãy chạy "npm run dist" và "npm run release:prepare" trước.');
  process.exit(1);
}

console.log(`Đang phát hành ${tag} lên GitHub Releases với ${files.length} tệp...`);
execFileSync(
  'gh',
  [
    'release',
    'create',
    tag,
    ...files,
    '--title',
    `${productName} ${tag}`,
    '--notes',
    `Phiên bản ${tag} của ${productName} — hỗ trợ cài đè tự động (NSIS) và tự cập nhật xác thực SHA-512.`,
  ],
  { stdio: 'inherit', cwd: rootDir }
);
console.log(`✓ Đã phát hành ${tag} thành công!`);
