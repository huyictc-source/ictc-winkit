import fs from 'fs';
import path from 'path';
import os from 'os';
import https from 'https';
import { runPowerShell, runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import {
  ActionResult,
  AutoInstallConfig,
  IrstCheckInfo,
  PhysicalDiskMapItem,
  RemoteClientIds,
} from '../shared-types';
import { generateAutounattendXml } from './win-install';
import { generateOdtXml } from './office';

// ============================================================
// 1. VISUAL DISK MAP (DISKS + PARTITIONS + VOLUMES)
// ============================================================

export async function getVisualDiskMap(): Promise<PhysicalDiskMapItem[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $disks = Get-Disk | Sort-Object Number
    $out = @()
    foreach ($d in $disks) {
      $parts = Get-Partition -DiskNumber $d.Number | Sort-Object PartitionNumber
      $pList = @()
      foreach ($p in $parts) {
        $vol = $p | Get-Volume -ErrorAction SilentlyContinue
        $dl = if ($p.DriveLetter) { "$($p.DriveLetter):" } else { '' }
        $fs = if ($vol -and $vol.FileSystem) { [string]$vol.FileSystem } else { [string]$p.Type }
        $lbl = if ($vol -and $vol.FileSystemLabel) { [string]$vol.FileSystemLabel } elseif ($p.Type -eq 'System') { 'EFI' } elseif ($p.Type -eq 'Recovery') { 'Recovery' } else { 'Partition' }
        $sizeGB = [math]::Round($p.Size / 1GB, 2)
        $freeGB = if ($vol -and $vol.SizeRemaining) { [math]::Round($vol.SizeRemaining / 1GB, 2) } else { 0 }
        $ptype = 'data'
        if ($p.Type -eq 'System' -or $lbl -eq 'EFI') { $ptype = 'efi' }
        elseif ($p.Type -eq 'Recovery') { $ptype = 'recovery' }
        elseif ($d.BusType -eq 'USB') { $ptype = 'usb' }
        elseif ($dl -eq 'C:' -or ($dl -and (Test-Path "$dl\\Windows\\System32\\ntoskrnl.exe"))) { $ptype = 'windows' }

        if ($sizeGB -ge 0.05) {
          $pList += [PSCustomObject]@{
            partitionNumber = [int]$p.PartitionNumber
            driveLetter = $dl
            label = $lbl
            fileSystem = $fs
            sizeGB = $sizeGB
            freeGB = $freeGB
            type = $ptype
            isSystem = ($dl -eq 'C:')
          }
        }
      }
      $out += [PSCustomObject]@{
        diskNumber = [int]$d.Number
        friendlyName = [string]$d.FriendlyName
        busType = [string]$d.BusType
        partitionStyle = [string]$d.PartitionStyle
        sizeGB = [math]::Round($d.Size / 1GB, 1)
        partitions = @($pList)
      }
    }
    @($out) | ConvertTo-Json -Depth 4 -Compress
  `;
  try {
    const res = await runPowerShellJson<PhysicalDiskMapItem[] | PhysicalDiskMapItem>(script, 20000);
    if (!res) return [];
    const arr = Array.isArray(res) ? res : [res];
    return arr.map((d) => ({
      ...d,
      partitions: Array.isArray(d.partitions) ? d.partitions : d.partitions ? [d.partitions] : [],
    }));
  } catch {
    return [];
  }
}

// ============================================================
// 2. INTEL RST / VMD CONTROLLER DETECTOR
// ============================================================

export async function checkIntelRstRequirement(): Promise<IrstCheckInfo> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $cpu = (Get-CimInstance Win32_Processor | Select-Object -First 1).Name
    $ctrl = Get-CimInstance Win32_SCSIController | Select-Object -ExpandProperty Name
    $vmd = $ctrl | Where-Object { $_ -match 'VMD|RST|Intel.*RAID|Optane' } | Select-Object -First 1
    if ($vmd) {
      [PSCustomObject]@{
        needed = $true
        reason = 'Phát hiện bộ điều khiển Intel RST/VMD — nên nạp Driver IRST khi cài Windows mới'
        controllerName = [string]$vmd
      } | ConvertTo-Json -Compress
    } else {
      $isAmd = $cpu -match 'AMD'
      [PSCustomObject]@{
        needed = $false
        reason = if ($isAmd) { 'Không cần (CPU AMD / AHCI chuẩn)' } else { 'Không cần (AHCI / NVMe chuẩn)' }
        controllerName = [string]($ctrl | Select-Object -First 1)
      } | ConvertTo-Json -Compress
    }
  `;
  try {
    return await runPowerShellJson<IrstCheckInfo>(script, 15000);
  } catch {
    return { needed: false, reason: 'Không xác định (AHCI mặc định)', controllerName: '' };
  }
}

// ============================================================
// 3. POST-INSTALL SCRIPT GENERATOR (WINDOWS SETUPCOMPLETE + PS1)
// ============================================================

const TWEAK_SNIPPETS: Record<string, string> = {
  'disable-win-update': `Stop-Service wuauserv -Force -ErrorAction SilentlyContinue; Set-Service wuauserv -StartupType Disabled -ErrorAction SilentlyContinue; New-Item 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU' -Force | Out-Null; Set-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU' -Name NoAutoUpdate -Type DWord -Value 1`,
  'enable-hyperv': `Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -All -NoRestart -ErrorAction SilentlyContinue`,
  'enable-directplay': `Enable-WindowsOptionalFeature -Online -FeatureName LegacyComponents -NoRestart -ErrorAction SilentlyContinue; Enable-WindowsOptionalFeature -Online -FeatureName DirectPlay -NoRestart -ErrorAction SilentlyContinue`,
  'enable-ie-mode': `New-Item 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' -Force | Out-Null; Set-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' -Name InternetExplorerIntegrationLevel -Type DWord -Value 1`,
  'disable-cortana': `New-Item 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Windows Search' -Force | Out-Null; Set-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Windows Search' -Name AllowCortana -Type DWord -Value 0; Get-AppxPackage *Microsoft.549981C3F5F10* | Remove-AppxPackage -ErrorAction SilentlyContinue`,
  'disable-bing-search': `New-Item 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' -Force | Out-Null; Set-ItemProperty 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' -Name DisableSearchBoxSuggestions -Type DWord -Value 1; New-Item 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' -Force | Out-Null; Set-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' -Name BingSearchEnabled -Type DWord -Value 0`,
  'show-clock-seconds': `Set-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name ShowSecondsInSystemClock -Type DWord -Value 1`,
  'classic-context-menu': `New-Item 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\\InprocServer32' -Force | Out-Null; Set-ItemProperty 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\\InprocServer32' -Name '(default)' -Value ''`,
  'show-file-ext': `Set-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name HideFileExt -Type DWord -Value 0`,
  'disable-telemetry': `New-Item 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' -Force | Out-Null; Set-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' -Name AllowTelemetry -Type DWord -Value 0; Stop-Service DiagTrack -Force -ErrorAction SilentlyContinue; Set-Service DiagTrack -StartupType Disabled -ErrorAction SilentlyContinue`,
  'disable-hibernate': `powercfg -h off`,
  'ultimate-power': `powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61 | Out-Null; powercfg /setactive e9a42b02-d5df-448d-aa00-03f14749eb61`,
  'disable-fast-startup': `Set-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power' -Name HiberbootEnabled -Type DWord -Value 0 -ErrorAction SilentlyContinue`,
};

export function generatePostInstallPs1(cfg: AutoInstallConfig): string {
  const lines: string[] = [
    '# ICTC WinKit Auto-Install Post-Setup Script',
    '$ErrorActionPreference = "SilentlyContinue"',
    'Write-Output "=== ICTC WinKit Post-Install Automation ==="',
    '',
  ];

  if (cfg.enableDotNet35) {
    lines.push('Write-Output "[.NET 3.5] Kích hoạt .NET Framework 3.5..."');
    lines.push('Enable-WindowsOptionalFeature -Online -FeatureName NetFx3 -All -NoRestart | Out-Null');
  }

  if (cfg.removeBloatware.length > 0) {
    lines.push(`Write-Output "[Debloat] Gỡ ${cfg.removeBloatware.length} gói Bloatware..."`);
    for (const pkg of cfg.removeBloatware) {
      const safe = pkg.replace(/[^a-zA-Z0-9._-]/g, '');
      if (safe) {
        lines.push(`Get-AppxPackage -AllUsers '*${safe}*' | Remove-AppxPackage -ErrorAction SilentlyContinue`);
        lines.push(`Get-AppxProvisionedPackage -Online | Where-Object { $_.DisplayName -like '*${safe}*' } | Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue | Out-Null`);
      }
    }
  }

  if (cfg.postTweaks.length > 0) {
    lines.push(`Write-Output "[Tweaks] Áp dụng ${cfg.postTweaks.length} tùy chỉnh Windows..."`);
    for (const tid of cfg.postTweaks) {
      if (TWEAK_SNIPPETS[tid]) lines.push(TWEAK_SNIPPETS[tid]);
    }
  }

  if (cfg.wingetIds.length > 0) {
    lines.push(`Write-Output "[Apps] Cài đặt ${cfg.wingetIds.length} phần mềm qua Winget..."`);
    for (const wid of cfg.wingetIds) {
      const safe = wid.replace(/[^A-Za-z0-9._+-]/g, '');
      if (safe) {
        lines.push(`Write-Output "  -> Cài đặt ${safe}..."`);
        lines.push(`winget install --id "${safe}" --exact --silent --accept-package-agreements --accept-source-agreements --disable-interactivity`);
      }
    }
  }

  if (cfg.customInstallers.length > 0) {
    lines.push('Write-Output "[CustomApps] Cài đặt các tệp .exe / .msi riêng..."');
    lines.push('$customDir = Join-Path $PSScriptRoot "CustomApps"');
    lines.push('if (Test-Path $customDir) {');
    lines.push('  Get-ChildItem -Path $customDir -File | ForEach-Object {');
    lines.push('    Write-Output "  -> Chạy $($_.Name)..."');
    lines.push('    if ($_.Extension -eq ".msi") { Start-Process msiexec.exe -ArgumentList "/i `"$($_.FullName)`" /qn /norestart" -Wait }');
    lines.push('    else { Start-Process $_.FullName -ArgumentList "/S" -Wait }');
    lines.push('  }');
    lines.push('}');
  }

  if (cfg.installOfficeOdt) {
    lines.push('Write-Output "[Office] Khởi chạy cài đặt Microsoft Office LTSC 2024 qua ODT..."');
    lines.push('$odtXml = Join-Path $PSScriptRoot "office_config.xml"');
    lines.push('if (Test-Path $odtXml) {');
    lines.push('  $page = Invoke-WebRequest -Uri "https://www.microsoft.com/en-us/download/details.aspx?id=49117" -UseBasicParsing');
    lines.push('  $m = [regex]::Match($page.Content, "https://download\\.microsoft\\.com/download/[^\\"\\s]+officedeploymenttool[^\\"\\s]+\\.exe")');
    lines.push('  if ($m.Success) {');
    lines.push('    $odtDir = Join-Path $env:TEMP "ICTC-ODT"; New-Item $odtDir -ItemType Directory -Force | Out-Null');
    lines.push('    $dl = Join-Path $odtDir "odt.exe"; Invoke-WebRequest $m.Value -OutFile $dl -UseBasicParsing');
    lines.push('    Start-Process $dl -ArgumentList "/quiet /extract:`"$odtDir`"" -Wait');
    lines.push('    Start-Process (Join-Path $odtDir "setup.exe") -ArgumentList "/configure `"$odtXml`"" -WindowStyle Hidden');
    lines.push('  }');
    lines.push('}');
  }

  lines.push('Write-Output "✓ Hoàn tất quy trình Post-Install ICTC WinKit!"');
  return lines.join('\r\n');
}

function writePostInstallBundle(scriptsDir: string, cfg: AutoInstallConfig, onLog: StreamCallback) {
  fs.mkdirSync(scriptsDir, { recursive: true });
  fs.writeFileSync(path.join(scriptsDir, 'ICTC_PostInstall.ps1'), generatePostInstallPs1(cfg), 'utf8');
  fs.writeFileSync(
    path.join(scriptsDir, 'SetupComplete.cmd'),
    `@echo off\r\npowershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0ICTC_PostInstall.ps1" > "%SystemRoot%\\Temp\\ICTC_PostInstall.log" 2>&1\r\n`,
    'utf8'
  );
  if (cfg.installOfficeOdt) {
    const odtXml = generateOdtXml({
      productId: 'ProPlus2024Volume',
      arch: '64',
      language: 'vi-VN',
      apps: ['Word', 'Excel', 'PowerPoint', 'Outlook'],
      mode: 'install',
      detached: true,
    });
    fs.writeFileSync(path.join(scriptsDir, 'office_config.xml'), odtXml, 'utf8');
  }
  if (cfg.customInstallers.length > 0) {
    const customDir = path.join(scriptsDir, 'CustomApps');
    fs.mkdirSync(customDir, { recursive: true });
    for (const file of cfg.customInstallers) {
      if (fs.existsSync(file)) {
        fs.copyFileSync(file, path.join(customDir, path.basename(file)));
        onLog(`  + Đã đóng gói tệp cài riêng: ${path.basename(file)}`, 'info');
      }
    }
  }
}

export async function runAutoInstallWorkflow(
  cfg: AutoInstallConfig,
  onLog: StreamCallback
): Promise<ActionResult> {
  // MODE 1: Áp dụng trực tiếp Post-Install lên máy hiện tại
  if (cfg.mode === 'apply-current-pc') {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'winkit-postinstall-'));
    try {
      onLog('▶ Đang tạo gói kịch bản Post-Install & thực thi trực tiếp trên máy hiện tại...', 'info');
      writePostInstallBundle(tmpDir, cfg, onLog);
      const ps1 = path.join(tmpDir, 'ICTC_PostInstall.ps1').replace(/'/g, "''");
      const { exitCode } = await runPowerShellStream(
        `& '${ps1}'`,
        onLog
      );
      return {
        ok: exitCode === 0,
        message:
          exitCode === 0
            ? 'Đã hoàn tất cài đặt phần mềm, gỡ Bloatware & áp dụng tùy chỉnh Windows!'
            : 'Hoàn tất với một số cảnh báo (xem Log chi tiết).',
      };
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  // MODE 2: Xuất gói USB Auto-Install ($OEM$ + autounattend.xml)
  if (cfg.mode === 'export-usb-oem') {
    if (!cfg.exportDir) return { ok: false, message: 'Chưa chọn thư mục gốc USB hoặc thư mục xuất.' };
    onLog(`▶ Xuất bộ cài Windows Tự Động (autounattend.xml + $OEM$) vào: ${cfg.exportDir}...`, 'info');
    const xml =
      cfg.customXmlPath && fs.existsSync(cfg.customXmlPath)
        ? fs.readFileSync(cfg.customXmlPath, 'utf8')
        : generateAutounattendXml({
            username: cfg.username || 'Admin',
            password: '',
            computerName: cfg.computerName || 'ICTC-PC',
            timeZone: 'SE Asia Standard Time',
            vietnameseLocale: true,
            bypassWin11Checks: true,
            bypassNro: true,
            disableBitLockerAuto: true,
          });
    fs.writeFileSync(path.join(cfg.exportDir, 'autounattend.xml'), xml, 'utf8');
    const scriptsDir = path.join(cfg.exportDir, 'sources', '$OEM$', '$$', 'Setup', 'Scripts');
    writePostInstallBundle(scriptsDir, cfg, onLog);
    onLog(`✓ Đã xuất thành công autounattend.xml & sources\\$OEM$\\$$\\Setup\\Scripts!`, 'success');
    return {
      ok: true,
      message: `Đã xuất bộ cài Windows Tự Động vào ${cfg.exportDir}!`,
    };
  }

  // MODE 3: Bung cài Windows trực tiếp từ ISO/WIM sang phân vùng đích (DISM Apply + IRST + SetupComplete + Boot)
  if (!cfg.isoPath || !fs.existsSync(cfg.isoPath)) {
    return { ok: false, message: 'Vui lòng chọn file ISO/WIM/ESD Windows nguồn trước khi cài.' };
  }
  const drive = (cfg.targetDrive || '').trim().replace(/\\+$/, '');
  if (!/^[A-Za-z]:$/.test(drive) || drive.toUpperCase() === 'C:') {
    return {
      ok: false,
      message:
        'An toàn hệ thống: Để bung cài trực tiếp lên ổ C: đang chạy, hãy dùng chế độ "Xuất gói USB Auto-Install" hoặc chạy từ WinPE. Tại Windows đang chạy, hãy chọn phân vùng đích khác (vd: D:, E:, SSD mới).',
    };
  }

  const safeSrc = cfg.isoPath.replace(/'/g, "''");
  const isIso = cfg.isoPath.toLowerCase().endsWith('.iso');
  const idx = Math.max(1, cfg.editionIndex || 1);

  onLog(`▶ [1/4] Chuẩn bị nguồn cài Windows & bung ảnh (Index #${idx}) sang ${drive}\\...`, 'info');
  const applyScript = isIso
    ? `
      $ErrorActionPreference = 'Stop'
      $img = Mount-DiskImage -ImagePath '${safeSrc}' -PassThru
      $isoDrv = ($img | Get-Volume).DriveLetter
      try {
        $wim = "$($isoDrv):\\sources\\install.wim"
        if (-not (Test-Path $wim)) { $wim = "$($isoDrv):\\sources\\install.esd" }
        DISM /Apply-Image /ImageFile:"$wim" /Index:${idx} /ApplyDir:${drive}\\
      } finally {
        Dismount-DiskImage -ImagePath '${safeSrc}' -ErrorAction SilentlyContinue
      }
    `
    : `DISM /Apply-Image /ImageFile:"${safeSrc}" /Index:${idx} /ApplyDir:${drive}\\`;

  const applyRes = await runPowerShellStream(applyScript, onLog);
  if (applyRes.exitCode !== 0) {
    return { ok: false, message: 'Bung ảnh Windows thất bại (yêu cầu quyền Admin & phân vùng trống).' };
  }

  // [2/4] Inject IRST/VMD driver if provided
  if (cfg.irstDriverDir && fs.existsSync(cfg.irstDriverDir)) {
    onLog(`▶ [2/4] Tự nạp Driver Intel RST/VMD vào ${drive}\\...`, 'info');
    const safeDrv = cfg.irstDriverDir.replace(/'/g, "''");
    await runPowerShellStream(
      `DISM /Image:${drive}\\ /Add-Driver /Driver:"${safeDrv}" /Recurse`,
      onLog
    );
  } else {
    onLog('▶ [2/4] Bỏ qua nạp driver IRST/VMD.', 'info');
  }

  // [3/4] Write Unattend.xml & SetupComplete.cmd + PostInstall scripts
  onLog('▶ [3/4] Nhúng kịch bản Unattend.xml & tự động cài phần mềm / tối ưu sau cài đặt...', 'info');
  const pantherDir = path.join(`${drive}\\`, 'Windows', 'Panther');
  fs.mkdirSync(pantherDir, { recursive: true });
  const xml =
    cfg.customXmlPath && fs.existsSync(cfg.customXmlPath)
      ? fs.readFileSync(cfg.customXmlPath, 'utf8')
      : generateAutounattendXml({
          username: cfg.username || 'Admin',
          password: '',
          computerName: cfg.computerName || 'ICTC-PC',
          timeZone: 'SE Asia Standard Time',
          vietnameseLocale: true,
          bypassWin11Checks: true,
          bypassNro: true,
          disableBitLockerAuto: true,
        });
  fs.writeFileSync(path.join(pantherDir, 'unattend.xml'), xml, 'utf8');
  writePostInstallBundle(path.join(`${drive}\\`, 'Windows', 'Setup', 'Scripts'), cfg, onLog);

  // [4/4] Write Bootloader + UEFI Fallback bootx64.efi sync
  onLog(`▶ [4/4] Ghi mã khởi động UEFI + Legacy & đồng bộ \\EFI\\Boot\\bootx64.efi cho ${drive}\\...`, 'info');
  await runPowerShellStream(
    `
      bcdboot ${drive}\\Windows /s ${drive} /f ALL
      $mgfw = '${drive}\\EFI\\Microsoft\\Boot\\bootmgfw.efi'
      $fbDir = '${drive}\\EFI\\Boot'
      if (Test-Path $mgfw) {
        New-Item -Path $fbDir -ItemType Directory -Force | Out-Null
        Copy-Item -Path $mgfw -Destination (Join-Path $fbDir 'bootx64.efi') -Force -ErrorAction SilentlyContinue
        Write-Output '✓ Đã đồng bộ bootloader dự phòng \\EFI\\Boot\\bootx64.efi.'
      }
    `,
    onLog
  );
  onLog(`✓ Hoàn tất cài đặt Windows tự động lên ${drive}\\!`, 'success');
  return { ok: true, message: `Đã hoàn tất cài đặt Windows tự động sang ổ ${drive}\\!` };
}

// ============================================================
// 4. SAO LƯU TRƯỚC KHI CÀI (USER DATA + WIFI + DRIVER)
// ============================================================

export async function runPreInstallBackup(
  destFolder: string,
  options: {
    desktop: boolean;
    documents: boolean;
    downloads: boolean;
    pictures: boolean;
    drivers: boolean;
    wifi: boolean;
  },
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!destFolder) return { ok: false, message: 'Chưa chọn thư mục lưu sao lưu (nên chọn ổ D:/E: hoặc USB).' };
  const stamp = new Date().toISOString().slice(0, 10);
  const rootBackup = path.join(destFolder, `ICTC_PreInstall_Backup_${os.hostname()}_${stamp}`);
  fs.mkdirSync(rootBackup, { recursive: true });
  const home = os.homedir();

  onLog(`▶ Bắt đầu sao lưu trước khi cài Win vào: ${rootBackup}`, 'info');
  const folders: [boolean, string, string][] = [
    [options.desktop, path.join(home, 'Desktop'), 'Desktop'],
    [options.documents, path.join(home, 'Documents'), 'Documents'],
    [options.downloads, path.join(home, 'Downloads'), 'Downloads'],
    [options.pictures, path.join(home, 'Pictures'), 'Pictures'],
  ];

  for (const [enabled, src, name] of folders) {
    if (!enabled || !fs.existsSync(src)) continue;
    const dst = path.join(rootBackup, name);
    onLog(`  Đang sao lưu ${name}...`, 'info');
    await runPowerShell(`robocopy "${src}" "${dst}" /E /R:1 /W:1 /NFL /NDL /NJH /NJS`);
  }

  if (options.wifi) {
    onLog('  Đang sao lưu toàn bộ mật khẩu Wi-Fi...', 'info');
    const wifiDir = path.join(rootBackup, 'WiFi_Profiles');
    fs.mkdirSync(wifiDir, { recursive: true });
    await runPowerShell(`netsh wlan export profile key=clear folder="${wifiDir}"`);
  }

  if (options.drivers) {
    onLog('  Đang trích xuất toàn bộ Driver bên thứ 3...', 'info');
    const drvDir = path.join(rootBackup, 'Drivers');
    fs.mkdirSync(drvDir, { recursive: true });
    await runPowerShellStream(`Export-WindowsDriver -Online -Destination '${drvDir.replace(/'/g, "''")}' | Out-Null; Write-Output "Đã sao lưu xong Driver."`, onLog);
  }

  onLog(`✓ Hoàn tất sao lưu trước khi cài tại: ${rootBackup}`, 'success');
  return { ok: true, message: `Đã sao lưu thành công vào ${rootBackup}` };
}

// ============================================================
// 5. REMOTE HANDOFF (LẤY ID ANYDESK / ULTRAVIEWER / RUSTDESK & GỬI WEBHOOK/TELEGRAM)
// ============================================================

export async function getRemoteClientIds(): Promise<RemoteClientIds> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $adId = ''
    @("$env:ProgramData\\AnyDesk\\system.conf", "$env:APPDATA\\AnyDesk\\system.conf") | ForEach-Object {
      if (-not $adId -and (Test-Path $_)) {
        $m = Select-String -Path $_ -Pattern 'ad\\.anynet\\.id=(\\d+)' | Select-Object -First 1
        if ($m) { $adId = $m.Matches[0].Groups[1].Value }
      }
    }
    $rdId = ''
    @("$env:APPDATA\\RustDesk\\config\\RustDesk.toml", "$env:ProgramData\\RustDesk\\config\\RustDesk.toml") | ForEach-Object {
      if (-not $rdId -and (Test-Path $_)) {
        $m = Select-String -Path $_ -Pattern "id\\s*=\\s*'([^']+)'" | Select-Object -First 1
        if ($m) { $rdId = $m.Matches[0].Groups[1].Value }
      }
    }
    $tvId = (Get-ItemProperty 'HKLM:\\SOFTWARE\\WOW6432Node\\TeamViewer' -Name ClientID -ErrorAction SilentlyContinue).ClientID
    if (-not $tvId) { $tvId = (Get-ItemProperty 'HKLM:\\SOFTWARE\\TeamViewer' -Name ClientID -ErrorAction SilentlyContinue).ClientID }
    $uvId = (Get-ItemProperty 'HKCU:\\Software\\UltraViewer' -Name ID -ErrorAction SilentlyContinue).ID
    $ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1).IPAddress

    [PSCustomObject]@{
      hostname = [string]$env:COMPUTERNAME
      ip = if ($ip) { [string]$ip } else { 'N/A' }
      anydeskId = [string]$adId
      ultraviewerId = if ($uvId) { [string]$uvId } else { '' }
      rustdeskId = [string]$rdId
      teamviewerId = if ($tvId) { [string]$tvId } else { '' }
    } | ConvertTo-Json -Compress
  `;
  try {
    return await runPowerShellJson<RemoteClientIds>(script, 12000);
  } catch {
    return { hostname: os.hostname(), ip: 'N/A', anydeskId: '', ultraviewerId: '', rustdeskId: '', teamviewerId: '' };
  }
}

export async function sendRemoteInfoTelegram(
  botToken: string,
  chatId: string,
  messageText: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!botToken.trim() || !chatId.trim()) {
    return { ok: false, message: 'Vui lòng nhập Bot Token và Chat ID Telegram.' };
  }
  onLog('▶ Đang gửi thông tin kết nối từ xa qua Telegram Bot...', 'info');
  return new Promise((resolve) => {
    const payload = JSON.stringify({ chat_id: chatId.trim(), text: messageText });
    const req = https.request(
      {
        hostname: 'api.telegram.org',
        path: `/bot${botToken.trim()}/sendMessage`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          onLog('✓ Đã gửi thông tin ID/Password thành công qua Telegram!', 'success');
          resolve({ ok: true, message: 'Đã gửi thông tin thành công qua Telegram!' });
        } else {
          resolve({ ok: false, message: `Telegram trả về mã lỗi HTTP ${res.statusCode}.` });
        }
      }
    );
    req.on('error', (err) => resolve({ ok: false, message: `Lỗi mạng: ${err.message}` }));
    req.write(payload);
    req.end();
  });
}
