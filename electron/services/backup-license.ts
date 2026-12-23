import fs from 'fs';
import path from 'path';
import os from 'os';
import { runPowerShell, runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, BrowserProfileStatus, CrackScanItem } from '../shared-types';

// ============================================================
// 1. BROWSER BACKUP & RESTORE (CHROME, EDGE, CỐC CỐC, BRAVE, FIREFOX)
// ============================================================

const LOCAL = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
const ROAMING = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');

function getBrowserDefs(): {
  id: BrowserProfileStatus['id'];
  name: string;
  profileDir: string;
  isFirefox?: boolean;
}[] {
  let firefoxProfile = '';
  const ffRoot = path.join(ROAMING, 'Mozilla', 'Firefox', 'Profiles');
  if (fs.existsSync(ffRoot)) {
    const dirs = fs.readdirSync(ffRoot).filter((d) => d.includes('default'));
    if (dirs.length > 0) firefoxProfile = path.join(ffRoot, dirs[0]);
  }
  return [
    { id: 'chrome', name: 'Google Chrome', profileDir: path.join(LOCAL, 'Google', 'Chrome', 'User Data', 'Default') },
    { id: 'edge', name: 'Microsoft Edge', profileDir: path.join(LOCAL, 'Microsoft', 'Edge', 'User Data', 'Default') },
    { id: 'coccoc', name: 'Cốc Cốc', profileDir: path.join(LOCAL, 'CocCoc', 'Browser', 'User Data', 'Default') },
    { id: 'brave', name: 'Brave Browser', profileDir: path.join(LOCAL, 'BraveSoftware', 'Brave-Browser', 'User Data', 'Default') },
    { id: 'firefox', name: 'Mozilla Firefox', profileDir: firefoxProfile, isFirefox: true },
  ];
}

export async function listBrowserProfiles(): Promise<BrowserProfileStatus[]> {
  return getBrowserDefs().map((b) => {
    const exists = !!b.profileDir && fs.existsSync(b.profileDir);
    if (!exists) {
      return {
        id: b.id,
        name: b.name,
        installed: false,
        profilePath: b.profileDir,
        hasBookmarks: false,
        hasHistory: false,
        hasPasswords: false,
      };
    }
    if (b.isFirefox) {
      return {
        id: b.id,
        name: b.name,
        installed: true,
        profilePath: b.profileDir,
        hasBookmarks: fs.existsSync(path.join(b.profileDir, 'places.sqlite')),
        hasHistory: fs.existsSync(path.join(b.profileDir, 'places.sqlite')),
        hasPasswords: fs.existsSync(path.join(b.profileDir, 'logins.json')),
      };
    }
    return {
      id: b.id,
      name: b.name,
      installed: true,
      profilePath: b.profileDir,
      hasBookmarks: fs.existsSync(path.join(b.profileDir, 'Bookmarks')),
      hasHistory: fs.existsSync(path.join(b.profileDir, 'History')),
      hasPasswords: fs.existsSync(path.join(b.profileDir, 'Login Data')),
    };
  });
}

export async function backupBrowsers(
  browserIds: BrowserProfileStatus['id'][],
  items: { bookmarks: boolean; history: boolean; passwords: boolean },
  destFolder: string,
  onLog: StreamCallback
): Promise<ActionResult & { zipPath?: string }> {
  if (!destFolder) return { ok: false, message: 'Chưa chọn thư mục lưu file sao lưu.' };
  const defs = getBrowserDefs().filter((b) => browserIds.includes(b.id) && b.profileDir && fs.existsSync(b.profileDir));
  if (defs.length === 0) return { ok: false, message: 'Không có trình duyệt hợp lệ nào được chọn.' };

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'winkit-browser-bak-'));
  const zipPath = path.join(
    destFolder,
    `Browser_Backup_${os.hostname()}_${new Date().toISOString().slice(0, 10)}.zip`
  );

  try {
    let copiedCount = 0;
    for (const b of defs) {
      const subDir = path.join(tmpDir, b.id);
      fs.mkdirSync(subDir, { recursive: true });
      const filesToCopy: string[] = [];
      if (b.isFirefox) {
        if (items.bookmarks || items.history) filesToCopy.push('places.sqlite');
        if (items.passwords) filesToCopy.push('logins.json', 'key4.db', 'cert9.db');
      } else {
        if (items.bookmarks) filesToCopy.push('Bookmarks', 'Bookmarks.bak');
        if (items.history) filesToCopy.push('History');
        if (items.passwords) filesToCopy.push('Login Data', 'Web Data');
      }
      for (const f of filesToCopy) {
        const src = path.join(b.profileDir, f);
        if (fs.existsSync(src)) {
          try {
            fs.copyFileSync(src, path.join(subDir, f));
            copiedCount++;
            onLog(`  [${b.name}] Đã sao lưu: ${f}`, 'info');
          } catch {
            onLog(`  [${b.name}] Bỏ qua ${f} (đang bị khóa bởi trình duyệt, hãy đóng trình duyệt trước).`, 'warn');
          }
        }
      }
    }

    if (copiedCount === 0) {
      return { ok: false, message: 'Không sao lưu được tệp nào (hãy đóng trình duyệt trước khi sao lưu).' };
    }

    if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
    const safeTmp = tmpDir.replace(/'/g, "''");
    const safeZip = zipPath.replace(/'/g, "''");
    const res = await runPowerShell(
      `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${safeTmp}', '${safeZip}')`
    );
    if (res.exitCode !== 0) throw new Error(res.stderr);

    onLog(`✓ Đã đóng gói sao lưu trình duyệt (${copiedCount} tệp): ${zipPath}`, 'success');
    return { ok: true, message: `Đã sao lưu xong (${copiedCount} tệp) vào ${path.basename(zipPath)}.`, zipPath };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    onLog(`✗ Lỗi sao lưu trình duyệt: ${msg}`, 'error');
    return { ok: false, message: `Lỗi: ${msg}` };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export async function restoreBrowsers(
  zipPath: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!zipPath || !fs.existsSync(zipPath)) {
    return { ok: false, message: 'File sao lưu .zip không tồn tại.' };
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'winkit-browser-res-'));
  try {
    onLog(`▶ Đang giải nén và phục hồi dữ liệu trình duyệt từ ${path.basename(zipPath)}...`, 'info');
    const safeZip = zipPath.replace(/'/g, "''");
    const safeTmp = tmpDir.replace(/'/g, "''");
    const res = await runPowerShell(
      `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${safeZip}', '${safeTmp}')`
    );
    if (res.exitCode !== 0) throw new Error(res.stderr);

    const defs = getBrowserDefs();
    let restored = 0;
    for (const b of defs) {
      const srcDir = path.join(tmpDir, b.id);
      if (!fs.existsSync(srcDir) || !b.profileDir) continue;
      fs.mkdirSync(b.profileDir, { recursive: true });
      for (const f of fs.readdirSync(srcDir)) {
        try {
          fs.copyFileSync(path.join(srcDir, f), path.join(b.profileDir, f));
          restored++;
          onLog(`  [${b.name}] Đã phục hồi: ${f}`, 'info');
        } catch {
          onLog(`  [${b.name}] Không thể ghi đè ${f} (hãy đóng trình duyệt trước).`, 'warn');
        }
      }
    }
    onLog(`✓ Hoàn tất phục hồi ${restored} tệp dữ liệu trình duyệt.`, 'success');
    return { ok: restored > 0, message: `Đã phục hồi ${restored} tệp dữ liệu trình duyệt.` };
  } catch (err: unknown) {
    return { ok: false, message: `Lỗi phục hồi: ${(err as Error).message}` };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

// ============================================================
// 2. BẢN QUYỀN HỢP PHÁP & QUÉT GỠ MÃ ĐỘC CRACK (KMSPico / KMSAuto)
// ============================================================

export async function activateWindowsKey(
  productKey: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const cleanKey = productKey.trim().toUpperCase();
  if (!/^[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(cleanKey)) {
    return { ok: false, message: 'Product Key không đúng định dạng XXXXX-XXXXX-XXXXX-XXXXX-XXXXX.' };
  }
  onLog(`▶ Đang nạp Product Key hợp pháp và kích hoạt Windows...`, 'info');
  const script = `
    cscript //Nologo "$env:SystemRoot\\System32\\slmgr.vbs" /ipk ${cleanKey}
    cscript //Nologo "$env:SystemRoot\\System32\\slmgr.vbs" /ato
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? 'Đã gửi lệnh kích hoạt Product Key Windows (xem kết quả ở Log).' : 'Kích hoạt thất bại (cần quyền Admin).',
  };
}

export async function scanCrackTools(): Promise<CrackScanItem[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $found = @()
    $patterns = 'KMSPico|KMSAuto|AutoKMS|AutoPico|SECOH-QAD|SppExtComObjHook|R@1nHook|KMS_VL_ALL'

    Get-ScheduledTask | Where-Object { $_.TaskName -match $patterns -or $_.TaskPath -match $patterns } | ForEach-Object {
      $found += [PSCustomObject]@{ category = 'Task'; name = [string]$_.TaskName; location = [string]$_.TaskPath; risk = 'Scheduled Task tự chạy lại crack nền' }
    }

    Get-Service | Where-Object { $_.Name -match $patterns -or $_.DisplayName -match $patterns } | ForEach-Object {
      $found += [PSCustomObject]@{ category = 'Service'; name = [string]$_.Name; location = [string]$_.DisplayName; risk = 'Dịch vụ crack chạy ngầm (nguy cơ mã độc/miner)' }
    }

    $checkDirs = @(
      "$env:ProgramFiles\\KMSpico",
      "$env:ProgramData\\KMSAutoS",
      "$env:SystemRoot\\AutoKMS",
      "$env:SystemRoot\\SECOH-QAD.exe",
      "$env:SystemRoot\\SECOH-QAD.dll",
      "$env:SystemRoot\\System32\\SppExtComObjHook.dll"
    )
    foreach ($d in $checkDirs) {
      if (Test-Path $d) {
        $found += [PSCustomObject]@{ category = 'File'; name = (Split-Path $d -Leaf); location = $d; risk = 'Tệp/thư mục công cụ crack KMS không an toàn' }
      }
    }

    @($found) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<CrackScanItem[] | CrackScanItem>(script, 20000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function removeCrackTools(onLog: StreamCallback): Promise<ActionResult> {
  onLog('▶ Đang quét và gỡ bỏ triệt để công cụ Crack / KMS giả mạo (KMSPico, KMSAuto, AutoKMS)...', 'info');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $patterns = 'KMSPico|KMSAuto|AutoKMS|AutoPico|SECOH-QAD|SppExtComObjHook'

    Write-Output '1/4 Gỡ bỏ Scheduled Tasks liên quan đến crack...'
    Get-ScheduledTask | Where-Object { $_.TaskName -match $patterns } | ForEach-Object {
      Write-Output "  Xóa Task: $($_.TaskName)"
      Unregister-ScheduledTask -TaskName $_.TaskName -Confirm:$false
    }

    Write-Output '2/4 Dừng và xóa Services crack...'
    Get-Service | Where-Object { $_.Name -match $patterns -or $_.DisplayName -match $patterns } | ForEach-Object {
      Write-Output "  Xóa Service: $($_.Name)"
      Stop-Service -Name $_.Name -Force
      sc.exe delete $_.Name | Out-Null
    }

    Write-Output '3/4 Xóa thư mục & tệp crack...'
    @(
      "$env:ProgramFiles\\KMSpico",
      "$env:ProgramData\\KMSAutoS",
      "$env:SystemRoot\\AutoKMS",
      "$env:SystemRoot\\SECOH-QAD.exe",
      "$env:SystemRoot\\SECOH-QAD.dll",
      "$env:SystemRoot\\System32\\SppExtComObjHook.dll"
    ) | ForEach-Object {
      if (Test-Path $_) {
        Write-Output "  Xóa: $_"
        Remove-Item -Path $_ -Recurse -Force
      }
    }

    Write-Output '4/4 Xóa máy chủ KMS giả mạo khỏi cấu hình Windows (slmgr /ckms)...'
    cscript //Nologo "$env:SystemRoot\\System32\\slmgr.vbs" /ckms
    Write-Output 'Hoàn tất làm sạch công cụ Crack!'
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? 'Đã gỡ sạch công cụ Crack & xóa máy chủ KMS giả mạo.' : 'Hoàn tất với một số cảnh báo (xem Log).',
  };
}
