import fs from 'fs';
import path from 'path';
import os from 'os';
import { shell } from 'electron';
import { runPowerShell, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult } from '../shared-types';

// ============================================================
// 1. BỘ CHUYỂN MÃ FONT TIẾNG VIỆT OFFLINE (TCVN3 <-> VNI <-> UNICODE)
// ============================================================

export type VnCharset = 'unicode' | 'tcvn3' | 'vni';

const UNICODE_CHARS = [
  'à', 'á', 'ả', 'ã', 'ạ', 'ă', 'ằ', 'ắ', 'ẳ', 'ẵ', 'ặ', 'â', 'ầ', 'ấ', 'ẩ', 'ẫ', 'ậ',
  'è', 'é', 'ẻ', 'ẽ', 'ẹ', 'ê', 'ề', 'ế', 'ể', 'ễ', 'ệ',
  'ì', 'í', 'ỉ', 'ĩ', 'ị',
  'ò', 'ó', 'ỏ', 'õ', 'ọ', 'ô', 'ồ', 'ố', 'ổ', 'ỗ', 'ộ', 'ơ', 'ờ', 'ớ', 'ở', 'ỡ', 'ợ',
  'ù', 'ú', 'ủ', 'ũ', 'ụ', 'ư', 'ừ', 'ứ', 'ử', 'ữ', 'ự',
  'ỳ', 'ý', 'ỷ', 'ỹ', 'ỵ', 'đ',
  'À', 'Á', 'Ả', 'Ã', 'Ạ', 'Ă', 'Ằ', 'Ắ', 'Ẳ', 'Ẵ', 'Ặ', 'Â', 'Ầ', 'Ấ', 'Ẩ', 'Ẫ', 'Ậ',
  'È', 'É', 'Ẻ', 'Ẽ', 'Ẹ', 'Ê', 'Ề', 'Ế', 'Ể', 'Ễ', 'Ệ',
  'Ì', 'Í', 'Ỉ', 'Ĩ', 'Ị',
  'Ò', 'Ó', 'Ỏ', 'Õ', 'Ọ', 'Ô', 'Ồ', 'Ố', 'Ổ', 'Ỗ', 'Ộ', 'Ơ', 'Ờ', 'Ớ', 'Ở', 'Ỡ', 'Ợ',
  'Ù', 'Ú', 'Ủ', 'Ũ', 'Ụ', 'Ư', 'Ừ', 'Ứ', 'Ử', 'Ữ', 'Ự',
  'Ỳ', 'Ý', 'Ỷ', 'Ỹ', 'Ỵ', 'Đ',
];

// TCVN3 (ABC) chuẩn — chữ hoa có dấu dùng chung mã chữ thường trong TCVN3, trừ các nguyên âm mũ/móc & Đ
const TCVN3_CHARS = [
  'µ', '¸', '¶', '·', '¹', '¨', '»', '¾', '¼', '½', 'Æ', '©', 'Ç', 'Ê', 'È', 'É', 'Ë',
  'Ì', 'Ð', 'Î', 'Ï', 'Ñ', 'ª', 'Ò', 'Õ', 'Ó', 'Ô', 'Ö',
  '×', 'Ý', 'Ø', 'Ü', 'Þ',
  'ß', 'ã', 'á', 'â', 'ä', '«', 'å', 'è', 'æ', 'ç', 'é', '¬', 'ê', 'í', 'ë', 'ì', 'î',
  'ï', 'ó', 'ñ', 'ò', 'ô', '­', 'õ', 'ø', 'ö', '÷', 'ù',
  'ú', 'ý', 'û', 'ü', 'þ', '®',
  'µ', '¸', '¶', '·', '¹', '¡', '»', '¾', '¼', '½', 'Æ', '¢', 'Ç', 'Ê', 'È', 'É', 'Ë',
  'Ì', 'Ð', 'Î', 'Ï', 'Ñ', '£', 'Ò', 'Õ', 'Ó', 'Ô', 'Ö',
  '×', 'Ý', 'Ø', 'Ü', 'Þ',
  'ß', 'ã', 'á', 'â', 'ä', '¤', 'å', 'è', 'æ', 'ç', 'é', '¥', 'ê', 'í', 'ë', 'ì', 'î',
  'ï', 'ó', 'ñ', 'ò', 'ô', '¦', 'õ', 'ø', 'ö', '÷', 'ù',
  'ú', 'ý', 'û', 'ü', 'þ', '§',
];

const VNI_CHARS = [
  'aø', 'aù', 'aû', 'aõ', 'aï', 'aê', 'aè', 'aé', 'aú', 'aü', 'aë', 'aâ', 'aà', 'aá', 'aå', 'aã', 'aä',
  'eø', 'eù', 'eû', 'eõ', 'eï', 'eâ', 'eà', 'eá', 'eå', 'eã', 'eä',
  'ì', 'í', 'æ', 'ó', 'ò',
  'oø', 'où', 'oû', 'oõ', 'oï', 'oâ', 'oà', 'oá', 'oå', 'oã', 'oä', 'ô', 'ôø', 'ôù', 'ôû', 'ôõ', 'ôï',
  'uø', 'uù', 'uû', 'uõ', 'uï', 'ư', 'ưø', 'ưù', 'ưû', 'ưõ', 'ưï',
  'yø', 'yù', 'yû', 'yõ', 'î', 'ñ',
  'AØ', 'AÙ', 'AÛ', 'AÕ', 'AÏ', 'AÊ', 'AÈ', 'AÉ', 'AÚ', 'AÜ', 'AË', 'AÂ', 'AÀ', 'AÁ', 'AÅ', 'AÃ', 'AÄ',
  'EØ', 'EÙ', 'EÛ', 'EÕ', 'EÏ', 'EÂ', 'EÀ', 'EÁ', 'EÅ', 'EÃ', 'EÄ',
  'Ì', 'Í', 'Æ', 'Ó', 'Ò',
  'OØ', 'OÙ', 'OÛ', 'OÕ', 'OÏ', 'OÂ', 'OÀ', 'OÁ', 'OÅ', 'OÃ', 'OÄ', 'Ô', 'ÔØ', 'ÔÙ', 'ÔÛ', 'ÔÕ', 'ÔÏ',
  'UØ', 'UÙ', 'UÛ', 'UÕ', 'UÏ', 'Ư', 'ƯØ', 'ƯÙ', 'ƯÛ', 'ƯÕ', 'ƯÏ',
  'YØ', 'YÙ', 'YÛ', 'YÕ', 'Î', 'Ñ',
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toUnicode(text: string, from: VnCharset): string {
  if (from === 'unicode') return text;
  if (from === 'tcvn3') {
    const map = new Map<string, string>();
    // Ưu tiên mapping chữ thường (0..66) và các ký tự hoa riêng biệt của TCVN3
    for (let i = 0; i < TCVN3_CHARS.length; i++) {
      if (!map.has(TCVN3_CHARS[i])) {
        map.set(TCVN3_CHARS[i], UNICODE_CHARS[i]);
      }
    }
    let out = '';
    for (const ch of text) {
      out += map.get(ch) ?? ch;
    }
    return out;
  }
  // VNI -> Unicode: thay thế các chuỗi 2 ký tự trước, rồi mới tới 1 ký tự
  const pairs = VNI_CHARS.map((v, i) => ({ v, u: UNICODE_CHARS[i] })).sort(
    (a, b) => b.v.length - a.v.length
  );
  let result = text;
  for (const { v, u } of pairs) {
    if (v === u) continue;
    result = result.replace(new RegExp(escapeRegex(v), 'g'), u);
  }
  return result;
}

function fromUnicode(text: string, to: VnCharset): string {
  if (to === 'unicode') return text;
  const targetArr = to === 'tcvn3' ? TCVN3_CHARS : VNI_CHARS;
  const map = new Map<string, string>();
  for (let i = 0; i < UNICODE_CHARS.length; i++) {
    map.set(UNICODE_CHARS[i], targetArr[i]);
  }
  let out = '';
  for (const ch of text) {
    out += map.get(ch) ?? ch;
  }
  return out;
}

export function convertVietnameseText(
  text: string,
  from: VnCharset,
  to: VnCharset
): string {
  if (!text || from === to) return text;
  const uni = toUnicode(text, from);
  return fromUnicode(uni, to);
}

// Chuyển mã trực tiếp file .docx (chuyển tất cả thẻ <w:t> trong word/*.xml và đổi font về Times New Roman)
export async function convertDocxFile(
  inputPath: string,
  from: VnCharset,
  to: VnCharset,
  onLog: StreamCallback
): Promise<ActionResult & { outputPath?: string }> {
  if (!fs.existsSync(inputPath) || !inputPath.toLowerCase().endsWith('.docx')) {
    return { ok: false, message: 'File không tồn tại hoặc không phải định dạng .docx.' };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'winkit-docx-'));
  const parsed = path.parse(inputPath);
  const suffix = to.toUpperCase();
  const outputPath = path.join(parsed.dir, `${parsed.name}_${suffix}.docx`);

  try {
    onLog(`Đang giải nén file ${parsed.base}...`, 'info');
    const safeIn = inputPath.replace(/'/g, "''");
    const safeTmp = tmpDir.replace(/'/g, "''");
    const safeOut = outputPath.replace(/'/g, "''");

    const unzipRes = await runPowerShell(
      `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${safeIn}', '${safeTmp}')`
    );
    if (unzipRes.exitCode !== 0) {
      throw new Error(unzipRes.stderr || 'Không thể giải nén file .docx');
    }

    const wordDir = path.join(tmpDir, 'word');
    const xmlFiles = fs
      .readdirSync(wordDir)
      .filter((f) => /^(document|header\d*|footer\d*|footnotes|endnotes)\.xml$/i.test(f));

    let convertedNodes = 0;
    for (const file of xmlFiles) {
      const full = path.join(wordDir, file);
      let xml = fs.readFileSync(full, 'utf8');

      // Chuyển mã nội dung bên trong thẻ <w:t ...>...</w:t>
      xml = xml.replace(/(<w:t\b[^>]*>)([\s\S]*?)(<\/w:t>)/g, (_m, open, inner, close) => {
        convertedNodes++;
        return `${open}${convertVietnameseText(inner, from, to)}${close}`;
      });

      // Nếu chuyển sang Unicode thì chuẩn hóa tên font .Vn* / VNI-* sang Times New Roman
      if (to === 'unicode') {
        xml = xml.replace(/(\.Vn[A-Za-z0-9\s-]+|VNI-[A-Za-z0-9\s-]+)/g, 'Times New Roman');
      }

      fs.writeFileSync(full, xml, 'utf8');
    }

    onLog(`Đã chuyển mã ${convertedNodes} đoạn văn bản trong ${xmlFiles.length} phần XML.`, 'info');

    if (fs.existsSync(outputPath)) {
      fs.unlinkSync(outputPath);
    }
    const zipRes = await runPowerShell(
      `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${safeTmp}', '${safeOut}')`
    );
    if (zipRes.exitCode !== 0) {
      throw new Error(zipRes.stderr || 'Không thể đóng gói lại file .docx');
    }

    onLog(`✓ Xuất file thành công: ${outputPath}`, 'success');
    return {
      ok: true,
      message: `Đã chuyển mã xong! File mới: ${path.basename(outputPath)}`,
      outputPath,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    onLog(`✗ Lỗi chuyển mã .docx: ${msg}`, 'error');
    return { ok: false, message: `Lỗi: ${msg}` };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

// ============================================================
// 2. OFFICE DEPLOYMENT TOOL (ODT) — TẢI & CÀI OFFICE SẠCH
// ============================================================

export interface OdtConfigOptions {
  productId:
    | 'ProPlus2024Volume'
    | 'ProPlus2021Volume'
    | 'ProPlus2019Volume'
    | 'ProPlus2016Volume'
    | 'O365ProPlusRetail'
    | 'VisioPro2021Volume'
    | 'ProjectPro2021Volume';
  arch: '64' | '32';
  language: 'vi-VN' | 'en-US';
  apps: string[]; // Word, Excel, PowerPoint, Outlook, Access, Publisher, OneNote
  mode: 'install' | 'download';
  detached?: boolean;
  targetDir?: string;
}

const ALL_OFFICE_APPS = [
  'Access',
  'Excel',
  'Groove',
  'Lync',
  'OneDrive',
  'OneNote',
  'Outlook',
  'PowerPoint',
  'Publisher',
  'Teams',
  'Word',
];

export function generateOdtXml(opts: OdtConfigOptions): string {
  const channel =
    opts.productId === 'ProPlus2024Volume'
      ? 'PerpetualVL2024'
      : opts.productId === 'ProPlus2021Volume' ||
        opts.productId === 'VisioPro2021Volume' ||
        opts.productId === 'ProjectPro2021Volume'
      ? 'PerpetualVL2021'
      : opts.productId === 'ProPlus2019Volume'
      ? 'PerpetualVL2019'
      : 'Current';

  const isStandalone =
    opts.productId === 'VisioPro2021Volume' || opts.productId === 'ProjectPro2021Volume';
  const excluded = isStandalone ? [] : ALL_OFFICE_APPS.filter((a) => !opts.apps.includes(a));
  const excludeLines = excluded.map((a) => `      <ExcludeApp ID="${a}" />`).join('\n');

  return `<Configuration>
  <Add OfficeClientEdition="${opts.arch}" Channel="${channel}">
    <Product ID="${opts.productId}">
      <Language ID="${opts.language}" />
${excludeLines}
    </Product>
  </Add>
  <Updates Enabled="TRUE" />
  <Display Level="${opts.detached ? 'None' : 'Full'}" AcceptEULA="TRUE" />
</Configuration>
`;
}

export async function runOfficeOdt(
  opts: OdtConfigOptions,
  onLog: StreamCallback
): Promise<ActionResult> {
  const workDir = opts.targetDir || path.join(os.tmpdir(), 'WinKit-ODT');
  fs.mkdirSync(workDir, { recursive: true });
  const xmlPath = path.join(workDir, 'configuration.xml');
  fs.writeFileSync(xmlPath, generateOdtXml(opts), 'utf8');
  onLog(`Đã tạo file cấu hình ODT tại: ${xmlPath}`, 'info');

  const setupExe = path.join(workDir, 'setup.exe');
  if (!fs.existsSync(setupExe)) {
    onLog('Đang tải công cụ chính chủ Microsoft Office Deployment Tool (ODT)...', 'info');
    const safeDir = workDir.replace(/'/g, "''");
    const dlScript = `
      $ErrorActionPreference = 'Stop'
      $page = Invoke-WebRequest -Uri 'https://www.microsoft.com/en-us/download/details.aspx?id=49117' -UseBasicParsing
      $match = [regex]::Match($page.Content, 'https://download\\.microsoft\\.com/download/[^"\\s]+officedeploymenttool[^"\\s]+\\.exe')
      if (-not $match.Success) { throw 'Không tìm thấy link tải ODT từ Microsoft.' }
      $odtInstaller = Join-Path '${safeDir}' 'odt_installer.exe'
      Invoke-WebRequest -Uri $match.Value -OutFile $odtInstaller -UseBasicParsing
      Start-Process -FilePath $odtInstaller -ArgumentList "/quiet /extract:\`"${safeDir}\`"" -Wait
      Remove-Item $odtInstaller -Force -ErrorAction SilentlyContinue
      Write-Output 'Đã tải và giải nén setup.exe thành công.'
    `;
    const dlRes = await runPowerShellStream(dlScript, onLog);
    if (dlRes.exitCode !== 0 || !fs.existsSync(setupExe)) {
      return {
        ok: false,
        message: 'Không thể tải Microsoft ODT. Kiểm tra kết nối mạng hoặc xem log.',
      };
    }
  }

  const arg = opts.mode === 'download' ? '/download' : '/configure';
  onLog(
    opts.mode === 'download'
      ? `Bắt đầu tải bộ cài Offline vào ${workDir}...`
      : 'Bắt đầu cài đặt Microsoft Office theo cấu hình đã chọn...',
    'info'
  );

  const safeExe = setupExe.replace(/'/g, "''");
  const safeXml = xmlPath.replace(/'/g, "''");
  if (opts.detached) {
    await runPowerShellStream(
      `Start-Process -FilePath '${safeExe}' -ArgumentList '${arg} "${safeXml}"' -WindowStyle Hidden`,
      onLog
    );
    onLog('✓ Đã khởi chạy cài đặt Office ngầm độc lập! Bạn có thể đóng ứng dụng mà Office vẫn tiếp tục cài.', 'success');
    return {
      ok: true,
      message: 'Office đang cài đặt ngầm độc lập trong nền Windows!',
    };
  }

  const { exitCode } = await runPowerShellStream(
    `Start-Process -FilePath '${safeExe}' -ArgumentList '${arg} "${safeXml}"' -Wait`,
    onLog
  );

  if (exitCode === 0) {
    onLog('✓ Hoàn tất tiến trình Office Deployment Tool.', 'success');
    return { ok: true, message: 'Hoàn tất quá trình tải/cài đặt Microsoft Office!' };
  }
  return { ok: false, message: `ODT kết thúc với mã ${exitCode}.` };
}

// ============================================================
// 3. SỬA LỖI OFFICE & TẠO MẪU WORD CHUẨN NGHỊ ĐỊNH 30/2020/NĐ-CP
// ============================================================

export async function fixOfficeSignInAndLicense(onLog: StreamCallback): Promise<ActionResult> {
  onLog('Đang sửa lỗi trắng khung đăng nhập Office & lỗi 0xC004F011...', 'info');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    Write-Output '1/3 Tắt các tiến trình Office đang chạy...'
    Get-Process WINWORD,EXCEL,POWERPNT,OUTLOOK -ErrorAction SilentlyContinue | Stop-Process -Force

    Write-Output '2/3 Đặt lại cấu hình đăng nhập ADAL/WAM...'
    New-Item -Path 'HKCU:\\Software\\Microsoft\\Office\\16.0\\Common\\Identity' -Force | Out-Null
    Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Office\\16.0\\Common\\Identity' -Name 'EnableADAL' -Type DWord -Value 1
    Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Office\\16.0\\Common\\Identity' -Name 'DisableADALatopWAMOverride' -Type DWord -Value 0

    Write-Output '3/3 Xóa bộ đệm đăng nhập & Token Broker cũ...'
    Remove-Item -Path "$env:LOCALAPPDATA\\Microsoft\\Office\\16.0\\Wef\\*" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "$env:LOCALAPPDATA\\Packages\\Microsoft.AAD.BrokerPlugin_cw5n1h2txyewy\\AC\\TokenBroker\\Cache\\*" -Recurse -Force -ErrorAction SilentlyContinue
    Write-Output 'Hoàn tất sửa lỗi đăng nhập Office!'
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message:
      exitCode === 0
        ? 'Đã sửa lỗi trắng khung đăng nhập Office & xóa cache xác thực.'
        : 'Có lỗi nhỏ xảy ra, hãy xem chi tiết trong cửa sổ Log.',
  };
}

export async function checkLicenseStatus(onLog: StreamCallback): Promise<ActionResult> {
  onLog('Đang kiểm tra trạng thái bản quyền Windows & Microsoft Office...', 'info');
  const script = `
    Write-Output '=== TRẠNG THÁI BẢN QUYỀN WINDOWS ==='
    cscript //Nologo "$env:SystemRoot\\System32\\slmgr.vbs" /xpr
    Write-Output ''
    Write-Output '=== TRẠNG THÁI BẢN QUYỀN OFFICE ==='
    $ospp = @(
      "$env:ProgramFiles\\Microsoft Office\\Office16\\OSPP.VBS",
      "\${env:ProgramFiles(x86)}\\Microsoft Office\\Office16\\OSPP.VBS",
      "$env:ProgramFiles\\Microsoft Office\\Office15\\OSPP.VBS"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($ospp) {
      cscript //Nologo "$ospp" /dstatus | Select-String -Pattern 'LICENSE NAME|LICENSE STATUS|Last 5 characters'
    } else {
      Write-Output 'Không tìm thấy bản cài đặt Microsoft Office truyền thống (OSPP.VBS).'
    }
  `;
  await runPowerShellStream(script, onLog);
  return { ok: true, message: 'Đã kiểm tra xong trạng thái bản quyền (xem chi tiết ở cửa sổ Log).' };
}

// Tạo file Word chuẩn Nghị định 30/2020/NĐ-CP (A4, lề 2-2-3-1.5cm, Times New Roman 14pt)
export async function createNd30WordTemplate(
  targetDir: string,
  onLog: StreamCallback
): Promise<ActionResult & { filePath?: string }> {
  const outPath = path.join(targetDir, 'Mau_Van_Ban_Chuan_ND30.docx');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'winkit-nd30-'));

  try {
    fs.mkdirSync(path.join(tmpDir, '_rels'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'word', '_rels'), { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, '[Content_Types].xml'),
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`,
      'utf8'
    );

    fs.writeFileSync(
      path.join(tmpDir, '_rels', '.rels'),
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
      'utf8'
    );

    fs.writeFileSync(
      path.join(tmpDir, 'word', '_rels', 'document.xml.rels'),
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
      'utf8'
    );

    // Styles chuẩn NĐ30: Times New Roman, 14pt (28 half-points), giãn dòng 1.15, cách đoạn 6pt
    fs.writeFileSync(
      path.join(tmpDir, 'word', 'styles.xml'),
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
        <w:sz w:val="28"/>
        <w:szCs w:val="28"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:before="120" w:after="120" w:line="276" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
</w:styles>`,
      'utf8'
    );

    // Khổ A4: w=11906, h=16838 twips. Lề chuẩn NĐ30: Top 2cm (1134), Bottom 2cm (1134), Left 3cm (1701), Right 1.5cm (850)
    fs.writeFileSync(
      path.join(tmpDir, 'word', 'document.xml'),
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="9355" w:type="dxa"/>
        <w:tblBorders>
          <w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tr>
        <w:tc>
          <w:tcPr><w:tcW w:w="3800" w:type="dxa"/></w:tcPr>
          <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="40"/></w:pPr><w:r><w:rPr><w:sz w:val="24"/></w:rPr><w:t>TÊN CƠ QUAN CHỦ QUẢN</w:t></w:r></w:p>
          <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="40"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>TÊN CƠ QUAN, TỔ CHỨC</w:t></w:r></w:p>
          <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="80" w:after="0"/></w:pPr><w:r><w:rPr><w:sz w:val="26"/></w:rPr><w:t>Số:     /...</w:t></w:r></w:p>
        </w:tc>
        <w:tc>
          <w:tcPr><w:tcW w:w="5555" w:type="dxa"/></w:tcPr>
          <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="40"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</w:t></w:r></w:p>
          <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="40"/></w:pPr><w:r><w:rPr><w:b/><w:u w:val="single"/><w:sz w:val="26"/></w:rPr><w:t>Độc lập - Tự do - Hạnh phúc</w:t></w:r></w:p>
          <w:p><w:pPr><w:jc w:val="right"/><w:spacing w:before="80" w:after="0"/></w:pPr><w:r><w:rPr><w:i/><w:sz w:val="26"/></w:rPr><w:t>..., ngày ... tháng ... năm 202...</w:t></w:r></w:p>
        </w:tc>
      </w:tr>
    </w:tbl>
    <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="240" w:after="60"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t>TÊN LOẠI VĂN BẢN</w:t></w:r></w:p>
    <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="200"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t>Trích yếu nội dung văn bản</w:t></w:r></w:p>
    <w:p><w:pPr><w:jc w:val="both"/><w:ind w:firstLine="720"/></w:pPr><w:r><w:t>Nội dung văn bản được định dạng sẵn theo chuẩn Nghị định 30/2020/NĐ-CP: khổ giấy A4, lề trên 2cm, lề dưới 2cm, lề trái 3cm, lề phải 1.5cm, phông chữ Times New Roman cỡ 14pt, giãn dòng 1.15.</w:t></w:r></w:p>
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`,
      'utf8'
    );

    if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
    const safeTmp = tmpDir.replace(/'/g, "''");
    const safeOut = outPath.replace(/'/g, "''");
    const res = await runPowerShell(
      `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${safeTmp}', '${safeOut}')`
    );
    if (res.exitCode !== 0) throw new Error(res.stderr);

    onLog(`✓ Đã tạo mẫu Word chuẩn NĐ30 tại: ${outPath}`, 'success');
    await shell.openPath(outPath);
    return { ok: true, message: `Đã tạo và mở mẫu Word chuẩn NĐ30: ${outPath}`, filePath: outPath };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    onLog(`✗ Lỗi tạo mẫu NĐ30: ${msg}`, 'error');
    return { ok: false, message: `Lỗi tạo mẫu: ${msg}` };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
