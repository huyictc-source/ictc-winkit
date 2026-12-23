import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { clipboard } from 'electron';
import QRCode from 'qrcode';
import { runPowerShell, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, AdbDeviceInfo, LanShareStatus } from '../shared-types';

// ============================================================
// 1. SCRCPY & ADB (CHIẾU & ĐIỀU KHIỂN ANDROID 60 FPS)
// ============================================================

export async function checkScrcpyAvailable(): Promise<{ scrcpy: boolean; adb: boolean }> {
  const [s, a] = await Promise.all([
    runPowerShell('Get-Command scrcpy -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source'),
    runPowerShell('Get-Command adb -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source'),
  ]);
  return {
    scrcpy: Boolean(s.stdout),
    adb: Boolean(a.stdout),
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
