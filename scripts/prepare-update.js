const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const rootDir = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = pkg.version;
const productName = pkg.build?.productName || 'ICTC WinKit';
const slug = productName.replace(/\s+/g, '-');

const releaseDir = path.join(rootDir, 'release');
const updatesDir = path.join(rootDir, 'updates');
const archiveDir = path.join(updatesDir, 'archive', `v${version}`);

// Chuẩn tên không dấu cách (khớp 100% giữa electron-updater và GitHub Releases)
const setupName = `${slug}-Setup-${version}.exe`;
const blockmapName = `${setupName}.blockmap`;
const portableName = `${slug}-${version}.exe`;

// Tìm cả tên có dấu gạch ngang lẫn tên có khoảng trắng (tương thích ngược)
const findAsset = (hyphenName, spaceName) => {
  const p1 = path.join(releaseDir, hyphenName);
  if (fs.existsSync(p1)) return p1;
  const p2 = path.join(releaseDir, spaceName);
  if (fs.existsSync(p2)) return p2;
  return null;
};

const setupSrc = findAsset(setupName, `${productName} Setup ${version}.exe`);
const blockmapSrc = findAsset(blockmapName, `${productName} Setup ${version}.exe.blockmap`);
const portableSrc = findAsset(portableName, `${productName} ${version}.exe`);

if (!setupSrc) {
  console.error(`Không tìm thấy file bộ cài cho v${version} trong release/`);
  console.error('Hãy chạy "npm run dist" trước khi chạy "npm run release:prepare".');
  process.exit(1);
}

fs.mkdirSync(updatesDir, { recursive: true });
fs.mkdirSync(archiveDir, { recursive: true });

for (const entry of fs.readdirSync(updatesDir)) {
  if (entry.endsWith('.exe') || entry.endsWith('.blockmap')) {
    fs.unlinkSync(path.join(updatesDir, entry));
  }
}

fs.copyFileSync(setupSrc, path.join(updatesDir, setupName));
fs.copyFileSync(setupSrc, path.join(archiveDir, setupName));

if (blockmapSrc) {
  fs.copyFileSync(blockmapSrc, path.join(updatesDir, blockmapName));
  fs.copyFileSync(blockmapSrc, path.join(archiveDir, blockmapName));
}
if (portableSrc) {
  fs.copyFileSync(portableSrc, path.join(updatesDir, portableName));
  fs.copyFileSync(portableSrc, path.join(archiveDir, portableName));
}

const fileBuffer = fs.readFileSync(setupSrc);
const sha512 = crypto.createHash('sha512').update(fileBuffer).digest('base64');
const size = fileBuffer.length;
const releaseDate = new Date().toISOString();

const latestYml = `version: ${version}
files:
  - url: ${setupName}
    sha512: ${sha512}
    size: ${size}
path: ${setupName}
sha512: ${sha512}
releaseDate: '${releaseDate}'
`;

fs.writeFileSync(path.join(updatesDir, 'latest.yml'), latestYml, 'utf8');
fs.writeFileSync(path.join(archiveDir, 'latest.yml'), latestYml, 'utf8');

console.log(`✓ Đã tạo bộ phát hành chuẩn v${version} tại thư mục: updates/`);
console.log(`  - updates/latest.yml (SHA-512 verified, URL: ${setupName})`);
console.log(`  - updates/${setupName} (${(size / 1024 / 1024).toFixed(1)} MB)`);
if (blockmapSrc) console.log(`  - updates/${blockmapName}`);
if (portableSrc) console.log(`  - updates/${portableName}`);
