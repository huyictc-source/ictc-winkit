import fs from 'fs';
import path from 'path';
import { runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult } from '../shared-types';

export interface BitLockerVolumeInfo {
  mountPoint: string;
  volumeStatus: string;
  protectionStatus: string;
  encryptionPercentage: number;
}

export interface SmartDiskInfo {
  friendlyName: string;
  mediaType: string;
  busType: string;
  sizeGB: number;
  healthStatus: string;
  temperatureC: number | null;
  wearPercent: number | null;
  powerOnHours: number | null;
  readErrors: number | null;
  writeErrors: number | null;
}

export async function backupDrivers(
  destFolder: string,
  onLog: StreamCallback,
  essentialOnly = false
): Promise<ActionResult> {
  if (!destFolder) return { ok: false, message: 'Chưa chọn thư mục lưu Driver.' };
  fs.mkdirSync(destFolder, { recursive: true });
  const safePath = destFolder.replace(/'/g, "''");
  onLog(
    essentialOnly
      ? `Đang sao lưu Driver THIẾT YẾU (LAN/Wi-Fi/Chipset/Storage/USB — bỏ qua VGA nặng) vào: ${destFolder}...`
      : `Đang sao lưu toàn bộ Driver bên thứ 3 vào: ${destFolder}...`,
    'info'
  );
  const script = essentialOnly
    ? `
      $keepClasses = @('Net','System','HDC','SCSIAdapter','USB','HIDClass','Bluetooth','Mouse','Keyboard','MTD','DiskDrive')
      $all = Export-WindowsDriver -Online -Destination '${safePath}'
      $removed = 0
      foreach ($d in $all) {
        if ($keepClasses -notcontains $d.ClassName) {
          $folder = Split-Path $d.OriginalFileName -Parent
          $leaf = Split-Path $folder -Leaf
          $target = Join-Path '${safePath}' $leaf
          if (Test-Path $target) {
            Remove-Item -Path $target -Recurse -Force -ErrorAction SilentlyContinue
            $removed++
          }
        }
      }
      Write-Output "Hoàn tất sao lưu Driver thiết yếu (đã lọc bỏ $removed gói VGA/Audio nặng)!"
    `
    : `
      Export-WindowsDriver -Online -Destination '${safePath}' | Select-Object Driver, ProviderName, ClassName, Version | Format-Table -AutoSize
      Write-Output "Hoàn tất sao lưu Driver!"
    `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  if (exitCode === 0) {
    onLog(`✓ Đã sao lưu xong Driver vào ${destFolder}`, 'success');
    return { ok: true, message: `Đã sao lưu Driver vào ${destFolder}.` };
  }
  return {
    ok: false,
    message: 'Sao lưu Driver thất bại (yêu cầu chạy ứng dụng bằng quyền Administrator).',
  };
}

export async function getBitLockerRecoveryKey(
  mountPoint: string,
  onLog: StreamCallback
): Promise<{ ok: boolean; recoveryKey: string; message: string }> {
  const mp = mountPoint.trim();
  if (!/^[A-Za-z]:$/.test(mp)) {
    return { ok: false, recoveryKey: '', message: 'Tên ổ đĩa không hợp lệ.' };
  }
  onLog(`▶ Đang đọc BitLocker Recovery Key cho ổ ${mp}...`, 'info');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $v = Get-BitLockerVolume -MountPoint '${mp}'
    $kp = $v.KeyProtector | Where-Object { $_.KeyProtectorType -eq 'RecoveryPassword' } | Select-Object -First 1
    if ($kp -and $kp.RecoveryPassword) {
      [PSCustomObject]@{ ok = $true; key = [string]$kp.RecoveryPassword } | ConvertTo-Json -Compress
    } else {
      [PSCustomObject]@{ ok = $false; key = '' } | ConvertTo-Json -Compress
    }
  `;
  try {
    const res = await runPowerShellJson<{ ok: boolean; key: string }>(script, 15000);
    if (res.ok && res.key) {
      onLog(`✓ Đã đọc được Recovery Key ổ ${mp}.`, 'success');
      return { ok: true, recoveryKey: res.key, message: `Recovery Key ổ ${mp}: ${res.key}` };
    }
    return { ok: false, recoveryKey: '', message: `Ổ ${mp} không có Recovery Password hoặc chưa bật BitLocker.` };
  } catch {
    return { ok: false, recoveryKey: '', message: 'Không thể đọc Recovery Key (cần quyền Administrator).' };
  }
}

export async function restoreDrivers(
  sourceFolder: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!sourceFolder || !fs.existsSync(sourceFolder)) {
    return { ok: false, message: 'Thư mục nguồn chứa Driver không tồn tại.' };
  }
  const safePath = path.join(sourceFolder, '*.inf').replace(/'/g, "''");
  onLog(`Đang cài đặt lại Driver từ thư mục: ${sourceFolder}...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `pnputil /add-driver '${safePath}' /subdirs /install`,
    onLog
  );
  if (exitCode === 0) {
    onLog('✓ Hoàn tất khôi phục Driver!', 'success');
    return { ok: true, message: 'Đã khôi phục Driver thành công.' };
  }
  return {
    ok: false,
    message: `Quá trình cài Driver kết thúc với mã ${exitCode} (xem log chi tiết, cần quyền Admin).`,
  };
}

export async function listBitLockerVolumes(): Promise<BitLockerVolumeInfo[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $vols = Get-BitLockerVolume
    if (-not $vols) { Write-Output '[]'; exit 0 }
    $out = $vols | ForEach-Object {
      [PSCustomObject]@{
        mountPoint = [string]$_.MountPoint
        volumeStatus = [string]$_.VolumeStatus
        protectionStatus = [string]$_.ProtectionStatus
        encryptionPercentage = [int]$_.EncryptionPercentage
      }
    }
    @($out) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<BitLockerVolumeInfo[] | BitLockerVolumeInfo>(script, 20000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function disableBitLocker(
  mountPoint: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!/^[A-Za-z]:$/.test(mountPoint.trim())) {
    return { ok: false, message: 'Tên ổ đĩa không hợp lệ.' };
  }
  onLog(`Đang gửi lệnh tắt & giải mã BitLocker trên ổ ${mountPoint}...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `Disable-BitLocker -MountPoint '${mountPoint.trim()}' | Out-String; Write-Output "Đã gửi lệnh giải mã BitLocker cho ổ ${mountPoint}."`,
    onLog
  );
  if (exitCode === 0) {
    onLog(`✓ Đã tắt BitLocker trên ổ ${mountPoint}.`, 'success');
    return { ok: true, message: `Đã tắt/bắt đầu giải mã BitLocker trên ổ ${mountPoint}.` };
  }
  return {
    ok: false,
    message: 'Không thể tắt BitLocker (yêu cầu quyền Administrator).',
  };
}

export async function getSmartDiskHealth(): Promise<SmartDiskInfo[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $disks = Get-PhysicalDisk
    if (-not $disks) { Write-Output '[]'; exit 0 }
    $out = $disks | ForEach-Object {
      $rel = $_ | Get-StorageReliabilityCounter -ErrorAction SilentlyContinue
      [PSCustomObject]@{
        friendlyName = [string]$_.FriendlyName
        mediaType = [string]$_.MediaType
        busType = [string]$_.BusType
        sizeGB = [math]::Round($_.Size / 1GB, 1)
        healthStatus = [string]$_.HealthStatus
        temperatureC = if ($rel -and $rel.Temperature -gt 0) { [int]$rel.Temperature } else { $null }
        wearPercent = if ($rel -and $null -ne $rel.Wear) { [int]$rel.Wear } else { $null }
        powerOnHours = if ($rel -and $null -ne $rel.PowerOnHours) { [int]$rel.PowerOnHours } else { $null }
        readErrors = if ($rel -and $null -ne $rel.ReadErrorsTotal) { [int]$rel.ReadErrorsTotal } else { $null }
        writeErrors = if ($rel -and $null -ne $rel.WriteErrorsTotal) { [int]$rel.WriteErrorsTotal } else { $null }
      }
    }
    @($out) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<SmartDiskInfo[] | SmartDiskInfo>(script, 20000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function cleanShortcutVirus(
  driveLetter: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const cleanDrive = driveLetter.trim().replace(/\\+$/, '');
  if (!/^[A-Za-z]:$/.test(cleanDrive)) {
    return { ok: false, message: 'Vui lòng chọn ổ đĩa hợp lệ (ví dụ: E:).' };
  }
  if (cleanDrive.toUpperCase() === 'C:') {
    return {
      ok: false,
      message: 'Vì an toàn hệ thống, chỉ chạy công cụ diệt Shortcut Virus trên USB hoặc ổ dữ liệu (không chạy trên ổ C:).',
    };
  }

  onLog(`▶ Bắt đầu quét & diệt Virus Shortcut trên ổ ${cleanDrive}\\...`, 'info');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $root = '${cleanDrive}\\'
    Write-Output "1/3 Hiện lại toàn bộ file và thư mục bị virus ẩn..."
    attrib -h -s -r "$root*.*" /s /d

    Write-Output "2/3 Tìm và xóa autorun.inf & file kịch bản lạ ở thư mục gốc..."
    @('autorun.inf', '*.vbs', '*.vbe', '*.jse', '*.wsf') | ForEach-Object {
      Get-ChildItem -Path $root -Filter $_ -Force -ErrorAction SilentlyContinue | ForEach-Object {
        Write-Output "  Đã xóa file khả nghi: $($_.Name)"
        Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue
      }
    }

    Write-Output "3/3 Kiểm tra và xóa các file .lnk độc hại (trỏ tới cmd/powershell/wscript)..."
    $shell = New-Object -ComObject WScript.Shell
    Get-ChildItem -Path $root -Filter '*.lnk' -Force -ErrorAction SilentlyContinue | ForEach-Object {
      $sc = $shell.CreateShortcut($_.FullName)
      $target = ($sc.TargetPath + ' ' + $sc.Arguments).ToLower()
      if ($target -match 'cmd\\.exe|powershell|wscript|cscript|mshta|rundll32') {
        Write-Output "  Đã xóa shortcut virus: $($_.Name) -> $($sc.TargetPath)"
        Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue
      }
    }
    Write-Output "Hoàn tất làm sạch ổ ${cleanDrive}\\!"
  `;

  const { exitCode } = await runPowerShellStream(script, onLog);
  if (exitCode === 0) {
    onLog(`✓ Đã làm sạch ổ ${cleanDrive}\\ và khôi phục dữ liệu bị ẩn.`, 'success');
    return { ok: true, message: `Đã diệt Shortcut Virus & hiện lại dữ liệu trên ổ ${cleanDrive}\\.` };
  }
  return { ok: false, message: `Quét kết thúc với mã ${exitCode}.` };
}
