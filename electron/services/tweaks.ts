import { runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, PresetId, TweakItem } from '../shared-types';

interface TweakDefinition extends TweakItem {
  applyScript: string;
  revertScript: string;
}

export const TWEAKS_LIST: TweakDefinition[] = [
  {
    id: 'disable-telemetry',
    name: 'Tắt Telemetry & Thu thập dữ liệu Microsoft',
    description: 'Giảm tiến trình gửi dữ liệu chẩn đoán nền (DiagTrack) giúp máy nhẹ và riêng tư hơn.',
    category: 'privacy',
    presets: ['basic', 'office', 'gaming'],
    requiresAdmin: true,
    risk: 'safe',
    applyScript: `
      New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' -Name 'AllowTelemetry' -Type DWord -Value 0
      Stop-Service -Name 'DiagTrack' -Force -ErrorAction SilentlyContinue
      Set-Service -Name 'DiagTrack' -StartupType Disabled -ErrorAction SilentlyContinue
      Write-Output 'Đã tắt Telemetry và dịch vụ DiagTrack.'
    `,
    revertScript: `
      Remove-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' -Name 'AllowTelemetry' -ErrorAction SilentlyContinue
      Set-Service -Name 'DiagTrack' -StartupType Automatic -ErrorAction SilentlyContinue
      Start-Service -Name 'DiagTrack' -ErrorAction SilentlyContinue
      Write-Output 'Đã khôi phục cấu hình Telemetry mặc định.'
    `,
  },
  {
    id: 'disable-bing-search',
    name: 'Tắt tìm kiếm Bing & Quảng cáo trên Start Menu',
    description: 'Khi gõ tìm kiếm trong Start Menu chỉ tìm file/ứng dụng cục bộ, phản hồi nhanh hơn hẳn.',
    category: 'ui',
    presets: ['basic', 'office', 'gaming'],
    requiresAdmin: false,
    risk: 'safe',
    applyScript: `
      New-Item -Path 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' -Force | Out-Null
      Set-ItemProperty -Path 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' -Name 'DisableSearchBoxSuggestions' -Type DWord -Value 1
      New-Item -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' -Force | Out-Null
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' -Name 'BingSearchEnabled' -Type DWord -Value 0
      Write-Output 'Đã tắt Bing Search trong Start Menu.'
    `,
    revertScript: `
      Remove-ItemProperty -Path 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' -Name 'DisableSearchBoxSuggestions' -ErrorAction SilentlyContinue
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' -Name 'BingSearchEnabled' -Type DWord -Value 1
      Write-Output 'Đã bật lại Bing Search mặc định.'
    `,
  },
  {
    id: 'show-file-extensions',
    name: 'Hiển thị đuôi file (.exe, .docx, .pdf) trong Explorer',
    description: 'Rất cần cho kỹ thuật viên & dân văn phòng tránh nhầm file giả mạo/virus.',
    category: 'ui',
    presets: ['basic', 'office', 'gaming'],
    requiresAdmin: false,
    risk: 'safe',
    applyScript: `
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'HideFileExt' -Type DWord -Value 0
      Write-Output 'Đã bật hiển thị phần mở rộng tệp.'
    `,
    revertScript: `
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'HideFileExt' -Type DWord -Value 1
      Write-Output 'Đã ẩn phần mở rộng tệp như mặc định.'
    `,
  },
  {
    id: 'classic-context-menu',
    name: 'Khôi phục Menu chuột phải đầy đủ (Windows 11)',
    description: 'Bỏ menu rút gọn của Win 11 để hiện ngay Copy/Paste/7-Zip/Rename ở lần click đầu.',
    category: 'ui',
    presets: ['office', 'gaming'],
    requiresAdmin: false,
    risk: 'safe',
    applyScript: `
      New-Item -Path 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\\InprocServer32' -Force | Out-Null
      Set-ItemProperty -Path 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\\InprocServer32' -Name '(default)' -Value ''
      Write-Output 'Đã khôi phục Menu chuột phải cổ điển (khởi động lại Explorer để áp dụng).'
    `,
    revertScript: `
      Remove-Item -Path 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}' -Recurse -Force -ErrorAction SilentlyContinue
      Write-Output 'Đã khôi phục Menu chuột phải mặc định của Windows 11.'
    `,
  },
  {
    id: 'disable-consumer-tips',
    name: 'Tắt gợi ý cài app tự động & Mẹo quảng cáo Windows',
    description: 'Ngăn Windows tự tải Candy Crush, TikTok và tắt thông báo gợi ý trên màn hình khóa.',
    category: 'privacy',
    presets: ['basic', 'office', 'gaming'],
    requiresAdmin: false,
    risk: 'safe',
    applyScript: `
      $cdm = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager'
      Set-ItemProperty -Path $cdm -Name 'SilentInstalledAppsEnabled' -Type DWord -Value 0 -ErrorAction SilentlyContinue
      Set-ItemProperty -Path $cdm -Name 'SubscribedContent-338389Enabled' -Type DWord -Value 0 -ErrorAction SilentlyContinue
      Set-ItemProperty -Path $cdm -Name 'SubscribedContent-338393Enabled' -Type DWord -Value 0 -ErrorAction SilentlyContinue
      Set-ItemProperty -Path $cdm -Name 'SystemPaneSuggestionsEnabled' -Type DWord -Value 0 -ErrorAction SilentlyContinue
      Write-Output 'Đã tắt gợi ý ứng dụng và quảng cáo Windows.'
    `,
    revertScript: `
      $cdm = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager'
      Set-ItemProperty -Path $cdm -Name 'SilentInstalledAppsEnabled' -Type DWord -Value 1 -ErrorAction SilentlyContinue
      Set-ItemProperty -Path $cdm -Name 'SystemPaneSuggestionsEnabled' -Type DWord -Value 1 -ErrorAction SilentlyContinue
      Write-Output 'Đã khôi phục gợi ý Windows mặc định.'
    `,
  },
  {
    id: 'enable-end-task-taskbar',
    name: 'Bật nút "End Task" nhanh trên Taskbar (Win 11)',
    description: 'Cho phép chuột phải vào ứng dụng treo dưới Taskbar để tắt nóng không cần mở Task Manager.',
    category: 'ui',
    presets: ['office', 'gaming'],
    requiresAdmin: false,
    risk: 'safe',
    applyScript: `
      New-Item -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced\\TaskbarDeveloperSettings' -Force | Out-Null
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced\\TaskbarDeveloperSettings' -Name 'TaskbarEndTask' -Type DWord -Value 1
      Write-Output 'Đã bật tính năng End Task trên Taskbar.'
    `,
    revertScript: `
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced\\TaskbarDeveloperSettings' -Name 'TaskbarEndTask' -Type DWord -Value 0 -ErrorAction SilentlyContinue
      Write-Output 'Đã tắt tính năng End Task trên Taskbar.'
    `,
  },
  {
    id: 'high-performance-power',
    name: 'Bật chế độ nguồn Hiệu năng cao (High Performance)',
    description: 'Giảm hiện tượng hạ xung CPU đột ngột khi làm việc nặng hoặc chơi game.',
    category: 'performance',
    presets: ['gaming'],
    requiresAdmin: true,
    risk: 'safe',
    applyScript: `
      powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c 2>$null
      if ($LASTEXITCODE -ne 0) {
        powercfg -duplicatescheme 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c | Out-Null
        powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c
      }
      Write-Output 'Đã kích hoạt gói nguồn High Performance.'
    `,
    revertScript: `
      powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e
      Write-Output 'Đã chuyển về gói nguồn Balanced mặc định.'
    `,
  },
  {
    id: 'disable-game-dvr',
    name: 'Tắt Xbox Game DVR & Quay nền (Tăng FPS ổn định)',
    description: 'Tắt bộ ghi hình nền GameDVR gây tụt FPS và tăng độ trễ đầu vào.',
    category: 'gaming',
    presets: ['gaming'],
    requiresAdmin: false,
    risk: 'safe',
    applyScript: `
      New-Item -Path 'HKCU:\\System\\GameConfigStore' -Force | Out-Null
      Set-ItemProperty -Path 'HKCU:\\System\\GameConfigStore' -Name 'GameDVR_Enabled' -Type DWord -Value 0
      New-Item -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR' -Force | Out-Null
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR' -Name 'AppCaptureEnabled' -Type DWord -Value 0
      Write-Output 'Đã tắt Xbox Game DVR.'
    `,
    revertScript: `
      Set-ItemProperty -Path 'HKCU:\\System\\GameConfigStore' -Name 'GameDVR_Enabled' -Type DWord -Value 1 -ErrorAction SilentlyContinue
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR' -Name 'AppCaptureEnabled' -Type DWord -Value 1 -ErrorAction SilentlyContinue
      Write-Output 'Đã bật lại Xbox Game DVR.'
    `,
  },
  {
    id: 'enable-game-mode',
    name: 'Bật Windows Game Mode & Tối ưu độ trễ chuột',
    description: 'Ưu tiên tài nguyên CPU/GPU cho game và tắt gia tốc chuột (Enhance Pointer Precision).',
    category: 'gaming',
    presets: ['gaming'],
    requiresAdmin: false,
    risk: 'safe',
    applyScript: `
      New-Item -Path 'HKCU:\\Software\\Microsoft\\GameBar' -Force | Out-Null
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\GameBar' -Name 'AutoGameModeEnabled' -Type DWord -Value 1
      Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseSpeed' -Value '0'
      Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseThreshold1' -Value '0'
      Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseThreshold2' -Value '0'
      Write-Output 'Đã bật Game Mode và tắt gia tốc chuột.'
    `,
    revertScript: `
      Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseSpeed' -Value '1'
      Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseThreshold1' -Value '6'
      Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseThreshold2' -Value '10'
      Write-Output 'Đã khôi phục thiết lập chuột mặc định.'
    `,
  },
  {
    id: 'disable-fast-startup',
    name: 'Tắt Fast Startup (Tránh lỗi driver & mạng sau khi tắt máy)',
    description: 'Khắc phục tình trạng tắt máy vẫn ăn pin/lỗi kẹt driver USB & máy in trên máy văn phòng.',
    category: 'performance',
    presets: ['office'],
    requiresAdmin: true,
    risk: 'safe',
    applyScript: `
      Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power' -Name 'HiberbootEnabled' -Type DWord -Value 0
      Write-Output 'Đã tắt Fast Startup (Hiberboot).'
    `,
    revertScript: `
      Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power' -Name 'HiberbootEnabled' -Type DWord -Value 1
      Write-Output 'Đã bật lại Fast Startup.'
    `,
  },
  {
    id: 'disable-delivery-optimization-p2p',
    name: 'Tắt chia sẻ băng thông Windows Update P2P',
    description: 'Ngăn Windows dùng mạng công ty/nhà bạn để upload bản cập nhật cho máy khác.',
    category: 'services',
    presets: ['basic', 'office', 'gaming'],
    requiresAdmin: true,
    risk: 'safe',
    applyScript: `
      New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeliveryOptimization' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeliveryOptimization' -Name 'DODownloadMode' -Type DWord -Value 0
      Write-Output 'Đã tắt Delivery Optimization P2P.'
    `,
    revertScript: `
      Remove-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeliveryOptimization' -Name 'DODownloadMode' -ErrorAction SilentlyContinue
      Write-Output 'Đã khôi phục Delivery Optimization mặc định.'
    `,
  },
  {
    id: 'ultimate-performance-power',
    name: 'Kích hoạt Ultimate Performance Power Plan',
    description: 'Mở khóa gói năng lượng hiệu năng tối đa ẩn của Windows giúp CPU & phần cứng chạy 100% công suất.',
    category: 'performance',
    presets: ['gaming'],
    requiresAdmin: true,
    risk: 'safe',
    applyScript: `
      $out = powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61
      if ($out -match '([0-9a-fA-F-]{36})') {
        powercfg /setactive $Matches[1]
        Write-Output "Đã kích hoạt Ultimate Performance ($($Matches[1]))."
      } else {
        powercfg /setactive e9a42b02-d5df-448d-aa00-03f14749eb61
        Write-Output "Đã kích hoạt Ultimate Performance."
      }
    `,
    revertScript: `
      powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e
      Write-Output 'Đã chuyển về gói nguồn Balanced mặc định.'
    `,
  },
  {
    id: 'disable-hibernate',
    name: 'Tắt chế độ Ngủ đông (Hibernate) — Giải phóng ổ C',
    description: 'Xóa tệp hiberfil.sys giúp giải phóng ngay 4GB–16GB dung lượng ổ C khi không dùng Hibernate.',
    category: 'performance',
    presets: ['office', 'gaming'],
    requiresAdmin: true,
    risk: 'safe',
    applyScript: `
      powercfg -h off
      Write-Output 'Đã tắt Hibernate và xóa tệp hiberfil.sys.'
    `,
    revertScript: `
      powercfg -h on
      Write-Output 'Đã bật lại chế độ Hibernate.'
    `,
  },
  {
    id: 'low-end-visual-effects',
    name: 'Tối ưu giao diện cho máy yếu (Tắt mờ & hoạt ảnh)',
    description: 'Tắt hiệu ứng trong suốt (Transparency) và hoạt ảnh cửa sổ giúp máy cấu hình thấp phản hồi nhanh hơn.',
    category: 'ui',
    presets: ['office'],
    requiresAdmin: false,
    risk: 'safe',
    applyScript: `
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize' -Name 'EnableTransparency' -Type DWord -Value 0 -ErrorAction SilentlyContinue
      Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop\\WindowMetrics' -Name 'MinAnimate' -Value '0' -ErrorAction SilentlyContinue
      Write-Output 'Đã tắt hiệu ứng trong suốt và hoạt ảnh cửa sổ.'
    `,
    revertScript: `
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize' -Name 'EnableTransparency' -Type DWord -Value 1 -ErrorAction SilentlyContinue
      Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop\\WindowMetrics' -Name 'MinAnimate' -Value '1' -ErrorAction SilentlyContinue
      Write-Output 'Đã khôi phục hiệu ứng giao diện mặc định.'
    `,
  },
  {
    id: 'disable-windows-update',
    name: 'Tắt Windows Update Tự Động (Tránh lỗi máy in / chậm máy)',
    description: 'Vô hiệu hóa dịch vụ wuauserv và chặn Windows tự động tải bản cập nhật nền.',
    category: 'services',
    presets: [],
    requiresAdmin: true,
    risk: 'moderate',
    applyScript: `
      Stop-Service -Name wuauserv -Force -ErrorAction SilentlyContinue
      Set-Service -Name wuauserv -StartupType Disabled -ErrorAction SilentlyContinue
      New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU' -Name 'NoAutoUpdate' -Type DWord -Value 1
      Write-Output 'Đã tắt dịch vụ Windows Update tự động.'
    `,
    revertScript: `
      Remove-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU' -Name 'NoAutoUpdate' -ErrorAction SilentlyContinue
      Set-Service -Name wuauserv -StartupType Manual -ErrorAction SilentlyContinue
      Start-Service -Name wuauserv -ErrorAction SilentlyContinue
      Write-Output 'Đã bật lại Windows Update mặc định.'
    `,
  },
  {
    id: 'disable-background-uwp',
    name: 'Tắt ứng dụng Store chạy ngầm không cần thiết',
    description: 'Giảm tiêu thụ RAM và CPU nền trên các máy cấu hình trung bình/yếu.',
    category: 'performance',
    presets: ['office', 'gaming'],
    requiresAdmin: false,
    risk: 'moderate',
    applyScript: `
      New-Item -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications' -Force | Out-Null
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications' -Name 'GlobalUserDisabled' -Type DWord -Value 1
      Write-Output 'Đã tắt ứng dụng UWP chạy ngầm.'
    `,
    revertScript: `
      Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications' -Name 'GlobalUserDisabled' -Type DWord -Value 0
      Write-Output 'Đã bật lại ứng dụng UWP chạy ngầm.'
    `,
  },
];

export function getPublicTweaks(): TweakItem[] {
  return TWEAKS_LIST.map(({ applyScript: _a, revertScript: _r, ...rest }) => rest);
}

export async function createRestorePoint(onLog: StreamCallback): Promise<ActionResult> {
  onLog('Đang tạo điểm khôi phục hệ thống (System Restore Point)...', 'info');
  const script = `
    Enable-ComputerRestore -Drive "$env:SystemDrive\\" -ErrorAction SilentlyContinue
    Checkpoint-Computer -Description "WinKit KTV Backup" -RestorePointType "MODIFY_SETTINGS"
    Write-Output "Đã tạo System Restore Point thành công."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  if (exitCode === 0) {
    onLog('✓ Đã tạo điểm khôi phục hệ thống.', 'success');
    return { ok: true, message: 'Đã tạo System Restore Point thành công.' };
  }
  return {
    ok: false,
    message: 'Không thể tạo Restore Point (cần quyền Administrator và System Protection đang bật).',
  };
}

export async function applyTweaks(
  tweakIds: string[],
  mode: 'apply' | 'revert',
  onLog: StreamCallback
): Promise<ActionResult> {
  const targets = TWEAKS_LIST.filter((t) => tweakIds.includes(t.id));
  if (targets.length === 0) {
    return { ok: false, message: 'Không có tinh chỉnh nào được chọn.' };
  }

  let okCount = 0;
  let failCount = 0;
  const label = mode === 'apply' ? 'Áp dụng' : 'Hoàn tác';

  for (const tweak of targets) {
    onLog(`▶ ${label}: ${tweak.name}`, 'info');
    const script = mode === 'apply' ? tweak.applyScript : tweak.revertScript;
    const { exitCode } = await runPowerShellStream(script, onLog);
    if (exitCode === 0) {
      okCount++;
      onLog(`✓ Xong: ${tweak.name}`, 'success');
    } else {
      failCount++;
      onLog(`✗ Lỗi khi ${label.toLowerCase()} ${tweak.name} (có thể cần quyền Admin)`, 'error');
    }
  }

  return {
    ok: failCount === 0,
    message: `${label} xong ${okCount}/${targets.length} tinh chỉnh.`,
  };
}

export async function applyPreset(preset: PresetId, onLog: StreamCallback): Promise<ActionResult> {
  const ids = TWEAKS_LIST.filter((t) => t.presets.includes(preset)).map((t) => t.id);
  onLog(`Bắt đầu áp dụng Preset [${preset.toUpperCase()}] gồm ${ids.length} tinh chỉnh...`, 'info');
  return applyTweaks(ids, 'apply', onLog);
}
