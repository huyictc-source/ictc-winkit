import { runPowerShell, runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, LaptopPowerConfig, SecurityExpertStatus } from '../shared-types';

// ============================================================
// 1. LIVE STATUS READER (SECURITY & EXPERT)
// ============================================================

export async function getSecurityExpertStatus(): Promise<SecurityExpertStatus> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $smb1Reg = (Get-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\LanmanServer\\Parameters' -Name 'SMB1').SMB1
    $wshVal = (Get-ItemProperty -Path 'HKLM:\\Software\\Microsoft\\Windows Script Host\\Settings' -Name 'Enabled').Enabled
    $uacVal = (Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System' -Name 'EnableLUA').EnableLUA
    $ssVal = (Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Explorer' -Name 'SmartScreenEnabled').SmartScreenEnabled
    $devVal = (Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\AppModelUnlock' -Name 'AllowDevelopmentWithoutDevLicense').AllowDevelopmentWithoutDevLicense
    $fastVal = (Get-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power' -Name 'HiberbootEnabled').HiberbootEnabled
    $sysMain = (Get-Service -Name 'SysMain').Status -eq 'Running'
    $wSearch = (Get-Service -Name 'WSearch').Status -eq 'Running'
    $bcdRaw = (bcdedit /enum '{current}' 2>$null) -join ' '
    $testSign = $bcdRaw -match 'testsigning\\s+Yes'

    [PSCustomObject]@{
      smbv1Disabled = ($smb1Reg -eq 0)
      wshBlocked = ($wshVal -eq 0)
      uacEnabled = ($null -eq $uacVal -or $uacVal -ne 0)
      smartScreenEnabled = ($ssVal -ne 'Off')
      sysMainRunning = [bool]$sysMain
      wSearchRunning = [bool]$wSearch
      devModeEnabled = ($devVal -eq 1)
      testSigningEnabled = [bool]$testSign
      fastStartupEnabled = ($null -eq $fastVal -or $fastVal -ne 0)
    } | ConvertTo-Json -Compress
  `;
  try {
    return await runPowerShellJson<SecurityExpertStatus>(script, 15000);
  } catch {
    return {
      smbv1Disabled: false,
      wshBlocked: false,
      uacEnabled: true,
      smartScreenEnabled: true,
      sysMainRunning: true,
      wSearchRunning: true,
      devModeEnabled: false,
      testSigningEnabled: false,
      fastStartupEnabled: true,
    };
  }
}

// ============================================================
// 2. SECURITY HARDENING (SMBv1, WSH, PUBLIC PORTS, BROWSERS)
// ============================================================

export async function setSmbv1Disabled(
  disable: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog(`▶ ${disable ? 'Vô hiệu hóa' : 'Bật lại'} giao thức SMBv1 (Chống Ransomware)...`, 'info');
  const val = disable ? 0 : 1;
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    New-Item -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\LanmanServer\\Parameters' -Force | Out-Null
    Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\LanmanServer\\Parameters' -Name 'SMB1' -Type DWord -Value ${val}
    ${
      disable
        ? "Disable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol -NoRestart -ErrorAction SilentlyContinue | Out-Null"
        : "Enable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol -NoRestart -ErrorAction SilentlyContinue | Out-Null"
    }
    Write-Output "Đã ${disable ? 'tắt' : 'bật'} SMBv1 thành công."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${disable ? 'vô hiệu hóa' : 'bật lại'} SMBv1.` : 'Thất bại (cần quyền Admin).',
  };
}

export async function setBlockWshScripts(
  block: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog(`▶ ${block ? 'Chặn' : 'Cho phép'} thực thi script WSH (.vbs/.js/.wsh)...`, 'info');
  const val = block ? 0 : 1;
  const script = `
    New-Item -Path 'HKLM:\\Software\\Microsoft\\Windows Script Host\\Settings' -Force | Out-Null
    Set-ItemProperty -Path 'HKLM:\\Software\\Microsoft\\Windows Script Host\\Settings' -Name 'Enabled' -Type DWord -Value ${val}
    Write-Output "Đã ${block ? 'chặn' : 'mở lại'} Windows Script Host."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${block ? 'chặn' : 'cho phép'} Windows Script Host.` : 'Thất bại (cần quyền Admin).',
  };
}

export async function setBlockPublicDangerousPorts(
  block: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog(`▶ ${block ? 'Chặn' : 'Gỡ chặn'} các cổng nguy hiểm (135, 139, 445) trên mạng Public...`, 'info');
  const script = block
    ? `
      Remove-NetFirewallRule -DisplayName 'WinKit Block Dangerous Public Ports' -ErrorAction SilentlyContinue
      New-NetFirewallRule -DisplayName 'WinKit Block Dangerous Public Ports' -Direction Inbound -Profile Public -Protocol TCP -LocalPort 135,139,445 -Action Block -ErrorAction Stop | Out-Null
      Write-Output 'Đã chặn TCP 135, 139, 445 trên mạng Public (Wi-Fi công cộng).'
    `
    : `
      Remove-NetFirewallRule -DisplayName 'WinKit Block Dangerous Public Ports' -ErrorAction SilentlyContinue
      Write-Output 'Đã gỡ rule chặn port mạng Public.'
    `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${block ? 'chặn' : 'gỡ chặn'} port 135/139/445 mạng Public.` : 'Thất bại (cần quyền Admin).',
  };
}

export async function hardenBrowserPolicy(
  browser: 'edge' | 'chrome' | 'firefox',
  enable: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog(`▶ ${enable ? 'Áp dụng' : 'Gỡ bỏ'} chính sách bảo mật Hardening cho ${browser.toUpperCase()}...`, 'info');
  let script = '';
  if (browser === 'edge') {
    script = enable
      ? `
        $p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge'
        New-Item -Path $p -Force | Out-Null
        Set-ItemProperty -Path $p -Name 'MetricsReportingEnabled' -Type DWord -Value 0
        Set-ItemProperty -Path $p -Name 'PersonalizationReportingEnabled' -Type DWord -Value 0
        Set-ItemProperty -Path $p -Name 'TrackingPrevention' -Type DWord -Value 2
        Set-ItemProperty -Path $p -Name 'WebRtcLocalhostIpHandling' -Type String -Value 'default_public_interface_only'
        Set-ItemProperty -Path $p -Name 'HubsSidebarEnabled' -Type DWord -Value 0
        Write-Output 'Đã áp dụng Hardening Policy cho Microsoft Edge.'
      `
      : `
        $p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge'
        @('MetricsReportingEnabled','PersonalizationReportingEnabled','TrackingPrevention','WebRtcLocalhostIpHandling','HubsSidebarEnabled') | ForEach-Object {
          Remove-ItemProperty -Path $p -Name $_ -ErrorAction SilentlyContinue
        }
        Write-Output 'Đã gỡ chính sách Hardening của Edge.'
      `;
  } else if (browser === 'chrome') {
    script = enable
      ? `
        $p = 'HKLM:\\SOFTWARE\\Policies\\Google\\Chrome'
        New-Item -Path $p -Force | Out-Null
        Set-ItemProperty -Path $p -Name 'MetricsReportingEnabled' -Type DWord -Value 0
        Set-ItemProperty -Path $p -Name 'UrlKeyedAnonymizedDataCollectionEnabled' -Type DWord -Value 0
        Set-ItemProperty -Path $p -Name 'WebRtcIPHandling' -Type String -Value 'default_public_interface_only'
        Set-ItemProperty -Path $p -Name 'EnableDoNotTrack' -Type DWord -Value 1
        Write-Output 'Đã áp dụng Hardening Policy cho Google Chrome.'
      `
      : `
        $p = 'HKLM:\\SOFTWARE\\Policies\\Google\\Chrome'
        @('MetricsReportingEnabled','UrlKeyedAnonymizedDataCollectionEnabled','WebRtcIPHandling','EnableDoNotTrack') | ForEach-Object {
          Remove-ItemProperty -Path $p -Name $_ -ErrorAction SilentlyContinue
        }
        Write-Output 'Đã gỡ chính sách Hardening của Chrome.'
      `;
  } else {
    script = enable
      ? `
        $p = 'HKLM:\\SOFTWARE\\Policies\\Mozilla\\Firefox'
        New-Item -Path $p -Force | Out-Null
        Set-ItemProperty -Path $p -Name 'DisableTelemetry' -Type DWord -Value 1
        Set-ItemProperty -Path $p -Name 'DisableFirefoxStudies' -Type DWord -Value 1
        Set-ItemProperty -Path $p -Name 'DisablePocket' -Type DWord -Value 1
        Write-Output 'Đã áp dụng Hardening Policy cho Mozilla Firefox.'
      `
      : `
        $p = 'HKLM:\\SOFTWARE\\Policies\\Mozilla\\Firefox'
        @('DisableTelemetry','DisableFirefoxStudies','DisablePocket') | ForEach-Object {
          Remove-ItemProperty -Path $p -Name $_ -ErrorAction SilentlyContinue
        }
        Write-Output 'Đã gỡ chính sách Hardening của Firefox.'
      `;
  }

  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${enable ? 'bật' : 'tắt'} bảo mật cho ${browser.toUpperCase()}.` : 'Thất bại (cần quyền Admin).',
  };
}

// ============================================================
// 3. EXPERT KTV TOGGLES & ADMIN TOOL LAUNCHER
// ============================================================

export type ExpertToggleId =
  | 'uac'
  | 'smartscreen'
  | 'sysmain'
  | 'wsearch'
  | 'devmode'
  | 'testsigning';

export async function setExpertToggle(
  id: ExpertToggleId,
  enable: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog(`▶ Chuyên gia KTV: ${id} -> ${enable ? 'BẬT' : 'TẮT'}...`, 'info');
  let script = '';
  switch (id) {
    case 'uac':
      script = `Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System' -Name 'EnableLUA' -Type DWord -Value ${enable ? 1 : 0}; Write-Output "Đã ${enable ? 'bật' : 'tắt'} UAC (khởi động lại để có hiệu lực)."`;
      break;
    case 'smartscreen':
      script = `Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Explorer' -Name 'SmartScreenEnabled' -Type String -Value '${enable ? 'RequireAdmin' : 'Off'}'; Write-Output "Đã ${enable ? 'bật' : 'tắt'} Windows SmartScreen."`;
      break;
    case 'sysmain':
      script = enable
        ? `Set-Service -Name 'SysMain' -StartupType Automatic; Start-Service -Name 'SysMain' -ErrorAction SilentlyContinue; Write-Output 'Đã bật lại dịch vụ SysMain (SuperFetch).'`
        : `Stop-Service -Name 'SysMain' -Force -ErrorAction SilentlyContinue; Set-Service -Name 'SysMain' -StartupType Disabled; Write-Output 'Đã tắt SysMain (giảm 100% Disk).'`;
      break;
    case 'wsearch':
      script = enable
        ? `Set-Service -Name 'WSearch' -StartupType Automatic; Start-Service -Name 'WSearch' -ErrorAction SilentlyContinue; Write-Output 'Đã bật lại Windows Search Indexing.'`
        : `Stop-Service -Name 'WSearch' -Force -ErrorAction SilentlyContinue; Set-Service -Name 'WSearch' -StartupType Disabled; Write-Output 'Đã tắt Windows Search Indexing (giảm 100% Disk).'`;
      break;
    case 'devmode':
      script = `New-Item -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\AppModelUnlock' -Force | Out-Null; Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\AppModelUnlock' -Name 'AllowDevelopmentWithoutDevLicense' -Type DWord -Value ${enable ? 1 : 0}; Write-Output "Đã ${enable ? 'bật' : 'tắt'} Windows Developer Mode."`;
      break;
    case 'testsigning':
      script = `bcdedit /set testsigning ${enable ? 'on' : 'off'}; Write-Output "Đã ${enable ? 'bật' : 'tắt'} Driver Signature Test Mode (khởi động lại máy để áp dụng)."`;
      break;
  }
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã cập nhật ${id} thành công.` : 'Thất bại (yêu cầu quyền Administrator).',
  };
}

const ALLOWED_ADMIN_TOOLS: Record<string, string> = {
  gpedit: 'gpedit.msc',
  regedit: 'regedit.exe',
  eventvwr: 'eventvwr.msc',
  resmon: 'resmon.exe',
  perfmon: 'perfmon.exe',
  taskmgr: 'taskmgr.exe',
  devmgmt: 'devmgmt.msc',
  diskmgmt: 'diskmgmt.msc',
  services: 'services.msc',
  ncpa: 'ncpa.cpl',
  appwiz: 'appwiz.cpl',
  cmd: 'cmd.exe',
};

export async function launchAdminTool(toolKey: string): Promise<ActionResult> {
  const exe = ALLOWED_ADMIN_TOOLS[toolKey];
  if (!exe) return { ok: false, message: 'Công cụ không hợp lệ.' };
  await runPowerShell(`Start-Process '${exe}'`);
  return { ok: true, message: `Đã mở ${exe}.` };
}

// ============================================================
// 4. CONTEXT MENU MANAGER (SHELL EXTENSIONS BLOCKED)
// ============================================================

const CONTEXT_GUIDS: Record<string, { name: string; guid: string }> = {
  share: { name: 'Modern Share', guid: '{E2BF9676-5F8F-435C-97EB-11607A5BEDF7}' },
  'give-access': { name: 'Give access to', guid: '{f81e9010-6ea4-11ce-a7ff-00aa003ca9f6}' },
  'cast-device': { name: 'Cast to Device', guid: '{7AD84985-87B4-4a16-BE58-8B72A5B390F7}' },
  'include-library': { name: 'Include in library', guid: '{3dad6c5d-2167-4cae-9914-f99e41c12cfa}' },
  'restore-prev': { name: 'Restore previous versions', guid: '{596AB062-B4D2-4215-9F74-E9109B0A8153}' },
  'pin-start': { name: 'Pin to Start', guid: '{470C0EBD-5D73-4d58-9CED-E91E22E23282}' },
};

export async function setContextMenuItemHidden(
  itemId: string,
  hide: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  const entry = CONTEXT_GUIDS[itemId];
  if (!entry) return { ok: false, message: 'Mục menu không hợp lệ.' };
  onLog(`▶ ${hide ? 'Ẩn' : 'Hiện lại'} mục menu chuột phải: ${entry.name}...`, 'info');
  const regPath = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Shell Extensions\\Blocked';
  const script = hide
    ? `New-Item -Path '${regPath}' -Force | Out-Null; Set-ItemProperty -Path '${regPath}' -Name '${entry.guid}' -Type String -Value '${entry.name}'; Write-Output "Đã ẩn ${entry.name}."`
    : `Remove-ItemProperty -Path '${regPath}' -Name '${entry.guid}' -ErrorAction SilentlyContinue; Write-Output "Đã hiện lại ${entry.name}."`;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${hide ? 'ẩn' : 'hiện lại'} "${entry.name}" (khởi động lại Explorer để áp dụng).` : 'Thất bại.',
  };
}

// ============================================================
// 5. LAPTOP & POWER PROFILE
// ============================================================

export async function applyLaptopPowerConfig(
  cfg: LaptopPowerConfig,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog('▶ Đang áp dụng cấu hình Nguồn & Pin Laptop...', 'info');
  const pct = Math.max(0, Math.min(100, Math.round(cfg.batterySaverPct)));
  const script = `
    powercfg /change monitor-timeout-ac ${Math.max(0, Math.round(cfg.screenAcMin))}
    powercfg /change monitor-timeout-dc ${Math.max(0, Math.round(cfg.screenDcMin))}
    powercfg /change standby-timeout-ac ${Math.max(0, Math.round(cfg.sleepAcMin))}
    powercfg /change standby-timeout-dc ${Math.max(0, Math.round(cfg.sleepDcMin))}
    powercfg /setdcvalueindex SCHEME_CURRENT SUB_ENERGYSAVER ESBATTTHRESHOLD ${pct}
    powercfg /setactive SCHEME_CURRENT
    Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power' -Name 'HiberbootEnabled' -Type DWord -Value ${cfg.fastStartup ? 1 : 0} -ErrorAction SilentlyContinue
    Write-Output "Đã áp dụng cấu hình nguồn (Màn hình AC/DC: ${cfg.screenAcMin}/${cfg.screenDcMin}p, Sleep AC/DC: ${cfg.sleepAcMin}/${cfg.sleepDcMin}p, Battery Saver: ${pct}%)."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? 'Đã áp dụng cấu hình Nguồn & Pin Laptop!' : 'Áp dụng hoàn tất (Fast Startup cần quyền Admin).',
  };
}
