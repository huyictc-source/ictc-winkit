import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { clipboard } from 'electron';
import QRCode from 'qrcode';
import { runPowerShell, runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import {
  ActionResult,
  AdbDeviceInfo,
  AndroidDeviceDetail,
  AndroidPackageItem,
  LanShareStatus,
} from '../shared-types';

// ============================================================
// 1. SCRCPY, ADB & FASTBOOT (CHIẾU MÀN HÌNH, CODENAME, TOKEN, APK)
// ============================================================

export async function checkScrcpyAvailable(): Promise<{
  scrcpy: boolean;
  adb: boolean;
  fastboot: boolean;
}> {
  const [s, a, f] = await Promise.all([
    runPowerShell('Get-Command scrcpy -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source'),
    runPowerShell('Get-Command adb -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source'),
    runPowerShell('Get-Command fastboot -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source'),
  ]);
  return {
    scrcpy: Boolean(s.stdout),
    adb: Boolean(a.stdout),
    fastboot: Boolean(f.stdout),
  };
}

export async function inspectAndroidDevice(
  preferFastboot: boolean,
  serial: string | undefined,
  onLog: StreamCallback
): Promise<AndroidDeviceDetail> {
  const safeSerial = serial && /^[A-Za-z0-9._:-]+$/.test(serial) ? serial : '';
  const adbPrefix = safeSerial ? `adb -s ${safeSerial}` : 'adb';
  const fbPrefix = safeSerial ? `fastboot -s ${safeSerial}` : 'fastboot';

  onLog(
    `▶ Đang đọc Tên mã (Codename) & Device Token qua ${preferFastboot ? 'Fastboot' : 'ADB / Fastboot'}...`,
    'info'
  );

  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $preferFb = $${preferFastboot ? 'true' : 'false'}

    function Read-FastbootInfo {
      $fbDevs = (fastboot devices 2>&1 | Out-String).Trim()
      if (-not $fbDevs) { return $null }
      $firstSerial = ($fbDevs -split "\\r?\\n")[0].Split()[0]

      $gvProduct = (${fbPrefix} getvar product 2>&1 | Out-String)
      $gvVariant = (${fbPrefix} getvar variant 2>&1 | Out-String)
      $gvUnlocked = (${fbPrefix} getvar unlocked 2>&1 | Out-String)
      $gvSerial = (${fbPrefix} getvar serialno 2>&1 | Out-String)
      $gvToken = (${fbPrefix} getvar token 2>&1 | Out-String)
      $oemToken = (${fbPrefix} oem get_token 2>&1 | Out-String)
      $oemUnlockData = (${fbPrefix} oem get_unlock_data 2>&1 | Out-String)
      $oemDevInfo = (${fbPrefix} oem device-info 2>&1 | Out-String)

      $combined = ($gvProduct + "\`n" + $gvVariant + "\`n" + $gvUnlocked + "\`n" + $gvSerial + "\`n" + $gvToken + "\`n" + $oemToken + "\`n" + $oemUnlockData + "\`n" + $oemDevInfo).Trim()

      $codename = ''
      if ($gvProduct -match 'product:\\s*([^\\r\\n]+)') { $codename = $Matches[1].Trim() }
      $variant = ''
      if ($gvVariant -match 'variant:\\s*([^\\r\\n]+)') { $variant = $Matches[1].Trim() }
      $unlocked = 'Không xác định'
      if ($gvUnlocked -match 'unlocked:\\s*(yes|true)') { $unlocked = 'Đã mở khóa (Unlocked)' }
      elseif ($gvUnlocked -match 'unlocked:\\s*(no|false)') { $unlocked = 'Đang khóa (Locked)' }
      elseif ($oemDevInfo -match 'Device unlocked:\\s*true') { $unlocked = 'Đã mở khóa (Unlocked)' }
      elseif ($oemDevInfo -match 'Device unlocked:\\s*false') { $unlocked = 'Đang khóa (Locked)' }

      $tokenVal = ''
      if ($gvToken -match 'token:\\s*([A-Za-z0-9+/=_-]{8,})') { $tokenVal = $Matches[1].Trim() }
      elseif ($oemToken -match 'token[^:]*:\\s*([A-Za-z0-9+/=_-]{8,})') { $tokenVal = $Matches[1].Trim() }
      elseif ($oemUnlockData -match '([0-9A-Fa-f]{12,}#[0-9A-Fa-f#]+)') { $tokenVal = $Matches[1].Trim() }
      elseif ($oemToken -match '([0-9A-Fa-f]{16,})') { $tokenVal = $Matches[1].Trim() }

      return [PSCustomObject]@{
        mode = 'fastboot'
        serial = $firstSerial
        brand = 'Fastboot Device'
        model = if ($variant) { $variant } else { $codename }
        codename = if ($codename) { $codename } else { 'Không rõ' }
        board = $variant
        socPlatform = 'Fastboot Mode'
        androidVersion = 'N/A (Fastboot)'
        sdkLevel = ''
        securityPatch = ''
        firmwareVersion = ''
        bootloaderState = $unlocked
        batteryLevel = ''
        deviceToken = if ($tokenVal) { $tokenVal } else { 'Không hỗ trợ hoặc cần lệnh hãng (xem Raw Log)' }
        rawOutput = $combined
      }
    }

    function Read-AdbInfo {
      $devs = (adb devices 2>&1 | Out-String)
      if ($devs -notmatch '\\tdevice') { return $null }
      function gp($k) { return ((${adbPrefix} shell getprop $k 2>$null) | Out-String).Trim() }

      $brand = gp 'ro.product.brand'
      $mfg = gp 'ro.product.manufacturer'
      $model = gp 'ro.product.marketname'
      if (-not $model) { $model = gp 'ro.product.model' }
      $codename = gp 'ro.product.device'
      if (-not $codename) { $codename = gp 'ro.build.product' }
      $board = gp 'ro.product.board'
      $soc = gp 'ro.board.platform'
      $ver = gp 'ro.build.version.release'
      $sdk = gp 'ro.build.version.sdk'
      $patch = gp 'ro.build.version.security_patch'
      $fw = gp 'ro.miui.ui.version.name'
      if (-not $fw) { $fw = gp 'ro.build.display.id' }
      $locked = gp 'ro.boot.flash.locked'
      $vbs = gp 'ro.boot.verifiedbootstate'
      $blState = if ($locked -eq '0' -or $vbs -eq 'orange') { 'Đã mở khóa (Unlocked)' } elseif ($locked -eq '1' -or $vbs -eq 'green') { 'Đang khóa (Locked)' } else { "flash.locked=$locked / vbs=$vbs" }

      $ser = gp 'ro.boot.serialno'
      if (-not $ser) { $ser = gp 'ro.serialno' }
      $tok = gp 'ro.boot.cpuid'
      if (-not $tok) { $tok = gp 'ro.ril.oem.sno' }
      if (-not $tok) { $tok = $ser }

      $batRaw = (${adbPrefix} shell dumpsys battery 2>$null | Out-String)
      $bat = ''
      if ($batRaw -match 'level:\\s*(\\d+)') { $bat = "$($Matches[1])%" }

      $rawSummary = "Brand: $brand ($mfg)\`nModel: $model\`nCodename (ro.product.device): $codename\`nBoard: $board\`nPlatform/SoC: $soc\`nSerial/Token: $tok\`nBootloader: $blState\`nAndroid: $ver (SDK $sdk)\`nSecurity Patch: $patch\`nFirmware: $fw"

      return [PSCustomObject]@{
        mode = 'adb'
        serial = $ser
        brand = if ($brand) { $brand } else { $mfg }
        model = $model
        codename = $codename
        board = $board
        socPlatform = $soc
        androidVersion = $ver
        sdkLevel = $sdk
        securityPatch = $patch
        firmwareVersion = $fw
        bootloaderState = $blState
        batteryLevel = $bat
        deviceToken = $tok
        rawOutput = $rawSummary
      }
    }

    $res = $null
    if ($preferFb) {
      $res = Read-FastbootInfo
      if (-not $res) { $res = Read-AdbInfo }
    } else {
      $res = Read-AdbInfo
      if (-not $res) { $res = Read-FastbootInfo }
    }

    if (-not $res) {
      [PSCustomObject]@{
        mode = 'none'; serial = ''; brand = ''; model = ''; codename = ''; board = '';
        socPlatform = ''; androidVersion = ''; sdkLevel = ''; securityPatch = '';
        firmwareVersion = ''; bootloaderState = ''; batteryLevel = ''; deviceToken = '';
        rawOutput = 'Không phát hiện thiết bị ADB hoặc Fastboot nào đang kết nối.'
      } | ConvertTo-Json -Compress
    } else {
      $res | ConvertTo-Json -Compress
    }
  `;

  try {
    const info = await runPowerShellJson<AndroidDeviceDetail>(script, 25000);
    if (info.mode !== 'none') {
      onLog(
        `✓ Phát hiện thiết bị (${info.mode.toUpperCase()}): ${info.brand} ${info.model} | Codename: ${info.codename} | Token/Serial: ${info.deviceToken}`,
        'success'
      );
    } else {
      onLog('Chưa thấy thiết bị Android ở chế độ ADB hoặc Fastboot.', 'warn');
    }
    return info;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    onLog(`✗ Lỗi đọc thông tin thiết bị: ${msg}`, 'error');
    return {
      mode: 'none',
      serial: '',
      brand: '',
      model: '',
      codename: '',
      board: '',
      socPlatform: '',
      androidVersion: '',
      sdkLevel: '',
      securityPatch: '',
      firmwareVersion: '',
      bootloaderState: '',
      batteryLevel: '',
      deviceToken: '',
      rawOutput: msg,
    };
  }
}

export async function rebootAndroidMode(
  mode: 'system' | 'recovery' | 'bootloader' | 'fastbootd',
  serial: string | undefined,
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeSerial = serial && /^[A-Za-z0-9._:-]+$/.test(serial) ? serial : '';
  const adbP = safeSerial ? `adb -s ${safeSerial}` : 'adb';
  const fbP = safeSerial ? `fastboot -s ${safeSerial}` : 'fastboot';
  onLog(`▶ Đang gửi lệnh khởi động lại thiết bị sang chế độ: ${mode.toUpperCase()}...`, 'info');
  const script =
    mode === 'system'
      ? `${adbP} reboot 2>$null; if ($LASTEXITCODE -ne 0) { ${fbP} reboot }`
      : mode === 'recovery'
      ? `${adbP} reboot recovery`
      : mode === 'fastbootd'
      ? `${adbP} reboot fastboot 2>$null; if ($LASTEXITCODE -ne 0) { ${fbP} reboot fastboot }`
      : `${adbP} reboot bootloader 2>$null; if ($LASTEXITCODE -ne 0) { ${fbP} reboot-bootloader }`;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã gửi lệnh khởi động lại sang ${mode}.` : 'Không thể gửi lệnh khởi động lại.',
  };
}

export async function installApkFiles(
  apkPaths: string[],
  serial: string | undefined,
  onLog: StreamCallback
): Promise<ActionResult> {
  const valid = apkPaths.filter((p) => p && fs.existsSync(p) && p.toLowerCase().endsWith('.apk'));
  if (valid.length === 0) return { ok: false, message: 'Chưa chọn tệp .apk hợp lệ.' };
  const safeSerial = serial && /^[A-Za-z0-9._:-]+$/.test(serial) ? `-s ${serial}` : '';
  let okCount = 0;
  for (let i = 0; i < valid.length; i++) {
    const p = valid[i];
    onLog(`[${i + 1}/${valid.length}] Đang cài APK: ${path.basename(p)}...`, 'info');
    const safePath = p.replace(/'/g, "''");
    const { exitCode } = await runPowerShellStream(`adb ${safeSerial} install -r '${safePath}'`, onLog);
    if (exitCode === 0) okCount++;
  }
  return {
    ok: okCount === valid.length,
    message: `Đã cài xong ${okCount}/${valid.length} tệp APK.`,
  };
}

export async function listAndroidPackages(
  serial: string | undefined,
  thirdPartyOnly: boolean
): Promise<AndroidPackageItem[]> {
  const safeSerial = serial && /^[A-Za-z0-9._:-]+$/.test(serial) ? `-s ${serial}` : '';
  const flag = thirdPartyOnly ? '-3' : '';
  const res = await runPowerShell(`adb ${safeSerial} shell pm list packages ${flag} 2>$null`, 20000);
  if (!res.stdout) return [];
  return res.stdout
    .split(/\r?\n/)
    .map((l) => l.replace(/^package:/, '').trim())
    .filter(Boolean)
    .sort()
    .map((packageName) => ({ packageName, isThirdParty: thirdPartyOnly }));
}

export async function uninstallAndroidPackage(
  packageName: string,
  serial: string | undefined,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!/^[a-zA-Z0-9._-]+$/.test(packageName)) {
    return { ok: false, message: 'Tên gói ứng dụng không hợp lệ.' };
  }
  const safeSerial = serial && /^[A-Za-z0-9._:-]+$/.test(serial) ? `-s ${serial}` : '';
  onLog(`▶ Đang gỡ gói ${packageName} (cho User 0)...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `adb ${safeSerial} shell pm uninstall -k --user 0 ${packageName}`,
    onLog
  );
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã gỡ gói ${packageName}.` : `Không thể gỡ gói ${packageName}.`,
  };
}

export async function listAdbDevices(): Promise<AdbDeviceInfo[]> {
  const res = await runPowerShell('adb devices -l 2>$null');
  if (!res.stdout) return [];
  const lines = res.stdout.split(/\r?\n/).slice(1);
  const devices: AdbDeviceInfo[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(/\s+/);
    if (parts.length >= 2) {
      const serial = parts[0];
      const state = parts[1];
      const modelMatch = trimmed.match(/model:([^\s]+)/);
      devices.push({
        serial,
        state,
        model: modelMatch ? modelMatch[1].replace(/_/g, ' ') : serial,
      });
    }
  }
  return devices;
}

export async function launchScrcpy(
  options: { serial?: string; turnScreenOff?: boolean; maxFps?: number; alwaysOnTop?: boolean },
  onLog: StreamCallback
): Promise<ActionResult> {
  const args: string[] = [];
  if (options.serial && /^[A-Za-z0-9._:-]+$/.test(options.serial)) {
    args.push(`-s ${options.serial}`);
  }
  if (options.turnScreenOff) args.push('--turn-screen-off');
  if (options.alwaysOnTop) args.push('--always-on-top');
  args.push(`--max-fps=${options.maxFps || 60}`);

  const argStr = args.join(' ');
  onLog(`Đang mở Scrcpy (${argStr})...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `Start-Process -FilePath 'scrcpy' -ArgumentList '${argStr}'`,
    onLog
  );
  if (exitCode === 0) {
    onLog('✓ Đã khởi chạy cửa sổ chiếu màn hình Android (Scrcpy).', 'success');
    return { ok: true, message: 'Đã mở Scrcpy thành công!' };
  }
  return {
    ok: false,
    message: 'Không thể khởi chạy Scrcpy. Hãy chắc chắn đã cài Scrcpy và bật USB Debugging trên điện thoại.',
  };
}

export async function connectAdbWifi(ip: string, onLog: StreamCallback): Promise<ActionResult> {
  const cleanIp = ip.trim();
  if (!/^\d{1,3}(\.\d{1,3}){3}(:\d+)?$/.test(cleanIp)) {
    return { ok: false, message: 'Địa chỉ IP điện thoại không hợp lệ (ví dụ: 192.168.1.50).' };
  }
  const target = cleanIp.includes(':') ? cleanIp : `${cleanIp}:5555`;
  onLog(`Đang mở cổng ADB TCP 5555 và kết nối tới ${target}...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `adb tcpip 5555 2>$null; Start-Sleep -Milliseconds 600; adb connect ${target}`,
    onLog
  );
  return {
    ok: exitCode === 0,
    message:
      exitCode === 0
        ? `Đã gửi lệnh kết nối ADB Wi-Fi tới ${target}.`
        : 'Kết nối ADB Wi-Fi thất bại. Hãy cắm cáp USB trước để bật tcpip 5555.',
  };
}

// ============================================================
// 2. QR SHARE LAN (GỬI / NHẬN FILE & CLIPBOARD 2 CHIỀU KHÔNG CẦN APP)
// ============================================================

let server: http.Server | null = null;
let currentPort = 8765;
let sharedFiles: { id: string; name: string; fullPath: string; size: number }[] = [];
const receiveDir = path.join(os.homedir(), 'Downloads', 'WinKit-Share');

function getLocalLanIp(): string {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

function renderMobileHtml(): string {
  const fileLinks = sharedFiles
    .map(
      (f) =>
        `<div class="item"><span>${f.name.replace(/</g, '&lt;')}</span><a class="btn" href="/download/${encodeURIComponent(
          f.id
        )}">Tải về</a></div>`
    )
    .join('');

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>WinKit KTV — Chia Sẻ LAN</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background:#0f172a; color:#f8fafc; margin:0; padding:16px; }
  .card { background:#1e293b; border-radius:16px; padding:16px; margin-bottom:14px; border:1px solid #334155; }
  h2 { margin:0 0 10px; font-size:16px; color:#38bdf8; }
  textarea { width:100%; box-sizing:border-box; border-radius:10px; border:1px solid #475569; background:#0f172a; color:#fff; padding:10px; font-size:14px; }
  .row { display:flex; gap:8px; margin-top:8px; flex-wrap:wrap; }
  .btn { background:#2563eb; color:#fff; border:none; border-radius:10px; padding:10px 14px; font-weight:600; font-size:13px; text-decoration:none; cursor:pointer; }
  .btn.green { background:#059669; }
  .item { display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 0; border-bottom:1px solid #334155; font-size:13px; }
  #msg { font-size:13px; color:#34d399; margin-top:8px; }
</style>
</head>
<body>
  <div class="card">
    <h2>📋 Clipboard 2 Chiều (PC ↔ Điện Thoại)</h2>
    <textarea id="clip" rows="4" placeholder="Nhập hoặc dán chữ để gửi sang máy tính..."></textarea>
    <div class="row">
      <button class="btn" onclick="sendClip()">Gửi sang PC</button>
      <button class="btn green" onclick="getClip()">Lấy Clipboard từ PC</button>
    </div>
    <div id="msg"></div>
  </div>

  <div class="card">
    <h2>📤 Gửi File từ Điện Thoại → PC</h2>
    <input type="file" id="fileInput" style="width:100%;color:#cbd5e1;margin-bottom:8px;" />
    <button class="btn green" onclick="uploadFile()">Tải file lên Máy tính</button>
    <div id="upMsg" style="font-size:13px;color:#34d399;margin-top:8px;"></div>
  </div>

  <div class="card">
    <h2>📥 File chia sẻ từ Máy tính</h2>
    ${fileLinks || '<div style="font-size:13px;color:#94a3b8;">Chưa có file nào được chia sẻ từ PC.</div>'}
  </div>

<script>
async function sendClip() {
  const text = document.getElementById('clip').value;
  await fetch('/api/clipboard', { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:text });
  document.getElementById('msg').textContent = '✓ Đã gửi vào Clipboard máy tính!';
}
async function getClip() {
  const res = await fetch('/api/clipboard');
  const txt = await res.text();
  document.getElementById('clip').value = txt;
  try { await navigator.clipboard.writeText(txt); } catch {}
  document.getElementById('msg').textContent = '✓ Đã lấy Clipboard từ máy tính!';
}
async function uploadFile() {
  const input = document.getElementById('fileInput');
  if (!input.files.length) return;
  const f = input.files[0];
  document.getElementById('upMsg').textContent = 'Đang gửi ' + f.name + '...';
  const res = await fetch('/api/upload?name=' + encodeURIComponent(f.name), { method:'POST', body: f });
  document.getElementById('upMsg').textContent = res.ok ? '✓ Đã lưu vào Downloads/WinKit-Share trên PC!' : '✗ Lỗi gửi file';
}
</script>
</body>
</html>`;
}

export async function startLanShareServer(onLog: StreamCallback): Promise<LanShareStatus> {
  if (server) {
    return getLanShareStatus();
  }
  fs.mkdirSync(receiveDir, { recursive: true });

  server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', `http://localhost:${currentPort}`);

    if (req.method === 'GET' && reqUrl.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderMobileHtml());
      return;
    }

    if (reqUrl.pathname === '/api/clipboard' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(clipboard.readText() || '');
      return;
    }

    if (reqUrl.pathname === '/api/clipboard' && req.method === 'POST') {
      const chunks: Buffer[] = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        const txt = Buffer.concat(chunks).toString('utf8');
        clipboard.writeText(txt);
        onLog(`📋 Đã nhận Clipboard từ điện thoại (${txt.length} ký tự).`, 'success');
        res.writeHead(200);
        res.end('OK');
      });
      return;
    }

    if (reqUrl.pathname === '/api/upload' && req.method === 'POST') {
      const rawName = path.basename(reqUrl.searchParams.get('name') || `file_${Date.now()}`);
      const safeName = rawName.replace(/[<>:"/\\|?*]/g, '_');
      const outPath = path.join(receiveDir, safeName);
      const ws = fs.createWriteStream(outPath);
      req.pipe(ws);
      ws.on('finish', () => {
        onLog(`📥 Đã nhận file từ điện thoại: ${outPath}`, 'success');
        res.writeHead(200);
        res.end('OK');
      });
      ws.on('error', () => {
        res.writeHead(500);
        res.end('Error');
      });
      return;
    }

    if (reqUrl.pathname.startsWith('/download/') && req.method === 'GET') {
      const id = decodeURIComponent(reqUrl.pathname.replace('/download/', ''));
      const found = sharedFiles.find((f) => f.id === id);
      if (!found || !fs.existsSync(found.fullPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, {
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(found.name)}`,
        'Content-Type': 'application/octet-stream',
      });
      fs.createReadStream(found.fullPath).pipe(res);
      return;
    }

    res.writeHead(404);
    res.end('Not Found');
  });

  await new Promise<void>((resolve, reject) => {
    server!.once('error', reject);
    server!.listen(currentPort, '0.0.0.0', () => resolve());
  });

  const status = await getLanShareStatus();
  onLog(`✓ Đã bật máy chủ QR Share LAN tại ${status.url}`, 'success');
  return status;
}

export async function stopLanShareServer(onLog: StreamCallback): Promise<LanShareStatus> {
  if (server) {
    await new Promise<void>((resolve) => server!.close(() => resolve()));
    server = null;
    onLog('Đã tắt máy chủ QR Share LAN.', 'info');
  }
  return getLanShareStatus();
}

export async function addSharedFile(filePath: string): Promise<LanShareStatus> {
  if (filePath && fs.existsSync(filePath)) {
    const st = fs.statSync(filePath);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    sharedFiles.push({
      id,
      name: path.basename(filePath),
      fullPath: filePath,
      size: st.size,
    });
  }
  return getLanShareStatus();
}

export async function removeSharedFile(id: string): Promise<LanShareStatus> {
  sharedFiles = sharedFiles.filter((f) => f.id !== id);
  return getLanShareStatus();
}

export async function getLanShareStatus(): Promise<LanShareStatus> {
  const ip = getLocalLanIp();
  const url = `http://${ip}:${currentPort}`;
  const qrDataUrl = server ? await QRCode.toDataURL(url, { width: 220, margin: 1 }) : '';
  return {
    running: Boolean(server),
    url,
    qrDataUrl,
    receiveDir,
    sharedFiles: sharedFiles.map(({ id, name, size }) => ({ id, name, size })),
  };
}
