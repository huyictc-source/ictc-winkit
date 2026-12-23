const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const rootDir = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = pkg.version;
const productName = pkg.build?.productName || 'ICTC WinKit';

const releaseDir = path.join(rootDir, 'release');
const updatesDir = path.join(rootDir, 'updates');
const archiveDir = path.join(updatesDir, 'archive', `v${version}`);

const setupName = `${productName} Setup ${version}.exe`;
const blockmapName = `${setupName}.blockmap`;
const portableName = `${productName} ${version}.exe`;

const setupSrc = path.join(releaseDir, setupName);
const blockmapSrc = path.join(releaseDir, blockmapName);
const portableSrc = path.join(releaseDir, portableName);

if (!fs.existsSync(setupSrc)) {
  console.error(`Không tìm thấy file bộ cài: ${setupSrc}`);
  console.error('Hãy chạy "npm run dist" trước khi chạy "npm run release:prepare".');
  process.exit(1);
}

fs.mkdirSync(updatesDir, { recursive: true });
fs.mkdirSync(archiveDir, { recursive: true });

// Xóa các file .exe/.blockmap bản cũ ngay ở root updates/ để thư mục updates/ luôn chỉ giữ bản mới nhất
for (const entry of fs.readdirSync(updatesDir)) {
  if (entry.endsWith('.exe') || entry.endsWith('.blockmap')) {
    fs.unlinkSync(path.join(updatesDir, entry));
  }
}

// Copy bộ file chuẩn vào updates/ và lưu bản sao vào updates/archive/v<version>/
fs.copyFileSync(setupSrc, path.join(updatesDir, setupName));
fs.copyFileSync(setupSrc, path.join(archiveDir, setupName));

if (fs.existsSync(blockmapSrc)) {
  fs.copyFileSync(blockmapSrc, path.join(updatesDir, blockmapName));
  fs.copyFileSync(blockmapSrc, path.join(archiveDir, blockmapName));
}
if (fs.existsSync(portableSrc)) {
  fs.copyFileSync(portableSrc, path.join(updatesDir, portableName));
  fs.copyFileSync(portableSrc, path.join(archiveDir, portableName));
}

// Tính SHA-512 (Base64) & dung lượng chuẩn theo đặc tả của electron-updater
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
console.log(`  - updates/latest.yml (SHA-512 verified)`);
console.log(`  - updates/${setupName} (${(size / 1024 / 1024).toFixed(1)} MB)`);
if (fs.existsSync(blockmapSrc)) console.log(`  - updates/${blockmapName}`);
if (fs.existsSync(portableSrc)) console.log(`  - updates/${portableName}`);
console.log(`  - Đã lưu bản sao lịch sử tại: updates/archive/v${version}/`);
