import fs from 'fs';
import path from 'path';
import os from 'os';
import { shell } from 'electron';
import { runPowerShell, runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import {
  ActionResult,
  BcdEntry,
  DesktopIconsState,
  HostsEntry,
  PowerEventLogEntry,
  SendToItem,
  WindowsServiceInfo,
} from '../shared-types';

// ============================================================
// 1. AUTO SHUTDOWN & EVENT LOG (1074 / 6008 / 41) & EXCEL EXPORT
// ============================================================

export async function schedulePowerAction(
  action: 'shutdown' | 'restart' | 'sleep' | 'hibernate',
  delaySeconds: number,
  onLog: StreamCallback
): Promise<ActionResult> {
  const secs = Math.max(0, Math.round(delaySeconds));
  if (action === 'shutdown') {
    onLog(`▶ Hẹn giờ tắt máy sau ${secs} giây...`, 'info');
    const { exitCode } = await runPowerShellStream(`shutdown /s /t ${secs}`, onLog);
    return {
      ok: exitCode === 0,
      message: exitCode === 0 ? `Đã hẹn tắt máy sau ${Math.round(secs / 60)} phút (${secs}s).` : 'Không thể đặt lịch tắt máy.',
    };
  }
  if (action === 'restart') {
    onLog(`▶ Hẹn giờ khởi động lại sau ${secs} giây...`, 'info');
    const { exitCode } = await runPowerShellStream(`shutdown /r /t ${secs}`, onLog);
    return {
      ok: exitCode === 0,
      message: exitCode === 0 ? `Đã hẹn khởi động lại sau ${Math.round(secs / 60)} phút (${secs}s).` : 'Không thể đặt lịch khởi động lại.',
    };
  }
  if (action === 'hibernate') {
    onLog('▶ Đưa máy vào chế độ Ngủ đông (Hibernate)...', 'info');
    const { exitCode } = await runPowerShellStream('shutdown /h', onLog);
    return { ok: exitCode === 0, message: exitCode === 0 ? 'Đã gửi lệnh Hibernate.' : 'Hibernate chưa được bật trên máy này.' };
  }
  onLog('▶ Đưa máy vào chế độ Ngủ (Sleep)...', 'info');
  const { exitCode } = await runPowerShellStream(
    'Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Application]::SetSuspendState([System.Windows.Forms.PowerState]::Suspend, $false, $false)',
    onLog
  );
  return { ok: exitCode === 0, message: exitCode === 0 ? 'Đã đưa máy vào chế độ Sleep.' : 'Không thể chuyển sang Sleep.' };
}

export async function cancelScheduledShutdown(onLog: StreamCallback): Promise<ActionResult> {
  onLog('▶ Hủy lịch hẹn tắt / khởi động lại máy...', 'info');
  const { exitCode } = await runPowerShellStream('shutdown /a', onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? 'Đã hủy lịch tắt máy thành công.' : 'Hiện không có lịch tắt máy nào đang chờ.',
  };
}

export async function getPowerEventLogs(maxEvents = 40): Promise<PowerEventLogEntry[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $events = Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 1074, 6008, 41 } -MaxEvents ${Math.min(100, maxEvents)}
    if (-not $events) { Write-Output '[]'; exit 0 }
    $out = $events | ForEach-Object {
      $id = [int]$_.Id
      $type = if ($id -eq 1074) { 'normal' } elseif ($id -eq 6008) { 'unexpected' } else { 'crash' }
      $user = ''
      try { if ($_.UserId) { $user = $_.UserId.Translate([System.Security.Principal.NTAccount]).Value } } catch { $user = [string]$_.UserId }
      $msg = ([string]$_.Message) -replace '\\r?\\n', ' '
      if ($msg.Length -gt 240) { $msg = $msg.Substring(0, 240) + '...' }
      [PSCustomObject]@{
        time = $_.TimeCreated.ToString('yyyy-MM-dd HH:mm:ss')
        eventId = $id
        type = $type
        user = if ($user) { $user } else { 'SYSTEM' }
        message = $msg
      }
    }
    @($out) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<PowerEventLogEntry[] | PowerEventLogEntry>(script, 25000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function exportPowerLogsExcel(
  entries: PowerEventLogEntry[],
  destFolder: string,
  technicianName: string,
  onLog: StreamCallback
): Promise<ActionResult & { filePath?: string }> {
  const outPath = path.join(
    destFolder,
    `Power_EventLog_${os.hostname()}_${new Date().toISOString().slice(0, 10)}.xls`
  );
  const esc = (s: string) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const rowsXml = entries
    .map((e) => {
      const styleId = e.type === 'normal' ? 'sNormal' : e.type === 'unexpected' ? 'sWarn' : 'sCrash';
      const label =
        e.eventId === 1074
          ? 'Tắt/Khởi động bình thường'
          : e.eventId === 6008
          ? 'Tắt nguồn đột ngột (Mất điện)'
          : 'Kernel-Power Crash / BSOD';
      return `<Row>
        <Cell><Data ss:Type="String">${esc(e.time)}</Data></Cell>
        <Cell ss:StyleID="${styleId}"><Data ss:Type="Number">${e.eventId}</Data></Cell>
        <Cell ss:StyleID="${styleId}"><Data ss:Type="String">${esc(label)}</Data></Cell>
        <Cell><Data ss:Type="String">${esc(e.user)}</Data></Cell>
        <Cell><Data ss:Type="String">${esc(e.message)}</Data></Cell>
      </Row>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="sTitle"><Font ss:Bold="1" ss:Size="14" ss:Color="#FFFFFF"/><Interior ss:Color="#0052CC" ss:Pattern="Solid"/></Style>
    <Style ss:ID="sHeader"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#1E293B" ss:Pattern="Solid"/></Style>
    <Style ss:ID="sNormal"><Font ss:Color="#047857"/><Interior ss:Color="#ECFDF5" ss:Pattern="Solid"/></Style>
    <Style ss:ID="sWarn"><Font ss:Color="#B45309"/><Interior ss:Color="#FFFBEB" ss:Pattern="Solid"/></Style>
    <Style ss:ID="sCrash"><Font ss:Color="#B91C1C"/><Interior ss:Color="#FEF2F2" ss:Pattern="Solid"/></Style>
  </Styles>
  <Worksheet ss:Name="EventLog_Power">
    <Table>
      <Column ss:Width="130"/><Column ss:Width="75"/><Column ss:Width="180"/><Column ss:Width="130"/><Column ss:Width="420"/>
      <Row><Cell ss:MergeAcross="4" ss:StyleID="sTitle"><Data ss:Type="String">BÁO CÁO NHẬT KÝ TẮT / MỞ MÁY TÍNH (ICTC WinKit)</Data></Cell></Row>
      <Row><Cell><Data ss:Type="String">Thiết bị: ${esc(os.hostname())}</Data></Cell><Cell><Data ss:Type="String">Kỹ thuật viên: ${esc(technicianName || 'ICTC Tech')}</Data></Cell><Cell><Data ss:Type="String">Ngày xuất: ${esc(new Date().toLocaleString('vi-VN'))}</Data></Cell></Row>
      <Row/>
      <Row>
        <Cell ss:StyleID="sHeader"><Data ss:Type="String">Thời gian</Data></Cell>
        <Cell ss:StyleID="sHeader"><Data ss:Type="String">Event ID</Data></Cell>
        <Cell ss:StyleID="sHeader"><Data ss:Type="String">Phân loại</Data></Cell>
        <Cell ss:StyleID="sHeader"><Data ss:Type="String">Tài khoản</Data></Cell>
        <Cell ss:StyleID="sHeader"><Data ss:Type="String">Chi tiết sự kiện</Data></Cell>
      </Row>
      ${rowsXml}
    </Table>
  </Worksheet>
</Workbook>`;

  fs.writeFileSync(outPath, xml, 'utf8');
  onLog(`✓ Đã xuất báo cáo Excel Event Log tại: ${outPath}`, 'success');
  await shell.openPath(outPath);
  return { ok: true, message: `Đã xuất file Excel: ${path.basename(outPath)}`, filePath: outPath };
}

// ============================================================
// 2. HOSTS FILE EDITOR
// ============================================================

const HOSTS_PATH = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'drivers', 'etc', 'hosts');

export async function readHostsEntries(): Promise<HostsEntry[]> {
  try {
    const raw = fs.readFileSync(HOSTS_PATH, 'utf8');
    const lines = raw.split(/\r?\n/);
    const entries: HostsEntry[] = [];
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const disabled = trimmed.startsWith('#');
      const body = disabled ? trimmed.replace(/^#+\s*/, '') : trimmed;
      const m = body.match(/^([0-9a-fA-F.:]+)\s+([^\s#]+)(?:\s*#\s*(.*))?$/);
      if (m) {
        entries.push({
          id: `${idx}-${m[1]}-${m[2]}`,
          ip: m[1],
          domain: m[2],
          comment: (m[3] || '').trim(),
          enabled: !disabled,
        });
      }
    });
    return entries;
  } catch {
    return [];
  }
}

export async function saveHostsEntries(
  entries: HostsEntry[],
  onLog: StreamCallback
): Promise<ActionResult> {
  try {
    const backupPath = `${HOSTS_PATH}.winkit.bak`;
    if (fs.existsSync(HOSTS_PATH) && !fs.existsSync(backupPath)) {
      fs.copyFileSync(HOSTS_PATH, backupPath);
    }
    const header = [
      '# Managed by ICTC WinKit Hosts Editor',
      '# 127.0.0.1 localhost',
      '# ::1 localhost',
      '',
    ];
    const lines = entries.map((e) => {
      const prefix = e.enabled ? '' : '# ';
      const comment = e.comment ? ` # ${e.comment}` : '';
      return `${prefix}${e.ip.trim()}\t${e.domain.trim()}${comment}`;
    });
    fs.writeFileSync(HOSTS_PATH, [...header, ...lines, ''].join('\r\n'), 'utf8');
    await runPowerShell('ipconfig /flushdns');
    onLog(`✓ Đã lưu ${entries.length} bản ghi vào file hosts và flush DNS.`, 'success');
    return { ok: true, message: `Đã lưu ${entries.length} bản ghi vào file hosts.` };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    onLog(`✗ Không thể ghi file hosts (cần quyền Admin): ${msg}`, 'error');
    return { ok: false, message: 'Không thể ghi file hosts (yêu cầu quyền Administrator).' };
  }
}

export async function resetHostsDefault(onLog: StreamCallback): Promise<ActionResult> {
  const defaultContent = [
    '# Copyright (c) 1993-2009 Microsoft Corp.',
    '# Default Windows Hosts File restored by ICTC WinKit',
    '127.0.0.1       localhost',
    '::1             localhost',
    '',
  ].join('\r\n');
  try {
    fs.writeFileSync(HOSTS_PATH, defaultContent, 'utf8');
    await runPowerShell('ipconfig /flushdns');
    onLog('✓ Đã khôi phục file hosts về mặc định Microsoft.', 'success');
    return { ok: true, message: 'Đã khôi phục file hosts về mặc định Microsoft.' };
  } catch {
    return { ok: false, message: 'Không thể khôi phục file hosts (cần quyền Admin).' };
  }
}

// ============================================================
// 3. SENDTO EDITOR
// ============================================================

export async function listSendToItems(): Promise<SendToItem[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $dir = Join-Path $env:APPDATA 'Microsoft\\Windows\\SendTo'
    $ws = New-Object -ComObject WScript.Shell
    $out = @()
    Get-ChildItem -Path $dir -File | Where-Object { $_.Name -ne 'desktop.ini' } | ForEach-Object {
      $target = $_.FullName
      if ($_.Extension -eq '.lnk') {
        try { $target = $ws.CreateShortcut($_.FullName).TargetPath } catch {}
      }
      $out += [PSCustomObject]@{
        name = [string]$_.BaseName
        filePath = [string]$_.FullName
        targetPath = [string]$target
      }
    }
    @($out) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<SendToItem[] | SendToItem>(script, 15000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function addSendToShortcut(
  name: string,
  targetPath: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeName = name.trim().replace(/[<>:"/\\|?*]/g, '');
  if (!safeName || !targetPath.trim()) {
    return { ok: false, message: 'Vui lòng nhập tên và đường dẫn đích.' };
  }
  const safeTarget = targetPath.trim().replace(/'/g, "''");
  const script = `
    $dir = Join-Path $env:APPDATA 'Microsoft\\Windows\\SendTo'
    $lnk = Join-Path $dir '${safeName}.lnk'
    $ws = New-Object -ComObject WScript.Shell
    $sc = $ws.CreateShortcut($lnk)
    $sc.TargetPath = '${safeTarget}'
    $sc.Save()
    Write-Output "Đã thêm SendTo: ${safeName}"
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã thêm "${safeName}" vào menu Send To.` : 'Không thể tạo shortcut SendTo.',
  };
}

export async function removeSendToShortcut(
  filePath: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    onLog(`✓ Đã xóa lối tắt Send To: ${path.basename(filePath)}`, 'success');
    return { ok: true, message: `Đã xóa "${path.basename(filePath)}" khỏi menu Send To.` };
  } catch (err: unknown) {
    return { ok: false, message: `Lỗi xóa: ${(err as Error).message}` };
  }
}

// ============================================================
// 4. DESKTOP ICONS TOGGLE
// ============================================================

const DESKTOP_ICON_GUIDS: Record<keyof DesktopIconsState, string> = {
  thisPc: '{20D04FE0-3AEA-1069-A2D8-08002B30309D}',
  userFiles: '{59031a47-3f72-44a7-89c5-5595fe6b30ee}',
  network: '{F02C1A0D-BE21-4350-88B0-7367FC96EF3C}',
  recycleBin: '{645FF040-5081-101B-9F08-00AA002F954E}',
  controlPanel: '{5399E694-6CE5-4D6C-8FCE-1D8870FDCBA0}',
};

export async function getDesktopIconsState(): Promise<DesktopIconsState> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\HideDesktopIcons\\NewStartPanel'
    $props = if (Test-Path $p) { Get-ItemProperty -Path $p } else { $null }
    function IsShown($guid, $defaultShown) {
      if ($null -eq $props -or $null -eq $props.$guid) { return $defaultShown }
      return ($props.$guid -eq 0)
    }
    [PSCustomObject]@{
      thisPc = IsShown '${DESKTOP_ICON_GUIDS.thisPc}' $false
      userFiles = IsShown '${DESKTOP_ICON_GUIDS.userFiles}' $false
      network = IsShown '${DESKTOP_ICON_GUIDS.network}' $false
      recycleBin = IsShown '${DESKTOP_ICON_GUIDS.recycleBin}' $true
      controlPanel = IsShown '${DESKTOP_ICON_GUIDS.controlPanel}' $false
    } | ConvertTo-Json -Compress
  `;
  try {
    return await runPowerShellJson<DesktopIconsState>(script, 10000);
  } catch {
    return { thisPc: false, userFiles: false, network: false, recycleBin: true, controlPanel: false };
  }
}

export async function setDesktopIcon(
  key: keyof DesktopIconsState,
  show: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  const guid = DESKTOP_ICON_GUIDS[key];
  const val = show ? 0 : 1;
  onLog(`▶ ${show ? 'Hiện' : 'Ẩn'} biểu tượng Desktop (${key})...`, 'info');
  const script = `
    $paths = @(
      'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\HideDesktopIcons\\NewStartPanel',
      'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\HideDesktopIcons\\ClassicStartMenu'
    )
    foreach ($p in $paths) {
      New-Item -Path $p -Force | Out-Null
      Set-ItemProperty -Path $p -Name '${guid}' -Type DWord -Value ${val}
    }
    $sig = '[DllImport("shell32.dll")] public static extern void SHChangeNotify(int wEventId, uint uFlags, IntPtr dwItem1, IntPtr dwItem2);'
    $type = Add-Type -MemberDefinition $sig -Name WinKitShellRefresh -Namespace WinKit -PassThru
    $type::SHChangeNotify(0x8000000, 0x1000, [IntPtr]::Zero, [IntPtr]::Zero)
    Write-Output "Đã cập nhật biểu tượng Desktop."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return { ok: exitCode === 0, message: `Đã ${show ? 'hiển thị' : 'ẩn'} icon ${key}.` };
}

// ============================================================
// 5. DATE TIME & NTP SYNC
// ============================================================

export async function syncDateTimeNtp(
  ntpServer: string,
  setVietnamTz: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeServer = (ntpServer || 'time.windows.com').replace(/[^a-zA-Z0-9.-]/g, '');
  onLog(`▶ Đồng bộ ngày giờ chuẩn qua NTP (${safeServer})...`, 'info');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    ${setVietnamTz ? 'tzutil /s "SE Asia Standard Time"; Write-Output "Đã đặt múi giờ (UTC+07:00) Bangkok, Hanoi, Jakarta."' : ''}
    Set-Service -Name w32time -StartupType Automatic
    Start-Service -Name w32time
    w32tm /config /manualpeerlist:"${safeServer}" /syncfromflags:manual /reliable:YES /update
    w32tm /resync /force
    Write-Output "Giờ hệ thống hiện tại: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã đồng bộ giờ chuẩn từ ${safeServer}.` : 'Đồng bộ thất bại (cần quyền Admin).',
  };
}

// ============================================================
// 6. BOOT MANAGER (BCD & SAFE MODE)
// ============================================================

export async function listBcdEntries(): Promise<{ timeout: number; entries: BcdEntry[] }> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $raw = bcdedit /enum all
    $timeout = 30
    $defaultId = ''
    $entries = @()
    $cur = $null
    foreach ($line in $raw) {
      if ($line -match '^timeout\\s+(\\d+)') { $timeout = [int]$Matches[1] }
      if ($line -match '^default\\s+(\\{[^}]+\\})') { $defaultId = $Matches[1] }
      if ($line -match '^identifier\\s+(.+)$') {
        if ($cur -and $cur.description) { $entries += $cur }
        $cur = [PSCustomObject]@{ identifier = $Matches[1].Trim(); description = ''; device = ''; isDefault = $false }
      } elseif ($cur) {
        if ($line -match '^description\\s+(.+)$') { $cur.description = $Matches[1].Trim() }
        if ($line -match '^device\\s+(.+)$') { $cur.device = $Matches[1].Trim() }
      }
    }
    if ($cur -and $cur.description) { $entries += $cur }
    $entries | ForEach-Object { if ($_.identifier -eq $defaultId -or $_.identifier -eq '{current}') { $_.isDefault = $true } }
    [PSCustomObject]@{ timeout = $timeout; entries = @($entries | Where-Object { $_.identifier -ne '{bootmgr}' }) } | ConvertTo-Json -Depth 3 -Compress
  `;
  try {
    const res = await runPowerShellJson<{ timeout: number; entries: BcdEntry[] | BcdEntry }>(script, 15000);
    return {
      timeout: res.timeout ?? 30,
      entries: Array.isArray(res.entries) ? res.entries : res.entries ? [res.entries] : [],
    };
  } catch {
    return { timeout: 30, entries: [] };
  }
}

export async function setBcdTimeout(seconds: number, onLog: StreamCallback): Promise<ActionResult> {
  const sec = Math.max(0, Math.min(300, Math.round(seconds)));
  onLog(`▶ Đặt thời gian chờ menu Boot (BCD Timeout) = ${sec} giây...`, 'info');
  const { exitCode } = await runPowerShellStream(`bcdedit /timeout ${sec}`, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã đặt Boot Timeout = ${sec} giây.` : 'Thất bại (cần quyền Admin).',
  };
}

export async function toggleSafeBoot(enable: boolean, onLog: StreamCallback): Promise<ActionResult> {
  onLog(`▶ ${enable ? 'Bật' : 'Tắt'} chế độ khởi động Safe Mode...`, 'info');
  const cmd = enable
    ? 'bcdedit /set "{current}" safeboot minimal'
    : 'bcdedit /deletevalue "{current}" safeboot';
  const { exitCode } = await runPowerShellStream(cmd, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${enable ? 'bật' : 'tắt'} Safe Mode cho lần khởi động tới.` : 'Thất bại (cần quyền Admin).',
  };
}

export async function openMsConfig(): Promise<void> {
  await runPowerShell('Start-Process msconfig.exe');
}

// ============================================================
// 7. SERVICES MANAGER
// ============================================================

export async function listWindowsServices(): Promise<WindowsServiceInfo[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $list = Get-Service | Sort-Object DisplayName | ForEach-Object {
      [PSCustomObject]@{
        name = [string]$_.Name
        displayName = [string]$_.DisplayName
        status = [string]$_.Status
        startType = [string]$_.StartType
      }
    }
    @($list) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<WindowsServiceInfo[] | WindowsServiceInfo>(script, 25000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function controlWindowsService(
  serviceName: string,
  action: 'start' | 'stop' | 'restart' | 'Automatic' | 'Manual' | 'Disabled',
  onLog: StreamCallback
): Promise<ActionResult> {
  const safe = serviceName.replace(/[^a-zA-Z0-9_.-]/g, '');
  if (!safe) return { ok: false, message: 'Tên dịch vụ không hợp lệ.' };
  let cmd = '';
  if (action === 'start') cmd = `Start-Service -Name '${safe}' -ErrorAction Stop`;
  else if (action === 'stop') cmd = `Stop-Service -Name '${safe}' -Force -ErrorAction Stop`;
  else if (action === 'restart') cmd = `Restart-Service -Name '${safe}' -Force -ErrorAction Stop`;
  else cmd = `Set-Service -Name '${safe}' -StartupType ${action} -ErrorAction Stop`;

  onLog(`▶ Dịch vụ ${safe}: ${action}...`, 'info');
  const { exitCode } = await runPowerShellStream(`${cmd}; Write-Output "Xong: ${safe} (${action})"`, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã thực hiện ${action} cho dịch vụ ${safe}.` : 'Thất bại (cần quyền Admin hoặc dịch vụ đang bị khóa).',
  };
}
