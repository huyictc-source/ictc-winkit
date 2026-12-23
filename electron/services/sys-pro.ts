import { runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import {
  ActionResult,
  AppxItem,
  DnsPresetId,
  StartupItem,
  WifiProfileInfo,
} from '../shared-types';

// ============================================================
// 1. SAO LƯU & XEM MẬT KHẨU WI-FI ĐÃ LƯU (WiFi-Passview style)
// ============================================================

export async function getSavedWifiProfiles(): Promise<WifiProfileInfo[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $raw = netsh wlan show profiles
    if (-not $raw) { Write-Output '[]'; exit 0 }
    $names = $raw | Select-String 'All User Profile\\s*:\\s*(.+)$' | ForEach-Object { $_.Matches[0].Groups[1].Value.Trim() }
    $out = @()
    foreach ($n in $names) {
      $detail = netsh wlan show profile name="$n" key=clear
      $keyMatch = $detail | Select-String 'Key Content\\s*:\\s*(.+)$'
      $authMatch = $detail | Select-String 'Authentication\\s*:\\s*(.+)$'
      $pwd = if ($keyMatch) { $keyMatch.Matches[0].Groups[1].Value.Trim() } else { '' }
      $auth = if ($authMatch) { $authMatch.Matches[0].Groups[1].Value.Trim() } else { 'Unknown' }
      $out += [PSCustomObject]@{
        ssid = $n
        password = $pwd
        authentication = $auth
      }
    }
    @($out) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<WifiProfileInfo[] | WifiProfileInfo>(script, 20000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

// ============================================================
// 2. ĐỔI DNS NHANH 1-CLICK (DnsChanger / Optimizer style)
// ============================================================

const DNS_PRESETS: Record<DnsPresetId, { label: string; servers: string[] }> = {
  dhcp: { label: 'Tự động (DHCP mặc định)', servers: [] },
  cloudflare: { label: 'Cloudflare (1.1.1.1)', servers: ['1.1.1.1', '1.0.0.1'] },
  google: { label: 'Google DNS (8.8.8.8)', servers: ['8.8.8.8', '8.8.4.4'] },
  adguard: { label: 'AdGuard Chặn Quảng Cáo (94.140.14.14)', servers: ['94.140.14.14', '94.140.15.15'] },
  quad9: { label: 'Quad9 Bảo Mật (9.9.9.9)', servers: ['9.9.9.9', '149.112.112.112'] },
  opendns: { label: 'OpenDNS (208.67.222.222)', servers: ['208.67.222.222', '208.67.220.220'] },
};

export async function getCurrentDns(): Promise<{ adapter: string; servers: string[] }> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $cfg = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
    if (-not $cfg) { Write-Output '{"adapter":"Không có","servers":[]}'; exit 0 }
    $dns = (Get-DnsClientServerAddress -InterfaceIndex $cfg.InterfaceIndex -AddressFamily IPv4).ServerAddresses
    [PSCustomObject]@{
      adapter = [string]$cfg.InterfaceAlias
      servers = @($dns)
    } | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<{ adapter: string; servers: string[] | string }>(script, 10000);
    return {
      adapter: res.adapter || 'Không rõ',
      servers: Array.isArray(res.servers) ? res.servers : res.servers ? [res.servers] : [],
    };
  } catch {
    return { adapter: 'Không rõ', servers: [] };
  }
}

export async function applyDnsPreset(
  preset: DnsPresetId,
  onLog: StreamCallback
): Promise<ActionResult> {
  const info = DNS_PRESETS[preset];
  if (!info) return { ok: false, message: 'Gói DNS không hợp lệ.' };

  onLog(`▶ Đang áp dụng DNS: ${info.label}...`, 'info');
  const script =
    preset === 'dhcp'
      ? `
      $cfg = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
      if (-not $cfg) { throw 'Không tìm thấy card mạng đang kết nối.' }
      Set-DnsClientServerAddress -InterfaceIndex $cfg.InterfaceIndex -ResetServerAddresses
      ipconfig /flushdns | Out-Null
      Write-Output "Đã đặt lại DNS tự động (DHCP) cho $($cfg.InterfaceAlias)."
    `
      : `
      $cfg = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
      if (-not $cfg) { throw 'Không tìm thấy card mạng đang kết nối.' }
      Set-DnsClientServerAddress -InterfaceIndex $cfg.InterfaceIndex -ServerAddresses @('${info.servers[0]}','${info.servers[1]}')
      ipconfig /flushdns | Out-Null
      Write-Output "Đã đổi DNS thành ${info.servers.join(', ')} cho $($cfg.InterfaceAlias)."
    `;

  const { exitCode } = await runPowerShellStream(script, onLog);
  if (exitCode === 0) {
    onLog(`✓ Đã chuyển sang ${info.label}`, 'success');
    return { ok: true, message: `Đã áp dụng ${info.label}.` };
  }
  return {
    ok: false,
    message: 'Đổi DNS thất bại (yêu cầu chạy ứng dụng bằng quyền Administrator).',
  };
}

// ============================================================
// 3. GỠ BLOATWARE WINDOWS (AppX Debloater — Win11Debloat style)
// ============================================================

const BLOATWARE_PATTERNS = [
  'Clipchamp.Clipchamp',
  'Microsoft.BingNews',
  'Microsoft.BingWeather',
  'Microsoft.GamingApp',
  'Microsoft.GetHelp',
  'Microsoft.Getstarted',
  'Microsoft.MicrosoftOfficeHub',
  'Microsoft.MicrosoftSolitaireCollection',
  'Microsoft.People',
  'Microsoft.PowerAutomateDesktop',
  'Microsoft.Todos',
  'Microsoft.WindowsFeedbackHub',
  'Microsoft.XboxApp',
  'Microsoft.XboxGameOverlay',
  'Microsoft.XboxGamingOverlay',
  'Microsoft.YourPhone',
  'Microsoft.ZuneMusic',
  'Microsoft.ZuneVideo',
  'MicrosoftCorporationII.QuickAssist',
  'MSTeams',
];

export async function listBloatwareAppx(): Promise<AppxItem[]> {
  const patternList = BLOATWARE_PATTERNS.map((p) => `'${p}'`).join(',');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $targets = @(${patternList})
    $installed = Get-AppxPackage | Where-Object { $targets -contains $_.Name } | Sort-Object Name -Unique
    $out = $installed | ForEach-Object {
      [PSCustomObject]@{
        name = [string]$_.Name
        packageFullName = [string]$_.PackageFullName
        version = [string]$_.Version
      }
    }
    @($out) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<AppxItem[] | AppxItem>(script, 20000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function removeAppxPackages(
  names: string[],
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeNames = names.filter((n) => BLOATWARE_PATTERNS.includes(n));
  if (safeNames.length === 0) {
    return { ok: false, message: 'Chưa chọn ứng dụng Bloatware nào.' };
  }

  let removed = 0;
  for (const name of safeNames) {
    onLog(`Đang gỡ Bloatware: ${name}...`, 'info');
    const { exitCode } = await runPowerShellStream(
      `Get-AppxPackage -Name '${name}' | Remove-AppxPackage -ErrorAction SilentlyContinue; Write-Output "Đã xử lý ${name}"`,
      onLog
    );
    if (exitCode === 0) removed++;
  }
  onLog(`✓ Hoàn tất gỡ ${removed}/${safeNames.length} ứng dụng Bloatware.`, 'success');
  return { ok: true, message: `Đã gỡ ${removed}/${safeNames.length} ứng dụng Bloatware.` };
}

// ============================================================
// 4. QUẢN LÝ KHỞI ĐỘNG CÙNG WINDOWS (Startup Manager)
// ============================================================

export async function listStartupItems(): Promise<StartupItem[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $items = @()
    $paths = @(
      @{ scope = 'User'; path = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' },
      @{ scope = 'Machine'; path = 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' }
    )
    foreach ($p in $paths) {
      if (Test-Path $p.path) {
        $props = Get-ItemProperty -Path $p.path
        $props.PSObject.Properties | Where-Object { $_.Name -notmatch '^PS(Path|ParentPath|ChildName|Drive|Provider)$' } | ForEach-Object {
          $items += [PSCustomObject]@{
            name = [string]$_.Name
            command = [string]$_.Value
            scope = $p.scope
          }
        }
      }
    }
    @($items) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<StartupItem[] | StartupItem>(script, 15000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function removeStartupItem(
  name: string,
  scope: 'User' | 'Machine',
  onLog: StreamCallback
): Promise<ActionResult> {
  const safeName = name.replace(/'/g, "''");
  const regPath =
    scope === 'Machine'
      ? 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'
      : 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';

  onLog(`Đang tắt mục khởi động "${name}" (${scope})...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `Remove-ItemProperty -Path '${regPath}' -Name '${safeName}' -ErrorAction Stop; Write-Output "Đã tắt khởi động cùng Windows: ${safeName}"`,
    onLog
  );
  if (exitCode === 0) {
    onLog(`✓ Đã gỡ "${name}" khỏi danh sách khởi động.`, 'success');
    return { ok: true, message: `Đã tắt khởi động "${name}".` };
  }
  return {
    ok: false,
    message: 'Không thể tắt mục khởi động này (mục Machine cần quyền Administrator).',
  };
}
