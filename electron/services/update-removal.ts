import { runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, WindowsUpdateStatus } from '../shared-types';

// ============================================================
// 1. WINDOWS UPDATE MANAGER (PAUSE 2035+, ENABLE/DISABLE, KB HOTFIX)
// ============================================================

export async function getWindowsUpdateStatus(): Promise<WindowsUpdateStatus> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $svc = Get-Service -Name wuauserv
    $ux = Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\WindowsUpdate\\UX\\Settings' -ErrorAction SilentlyContinue
    $pausedUntil = if ($ux -and $ux.PauseUpdatesExpiryTime) { [string]$ux.PauseUpdatesExpiryTime } else { '' }
    $kbs = Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 35 | ForEach-Object {
      [PSCustomObject]@{
        hotFixId = [string]$_.HotFixID
        description = [string]$_.Description
        installedOn = if ($_.InstalledOn) { $_.InstalledOn.ToString('dd/MM/yyyy') } else { '' }
      }
    }
    [PSCustomObject]@{
      serviceStatus = if ($svc) { [string]$svc.Status } else { 'Unknown' }
      startType = if ($svc) { [string]$svc.StartType } else { 'Unknown' }
      pausedUntil = $pausedUntil
      hotfixes = @($kbs)
    } | ConvertTo-Json -Depth 3 -Compress
  `;
  try {
    const res = await runPowerShellJson<WindowsUpdateStatus>(script, 20000);
    return {
      serviceStatus: res.serviceStatus || 'Unknown',
      startType: res.startType || 'Unknown',
      pausedUntil: res.pausedUntil || '',
      hotfixes: Array.isArray(res.hotfixes) ? res.hotfixes : res.hotfixes ? [res.hotfixes] : [],
    };
  } catch {
    return { serviceStatus: 'Unknown', startType: 'Unknown', pausedUntil: '', hotfixes: [] };
  }
}

export async function pauseWindowsUpdate(
  days: number,
  onLog: StreamCallback
): Promise<ActionResult> {
  const uxPath = 'HKLM:\\SOFTWARE\\Microsoft\\WindowsUpdate\\UX\\Settings';
  if (days <= 0) {
    onLog('▶ Đang tiếp tục (Resume) Windows Update...', 'info');
    const script = `
      $p = '${uxPath}'
      @('PauseFeatureUpdatesStartTime','PauseFeatureUpdatesEndTime','PauseQualityUpdatesStartTime','PauseQualityUpdatesEndTime','PauseUpdatesStartTime','PauseUpdatesExpiryTime') | ForEach-Object {
        Remove-ItemProperty -Path $p -Name $_ -ErrorAction SilentlyContinue
      }
      Write-Output 'Đã bỏ tạm dừng Windows Update.'
    `;
    const { exitCode } = await runPowerShellStream(script, onLog);
    return { ok: exitCode === 0, message: exitCode === 0 ? 'Đã tiếp tục Windows Update.' : 'Thất bại (cần quyền Admin).' };
  }

  const clampedDays = Math.min(3650, Math.max(1, Math.round(days)));
  onLog(`▶ Đang tạm dừng Windows Update trong ${clampedDays} ngày (không làm hỏng Microsoft Store)...`, 'info');
  const script = `
    $p = '${uxPath}'
    New-Item -Path $p -Force | Out-Null
    $now = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
    $end = (Get-Date).AddDays(${clampedDays}).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
    Set-ItemProperty -Path $p -Name 'FlightSettingsMaxPauseDays' -Type DWord -Value ${clampedDays}
    Set-ItemProperty -Path $p -Name 'PauseFeatureUpdatesStartTime' -Type String -Value $now
    Set-ItemProperty -Path $p -Name 'PauseFeatureUpdatesEndTime' -Type String -Value $end
    Set-ItemProperty -Path $p -Name 'PauseQualityUpdatesStartTime' -Type String -Value $now
    Set-ItemProperty -Path $p -Name 'PauseQualityUpdatesEndTime' -Type String -Value $end
    Set-ItemProperty -Path $p -Name 'PauseUpdatesStartTime' -Type String -Value $now
    Set-ItemProperty -Path $p -Name 'PauseUpdatesExpiryTime' -Type String -Value $end
    Write-Output "Đã tạm dừng Windows Update đến $end."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã tạm dừng Windows Update ${clampedDays} ngày.` : 'Thất bại (cần quyền Admin).',
  };
}

export async function uninstallKbHotfix(
  kbId: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const num = kbId.trim().toUpperCase().replace(/^KB/, '');
  if (!/^\d{5,9}$/.test(num)) {
    return { ok: false, message: 'Mã bản vá KB không hợp lệ (vd: KB5005565).' };
  }
  onLog(`▶ Đang gỡ bản vá Windows Update KB${num} (chế độ im lặng)...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `Start-Process -FilePath 'wusa.exe' -ArgumentList '/uninstall /kb:${num} /quiet /norestart' -Wait; Write-Output "Đã hoàn tất lệnh gỡ KB${num}."`,
    onLog
  );
  return {
    ok: exitCode === 0,
    message:
      exitCode === 0
        ? `Đã gửi lệnh gỡ KB${num} (khởi động lại máy để hoàn tất).`
        : `Gỡ KB${num} kết thúc với mã ${exitCode} (một số bản vá bảo mật hệ thống không cho phép gỡ).`,
  };
}

// ============================================================
// 2. DEEP REMOVAL (ONEDRIVE, COPILOT / RECALL AI, EDGE BACKGROUND)
// ============================================================

export async function removeOneDriveCompletely(onLog: StreamCallback): Promise<ActionResult> {
  onLog('▶ Đang gỡ cài đặt Microsoft OneDrive và tắt tự đồng bộ...', 'info');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    Stop-Process -Name OneDrive -Force -ErrorAction SilentlyContinue
    $setup = @(
      "$env:SystemRoot\\SysWOW64\\OneDriveSetup.exe",
      "$env:SystemRoot\\System32\\OneDriveSetup.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($setup) {
      Write-Output "Đang chạy $setup /uninstall..."
      Start-Process -FilePath $setup -ArgumentList '/uninstall' -Wait
    }
    New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\OneDrive' -Force | Out-Null
    Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\OneDrive' -Name 'DisableFileSyncNGSC' -Type DWord -Value 1
    Set-ItemProperty -Path 'HKCU:\\Software\\Classes\\CLSID\\{018D5C66-4533-4307-9B53-224DE2ED1FE6}' -Name 'System.IsPinnedToNameSpaceTree' -Type DWord -Value 0 -ErrorAction SilentlyContinue
    Write-Output 'Hoàn tất gỡ OneDrive và ẩn khỏi File Explorer!'
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? 'Đã gỡ sạch Microsoft OneDrive!' : 'Hoàn tất với một số cảnh báo (xem Log).',
  };
}

export async function toggleCopilotAndRecall(
  disable: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog(`▶ ${disable ? 'Tắt & Gỡ' : 'Khôi phục'} Windows Copilot & Recall AI...`, 'info');
  const val = disable ? 1 : 0;
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    New-Item -Path 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsCopilot' -Force | Out-Null
    Set-ItemProperty -Path 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsCopilot' -Name 'TurnOffWindowsCopilot' -Type DWord -Value ${val}
    New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsCopilot' -Force | Out-Null
    Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsCopilot' -Name 'TurnOffWindowsCopilot' -Type DWord -Value ${val}
    New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsAI' -Force | Out-Null
    Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsAI' -Name 'DisableAIDataAnalysis' -Type DWord -Value ${val}
    ${disable ? "Get-AppxPackage -AllUsers '*Microsoft.Copilot*' | Remove-AppxPackage -ErrorAction SilentlyContinue" : ''}
    Write-Output "Đã ${disable ? 'tắt triệt để' : 'bật lại'} Windows Copilot & Recall AI."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${disable ? 'tắt' : 'bật lại'} Copilot & Recall AI.` : 'Thất bại (cần quyền Admin).',
  };
}

export async function debloatEdgeBackground(
  optimize: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog(`▶ ${optimize ? 'Tắt' : 'Khôi phục'} tiến trình nền, Startup Boost & Sidebar của Microsoft Edge...`, 'info');
  const script = optimize
    ? `
      $p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge'
      New-Item -Path $p -Force | Out-Null
      Set-ItemProperty -Path $p -Name 'StartupBoostEnabled' -Type DWord -Value 0
      Set-ItemProperty -Path $p -Name 'BackgroundModeEnabled' -Type DWord -Value 0
      Set-ItemProperty -Path $p -Name 'HubsSidebarEnabled' -Type DWord -Value 0
      Set-ItemProperty -Path $p -Name 'EdgeShoppingAssistantEnabled' -Type DWord -Value 0
      Write-Output 'Đã tối ưu Microsoft Edge (tắt chạy ngầm, Startup Boost, Sidebar & Shopping).'
    `
    : `
      $p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge'
      @('StartupBoostEnabled','BackgroundModeEnabled','HubsSidebarEnabled','EdgeShoppingAssistantEnabled') | ForEach-Object {
        Remove-ItemProperty -Path $p -Name $_ -ErrorAction SilentlyContinue
      }
      Write-Output 'Đã khôi phục thiết lập mặc định của Microsoft Edge.'
    `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${optimize ? 'tối ưu' : 'khôi phục'} Microsoft Edge.` : 'Thất bại (cần quyền Admin).',
  };
}
