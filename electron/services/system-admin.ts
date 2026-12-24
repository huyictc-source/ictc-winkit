import fs from 'fs';
import { spawn } from 'child_process';
import { runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import {
  ActionResult,
  BatteryHealthInfo,
  InstalledProgram,
  StartupItem,
} from '../shared-types';

// ============================================================
// 1. STARTUP MANAGER (5 VỊ TRÍ KHỞI ĐỘNG)
// ============================================================

export async function listAllStartupItems(): Promise<StartupItem[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $items = @()
    $regPaths = @(
      @{ scope = 'User'; label = 'HKCU Run'; path = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' },
      @{ scope = 'Machine'; label = 'HKLM Run'; path = 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' },
      @{ scope = 'RunOnceUser'; label = 'HKCU RunOnce'; path = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce' },
      @{ scope = 'RunOnceMachine'; label = 'HKLM RunOnce'; path = 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce' }
    )
    foreach ($p in $regPaths) {
      if (Test-Path $p.path) {
        $props = Get-ItemProperty -Path $p.path
        $props.PSObject.Properties | Where-Object { $_.Name -notmatch '^PS(Path|ParentPath|ChildName|Drive|Provider)$' } | ForEach-Object {
          $items += [PSCustomObject]@{
            name = [string]$_.Name
            command = [string]$_.Value
            scope = $p.scope
            locationLabel = $p.label
          }
        }
      }
    }

    $folders = @(
      @{ scope = 'FolderUser'; label = 'Startup Folder (User)'; path = [Environment]::GetFolderPath('Startup') },
      @{ scope = 'FolderMachine'; label = 'Startup Folder (All Users)'; path = [Environment]::GetFolderPath('CommonStartup') }
    )
    foreach ($f in $folders) {
      if ($f.path -and (Test-Path $f.path)) {
        Get-ChildItem -Path $f.path -File | Where-Object { $_.Name -ne 'desktop.ini' } | ForEach-Object {
          $items += [PSCustomObject]@{
            name = [string]$_.Name
            command = [string]$_.FullName
            scope = $f.scope
            locationLabel = $f.label
          }
        }
      }
    }

    @($items) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<StartupItem[] | StartupItem>(script, 20000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function addStartupItem(
  name: string,
  command: string,
  scope: 'User' | 'Machine',
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeName = name.trim().replace(/'/g, "''");
  const safeCmd = command.trim().replace(/'/g, "''");
  if (!safeName || !safeCmd) {
    return { ok: false, message: 'Vui lòng nhập đầy đủ tên và đường dẫn thực thi.' };
  }
  const regPath =
    scope === 'Machine'
      ? 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'
      : 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
  onLog(`Đang thêm mục khởi động "${name}" (${scope})...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `New-Item -Path '${regPath}' -Force | Out-Null; Set-ItemProperty -Path '${regPath}' -Name '${safeName}' -Value '${safeCmd}'; Write-Output "Đã thêm ${safeName}"`,
    onLog
  );
  if (exitCode === 0) {
    onLog(`✓ Đã thêm mục khởi động "${name}".`, 'success');
    return { ok: true, message: `Đã thêm "${name}" vào danh sách khởi động.` };
  }
  return { ok: false, message: 'Không thể thêm mục khởi động (cần quyền Admin nếu chọn Machine).' };
}

export async function removeStartupItemAny(
  name: string,
  scope: StartupItem['scope'],
  command: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeName = name.replace(/'/g, "''");
  onLog(`Đang xóa mục khởi động "${name}" (${scope})...`, 'info');

  if (scope === 'FolderUser' || scope === 'FolderMachine') {
    if (command && fs.existsSync(command)) {
      try {
        fs.unlinkSync(command);
        onLog(`✓ Đã xóa tệp khởi động: ${command}`, 'success');
        return { ok: true, message: `Đã xóa "${name}".` };
      } catch (err: unknown) {
        return { ok: false, message: `Không thể xóa tệp: ${(err as Error).message}` };
      }
    }
    return { ok: false, message: 'Không tìm thấy tệp trong thư mục Startup.' };
  }

  const regMap: Record<string, string> = {
    User: 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run',
    Machine: 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run',
    RunOnceUser: 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce',
    RunOnceMachine: 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce',
  };
  const regPath = regMap[scope] || regMap.User;
  const { exitCode } = await runPowerShellStream(
    `Remove-ItemProperty -Path '${regPath}' -Name '${safeName}' -ErrorAction Stop; Write-Output "Đã xóa ${safeName}"`,
    onLog
  );
  if (exitCode === 0) {
    onLog(`✓ Đã xóa "${name}" khỏi ${scope}.`, 'success');
    return { ok: true, message: `Đã xóa "${name}".` };
  }
  return { ok: false, message: 'Không thể xóa mục này (có thể cần quyền Administrator).' };
}

export async function runStartupCommandNow(
  command: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const trimmed = command.trim();
  if (!trimmed) return { ok: false, message: 'Lệnh khởi chạy trống.' };
  onLog(`▶ Chạy thử lệnh: ${trimmed}`, 'info');
  return new Promise((resolve) => {
    const child = spawn(trimmed, { shell: true, detached: true, stdio: 'ignore', windowsHide: false });
    child.on('error', (err) => {
      onLog(`✗ Không thể khởi chạy: ${err.message}`, 'error');
      resolve({ ok: false, message: `Lỗi khởi chạy: ${err.message}` });
    });
    child.unref();
    resolve({ ok: true, message: 'Đã khởi chạy lệnh.' });
  });
}

// ============================================================
// 2. UNINSTALL MANAGER (32-BIT / 64-BIT & SILENT UNINSTALL)
// ============================================================

export async function listInstalledPrograms(): Promise<InstalledProgram[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $paths = @(
      @{ arch = '64-bit'; path = 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' },
      @{ arch = '32-bit'; path = 'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' },
      @{ arch = 'User'; path = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' }
    )
    $list = @()
    foreach ($p in $paths) {
      Get-ItemProperty -Path $p.path -ErrorAction SilentlyContinue | Where-Object {
        $_.DisplayName -and ($_.UninstallString -or $_.QuietUninstallString) -and $_.SystemComponent -ne 1
      } | ForEach-Object {
        $sizeMB = if ($_.EstimatedSize) { [math]::Round([double]$_.EstimatedSize / 1024, 1) } else { 0 }
        $list += [PSCustomObject]@{
          id = [string]$_.PSChildName + '_' + $p.arch
          name = [string]$_.DisplayName
          version = if ($_.DisplayVersion) { [string]$_.DisplayVersion } else { '' }
          publisher = if ($_.Publisher) { [string]$_.Publisher } else { '' }
          installDate = if ($_.InstallDate) { [string]$_.InstallDate } else { '' }
          sizeMB = $sizeMB
          uninstallString = if ($_.UninstallString) { [string]$_.UninstallString } else { '' }
          quietUninstallString = if ($_.QuietUninstallString) { [string]$_.QuietUninstallString } else { '' }
          arch = $p.arch
        }
      }
    }
    @($list | Sort-Object name) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<InstalledProgram[] | InstalledProgram>(script, 25000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function uninstallProgram(
  program: InstalledProgram,
  silent: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  let cmd = silent && program.quietUninstallString ? program.quietUninstallString : program.uninstallString;
  if (!cmd) return { ok: false, message: 'Ứng dụng không có chuỗi lệnh gỡ cài đặt.' };

  if (silent && !program.quietUninstallString) {
    if (/msiexec/i.test(cmd)) {
      cmd = cmd.replace(/\/I/i, '/X');
      if (!/\/qn|\/quiet/i.test(cmd)) cmd += ' /qn /norestart';
    } else if (!/\/S|\/silent|\/verysilent|\/quiet/i.test(cmd)) {
      cmd += ' /S';
    }
  }

  onLog(`▶ Gỡ cài đặt (${silent ? 'Silent' : 'Standard'}): ${program.name}`, 'info');
  onLog(`  Lệnh: ${cmd}`, 'info');
  const exitCode = await new Promise<number>((resolve) => {
    const child = spawn(cmd, { shell: true, windowsHide: silent });
    child.on('error', (err) => {
      onLog(`✗ Lỗi chạy trình gỡ: ${err.message}`, 'error');
      resolve(1);
    });
    child.on('close', (code) => resolve(code ?? 0));
  });
  if (exitCode === 0) {
    onLog(`✓ Đã hoàn tất gỡ: ${program.name}`, 'success');
    return { ok: true, message: `Đã gỡ cài đặt ${program.name}.` };
  }
  return { ok: false, message: `Trình gỡ kết thúc với mã ${exitCode}.` };
}

// ============================================================
// 3. BATTERY HEALTH DIAGNOSTICS
// ============================================================

export async function getBatteryHealth(): Promise<BatteryHealthInfo> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $bat = Get-CimInstance -ClassName Win32_Battery | Select-Object -First 1
    if (-not $bat) {
      [PSCustomObject]@{
        present = $false; status = 'Không có Pin (Desktop PC)'; acOnline = $true;
        chargePercent = 100; designCapacityMWh = $null; fullChargeCapacityMWh = $null;
        wearPercent = $null; voltageMv = $null; cycleCount = $null
      } | ConvertTo-Json -Compress
      exit 0
    }
    $static = Get-CimInstance -Namespace root\\wmi -ClassName BatteryStaticData | Select-Object -First 1
    $full = Get-CimInstance -Namespace root\\wmi -ClassName BatteryFullChargedCapacity | Select-Object -First 1
    $cycle = Get-CimInstance -Namespace root\\wmi -ClassName BatteryCycleCount | Select-Object -First 1
    $statusWmi = Get-CimInstance -Namespace root\\wmi -ClassName BatteryStatus | Select-Object -First 1

    $design = if ($static -and $static.DesignedCapacity -gt 0) { [int]$static.DesignedCapacity } else { $null }
    $fullCap = if ($full -and $full.FullChargedCapacity -gt 0) { [int]$full.FullChargedCapacity } else { $null }
    $wear = if ($design -and $fullCap) { [math]::Max(0, [math]::Min(100, [math]::Round((1 - ($fullCap / $design)) * 100, 1))) } else { $null }
    $acOnline = if ($statusWmi) { [bool]$statusWmi.PowerOnline } else { ($bat.BatteryStatus -eq 2) }
    $voltage = if ($statusWmi -and $statusWmi.Voltage -gt 0) { [int]$statusWmi.Voltage } elseif ($bat.DesignVoltage) { [int]$bat.DesignVoltage } else { $null }
    $cycles = if ($cycle -and $null -ne $cycle.CycleCount) { [int]$cycle.CycleCount } else { $null }

    [PSCustomObject]@{
      present = $true
      status = [string]$bat.Status
      acOnline = $acOnline
      chargePercent = [int]$bat.EstimatedChargeRemaining
      designCapacityMWh = $design
      fullChargeCapacityMWh = $fullCap
      wearPercent = $wear
      voltageMv = $voltage
      cycleCount = $cycles
    } | ConvertTo-Json -Compress
  `;
  try {
    return await runPowerShellJson<BatteryHealthInfo>(script, 15000);
  } catch {
    return {
      present: false,
      status: 'Không đọc được thông tin Pin',
      acOnline: true,
      chargePercent: 0,
      designCapacityMWh: null,
      fullChargeCapacityMWh: null,
      wearPercent: null,
      voltageMv: null,
      cycleCount: null,
    };
  }
}

// ============================================================
// 4. EFS DECRYPT (GIẢI MÃ TỆP / THƯ MỤC EFS)
// ============================================================

export async function decryptEfsFolder(
  targetPath: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!targetPath || !fs.existsSync(targetPath)) {
    return { ok: false, message: 'Đường dẫn thư mục không tồn tại.' };
  }
  const safePath = targetPath.replace(/'/g, "''");
  onLog(`▶ Đang giải mã EFS cho thư mục: ${targetPath}...`, 'info');
  const { exitCode } = await runPowerShellStream(`cipher /d /s:"${safePath}"`, onLog);
  if (exitCode === 0) {
    onLog(`✓ Hoàn tất giải mã EFS cho ${targetPath}.`, 'success');
    return { ok: true, message: `Đã giải mã EFS thành công cho ${targetPath}.` };
  }
  return { ok: false, message: `Lệnh cipher kết thúc với mã ${exitCode}.` };
}
