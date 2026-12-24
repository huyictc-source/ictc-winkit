import fs from 'fs';
import { runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, LocalUserInfo, WindowsLangInfo } from '../shared-types';

// ============================================================
// 1. GHOST / WIM ĐA CẤU HÌNH & DI CHUYỂN HỆ ĐIỀU HÀNH (DISM + SYSPREP)
// ============================================================

export async function captureWindowsWim(
  sourceDrive: string,
  destWimPath: string,
  imageName: string,
  compress: 'max' | 'fast',
  onLog: StreamCallback
): Promise<ActionResult> {
  const drive = sourceDrive.trim().replace(/\\+$/, '');
  if (!/^[A-Za-z]:$/.test(drive)) {
    return { ok: false, message: 'Ổ nguồn không hợp lệ (vd: C:).' };
  }
  const safeName = (imageName || 'ICTC_Windows_Image').replace(/"/g, '');
  const safeDest = destWimPath.replace(/'/g, "''");
  onLog(`▶ Đang tạo ảnh Ghost/WIM từ ${drive}\\ -> ${destWimPath} (nén ${compress})...`, 'info');
  const cmd = `DISM /Capture-Image /ImageFile:"${safeDest}" /CaptureDir:${drive}\\ /Name:"${safeName}" /Compress:${compress} /CheckIntegrity /Verify`;
  const { exitCode } = await runPowerShellStream(cmd, onLog);
  return {
    ok: exitCode === 0,
    message:
      exitCode === 0
        ? `Đã tạo ảnh WIM thành công: ${destWimPath}`
        : 'Tạo ảnh thất bại (yêu cầu quyền Admin; để capture ổ C đang chạy khuyên chạy từ WinPE hoặc chọn phân vùng phụ).',
  };
}

export async function applyWindowsWim(
  wimPath: string,
  index: number,
  targetDrive: string,
  writeBoot: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!wimPath || !fs.existsSync(wimPath)) {
    return { ok: false, message: 'File ảnh .wim/.esd không tồn tại.' };
  }
  const drive = targetDrive.trim().replace(/\\+$/, '');
  if (!/^[A-Za-z]:$/.test(drive) || drive.toUpperCase() === 'C:') {
    return { ok: false, message: 'Vì an toàn, hãy chọn ổ đích khác ổ C: đang chạy (vd: D:, E: hoặc SSD mới).' };
  }
  const safeWim = wimPath.replace(/'/g, "''");
  onLog(`▶ Bung ảnh Windows (Index ${index}) sang ổ ${drive}\\...`, 'info');
  const script = `
    DISM /Apply-Image /ImageFile:"${safeWim}" /Index:${Math.max(1, index)} /ApplyDir:${drive}\\
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    ${writeBoot ? `bcdboot ${drive}\\Windows /s ${drive} /f ALL` : ''}
    Write-Output "Hoàn tất bung ảnh Windows sang ${drive}\\!"
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã bung ảnh Windows & tạo Boot sang ${drive}\\!` : 'Bung ảnh thất bại (cần quyền Admin).',
  };
}

export async function runSysprep(
  mode: 'oobe-shutdown' | 'oobe-reboot' | 'audit',
  onLog: StreamCallback
): Promise<ActionResult> {
  const args =
    mode === 'oobe-shutdown'
      ? '/generalize /oobe /shutdown'
      : mode === 'oobe-reboot'
      ? '/generalize /oobe /reboot'
      : '/audit /reboot';
  onLog(`▶ Đang chạy Sysprep đa cấu hình (${args})...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `Start-Process -FilePath "$env:SystemRoot\\System32\\Sysprep\\sysprep.exe" -ArgumentList '${args}'`,
    onLog
  );
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? 'Đã khởi chạy Sysprep đa cấu hình!' : 'Không thể chạy Sysprep (cần quyền Admin).',
  };
}

// ============================================================
// 2. CHUYỂN ĐỔI NGÔN NGỮ WINDOWS (vi-VN <-> en-US / ...)
// ============================================================

export async function getWindowsLanguageInfo(): Promise<WindowsLangInfo> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $ui = (Get-WinUILanguageOverride).Name
    if (-not $ui) { $ui = (Get-Culture).Name }
    $sys = (Get-WinSystemLocale).Name
    $list = (Get-WinUserLanguageList).LanguageTag
    [PSCustomObject]@{
      currentUiLang = [string]$ui
      systemLocale = [string]$sys
      installedLangs = @($list)
    } | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<WindowsLangInfo>(script, 15000);
    return {
      currentUiLang: res.currentUiLang || 'en-US',
      systemLocale: res.systemLocale || 'en-US',
      installedLangs: Array.isArray(res.installedLangs)
        ? res.installedLangs
        : res.installedLangs
        ? [res.installedLangs]
        : [],
    };
  } catch {
    return { currentUiLang: 'Unknown', systemLocale: 'Unknown', installedLangs: [] };
  }
}

export async function setWindowsDisplayLanguage(
  langTag: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!/^[a-z]{2}-[A-Z]{2}$/.test(langTag)) {
    return { ok: false, message: 'Mã ngôn ngữ không hợp lệ (vd: vi-VN, en-US).' };
  }
  onLog(`▶ Đang tải & đặt ngôn ngữ hiển thị Windows sang ${langTag}...`, 'info');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    if (Get-Command Install-Language -ErrorAction SilentlyContinue) {
      Write-Output "Đang cài đặt gói ngôn ngữ ${langTag} từ Microsoft..."
      Install-Language -Language '${langTag}' -CopyToSettings
    }
    Set-WinUILanguageOverride -Language '${langTag}'
    Set-SystemPreferredUILanguage -Language '${langTag}'
    Set-WinSystemLocale -SystemLocale '${langTag}'
    Write-Output "Hoàn tất chuyển ngôn ngữ sang ${langTag}! Hãy Sign Out hoặc Restart để áp dụng toàn bộ."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message:
      exitCode === 0
        ? `Đã chuyển ngôn ngữ Windows sang ${langTag} (Đăng xuất hoặc khởi động lại để áp dụng).`
        : 'Chuyển ngôn ngữ gặp cảnh báo (cần kết nối Internet & quyền Admin).',
  };
}

// ============================================================
// 3. QUẢN LÝ ĐA TÀI KHOẢN WINDOWS (LOCAL USERS & AUTO-LOGIN)
// ============================================================

export async function listLocalUsers(): Promise<LocalUserInfo[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $admins = @((Get-LocalGroupMember -Group 'Administrators' | ForEach-Object { ($_.Name -split '\\\\')[-1] }))
    $users = Get-LocalUser | ForEach-Object {
      [PSCustomObject]@{
        name = [string]$_.Name
        fullName = [string]$_.FullName
        enabled = [bool]$_.Enabled
        isAdmin = ($admins -contains $_.Name)
        lastLogon = if ($_.LastLogon) { $_.LastLogon.ToString('dd/MM/yyyy HH:mm') } else { 'Chưa đăng nhập' }
        description = [string]$_.Description
      }
    }
    @($users) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<LocalUserInfo[] | LocalUserInfo>(script, 15000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function createLocalUser(
  username: string,
  password: string,
  isAdmin: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeUser = username.trim().replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeUser) return { ok: false, message: 'Tên tài khoản không hợp lệ.' };
  const safePass = password.replace(/'/g, "''");
  onLog(`▶ Đang tạo tài khoản Windows "${safeUser}" (${isAdmin ? 'Administrator' : 'Standard'})...`, 'info');
  const script = `
    $ErrorActionPreference = 'Stop'
    if ('${safePass}' -eq '') {
      New-LocalUser -Name '${safeUser}' -NoPassword -PasswordNeverExpires | Out-Null
    } else {
      $sec = ConvertTo-SecureString '${safePass}' -AsPlainText -Force
      New-LocalUser -Name '${safeUser}' -Password $sec -PasswordNeverExpires | Out-Null
    }
    Add-LocalGroupMember -Group 'Users' -Member '${safeUser}' -ErrorAction SilentlyContinue
    ${isAdmin ? `Add-LocalGroupMember -Group 'Administrators' -Member '${safeUser}' -ErrorAction SilentlyContinue` : ''}
    Write-Output "Đã tạo tài khoản ${safeUser} thành công!"
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã tạo tài khoản "${safeUser}".` : 'Tạo tài khoản thất bại (cần quyền Admin).',
  };
}

export async function manageLocalUser(
  username: string,
  action: 'enable' | 'disable' | 'grant-admin' | 'revoke-admin' | 'delete' | 'reset-pass',
  newPassword: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeUser = username.replace(/'/g, "''");
  const safePass = (newPassword || '').replace(/'/g, "''");
  let script = '';
  if (action === 'enable') script = `Enable-LocalUser -Name '${safeUser}'`;
  else if (action === 'disable') script = `Disable-LocalUser -Name '${safeUser}'`;
  else if (action === 'grant-admin') script = `Add-LocalGroupMember -Group 'Administrators' -Member '${safeUser}'`;
  else if (action === 'revoke-admin') script = `Remove-LocalGroupMember -Group 'Administrators' -Member '${safeUser}'`;
  else if (action === 'delete') script = `Remove-LocalUser -Name '${safeUser}'`;
  else if (action === 'reset-pass') {
    script =
      safePass === ''
        ? `Set-LocalUser -Name '${safeUser}' -Password ([SecureString]::new())`
        : `$s = ConvertTo-SecureString '${safePass}' -AsPlainText -Force; Set-LocalUser -Name '${safeUser}' -Password $s`;
  }
  onLog(`▶ Tài khoản ${username}: ${action}...`, 'info');
  const { exitCode } = await runPowerShellStream(`${script}; Write-Output "Xong: ${safeUser} (${action})"`, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã thực hiện ${action} cho "${username}".` : 'Thất bại (cần quyền Admin).',
  };
}

export async function setWindowsAutoLogin(
  username: string,
  password: string,
  enable: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeUser = username.trim().replace(/'/g, "''");
  const safePass = password.replace(/'/g, "''");
  const p = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Winlogon';
  const script = enable
    ? `
      Set-ItemProperty -Path '${p}' -Name 'AutoAdminLogon' -Value '1'
      Set-ItemProperty -Path '${p}' -Name 'DefaultUserName' -Value '${safeUser}'
      Set-ItemProperty -Path '${p}' -Name 'DefaultPassword' -Value '${safePass}'
      Write-Output "Đã bật tự động đăng nhập cho ${safeUser}."
    `
    : `
      Set-ItemProperty -Path '${p}' -Name 'AutoAdminLogon' -Value '0'
      Remove-ItemProperty -Path '${p}' -Name 'DefaultPassword' -ErrorAction SilentlyContinue
      Write-Output "Đã tắt chế độ tự động đăng nhập."
    `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${enable ? 'bật' : 'tắt'} Auto-Login.` : 'Thất bại (cần quyền Admin).',
  };
}

// ============================================================
// 4. SAO LƯU & PHỤC HỒI DANH SÁCH PHẦN MỀM (WINGET EXPORT/IMPORT)
// ============================================================

export async function exportWingetAppsList(
  destFile: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const safePath = destFile.replace(/'/g, "''");
  onLog(`▶ Đang xuất danh sách phần mềm đã cài đặt ra ${destFile}...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `winget export -o '${safePath}' --accept-source-agreements`,
    onLog
  );
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã sao lưu danh sách phần mềm ra ${destFile}.` : 'Xuất danh sách thất bại (kiểm tra Winget).',
  };
}

export async function importWingetAppsList(
  jsonFile: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!jsonFile || !fs.existsSync(jsonFile)) {
    return { ok: false, message: 'File JSON không tồn tại.' };
  }
  const safePath = jsonFile.replace(/'/g, "''");
  onLog(`▶ Đang phục hồi cài đặt hàng loạt phần mềm từ ${jsonFile}...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `winget import -i '${safePath}' --accept-package-agreements --accept-source-agreements --ignore-unavailable`,
    onLog
  );
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? 'Đã hoàn tất cài đặt lại danh sách phần mềm!' : 'Hoàn tất với một số gói không khả dụng (xem Log).',
  };
}
