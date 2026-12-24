import { runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import {
  ActionResult,
  FirewallProfileStatus,
  NetworkAdapterInfo,
  ServerStatusInfo,
} from '../shared-types';

// ============================================================
// 1. IP MANAGER (DHCP / STATIC IP / ADAPTER LIST)
// ============================================================

export async function listNetworkAdapters(): Promise<NetworkAdapterInfo[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $adapters = Get-NetAdapter | Where-Object { $_.Status -ne 'Not Present' }
    $out = @()
    foreach ($a in $adapters) {
      $ipCfg = Get-NetIPAddress -InterfaceIndex $a.ifIndex -AddressFamily IPv4 | Select-Object -First 1
      $gw = (Get-NetRoute -InterfaceIndex $a.ifIndex -DestinationPrefix '0.0.0.0/0' | Select-Object -First 1).NextHop
      $dns = (Get-DnsClientServerAddress -InterfaceIndex $a.ifIndex -AddressFamily IPv4).ServerAddresses
      $ipIf = Get-NetIPInterface -InterfaceIndex $a.ifIndex -AddressFamily IPv4 | Select-Object -First 1

      $prefix = if ($ipCfg) { [int]$ipCfg.PrefixLength } else { 24 }
      $maskInt = if ($prefix -gt 0) { [uint32]([math]::Pow(2, 32) - [math]::Pow(2, 32 - $prefix)) } else { 0 }
      $maskBytes = [BitConverter]::GetBytes($maskInt)
      [Array]::Reverse($maskBytes)
      $maskStr = ($maskBytes | ForEach-Object { $_ }) -join '.'

      $out += [PSCustomObject]@{
        name = [string]$a.Name
        description = [string]$a.InterfaceDescription
        status = [string]$a.Status
        mac = [string]$a.MacAddress
        dhcpEnabled = ($ipIf.Dhcp -eq 'Enabled')
        ip = if ($ipCfg) { [string]$ipCfg.IPAddress } else { '' }
        prefixLength = $prefix
        subnetMask = if ($ipCfg) { $maskStr } else { '' }
        gateway = if ($gw) { [string]$gw } else { '' }
        dns = @($dns)
      }
    }
    @($out) | ConvertTo-Json -Depth 3 -Compress
  `;
  try {
    const res = await runPowerShellJson<NetworkAdapterInfo[] | NetworkAdapterInfo>(script, 20000);
    if (!res) return [];
    const arr = Array.isArray(res) ? res : [res];
    return arr.map((a) => ({ ...a, dns: Array.isArray(a.dns) ? a.dns : a.dns ? [a.dns] : [] }));
  } catch {
    return [];
  }
}

function sanitizeAdapterName(name: string): string {
  return name.replace(/["`$;|&<>\r\n]/g, '').trim();
}

export async function setAdapterDhcp(
  adapterName: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const safe = sanitizeAdapterName(adapterName);
  if (!safe) return { ok: false, message: 'Tên card mạng không hợp lệ.' };
  onLog(`▶ Chuyển card mạng "${safe}" sang IP Động (DHCP)...`, 'info');
  const script = `
    $ErrorActionPreference = 'Stop'
    netsh interface ip set address name="${safe}" source=dhcp
    netsh interface ip set dns name="${safe}" source=dhcp
    ipconfig /flushdns | Out-Null
    Write-Output "Đã đặt DHCP thành công cho ${safe}."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã chuyển "${safe}" sang DHCP.` : 'Thất bại (cần quyền Admin).',
  };
}

export async function setAdapterStaticIp(
  opts: {
    adapterName: string;
    ip: string;
    subnetMask: string;
    gateway: string;
    dns1?: string;
    dns2?: string;
  },
  onLog: StreamCallback
): Promise<ActionResult> {
  const ipv4Re = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (!ipv4Re.test(opts.ip) || !ipv4Re.test(opts.subnetMask)) {
    return { ok: false, message: 'Địa chỉ IP hoặc Subnet Mask không hợp lệ.' };
  }
  if (opts.gateway && !ipv4Re.test(opts.gateway)) {
    return { ok: false, message: 'Default Gateway không hợp lệ.' };
  }
  const safe = sanitizeAdapterName(opts.adapterName);
  if (!safe) return { ok: false, message: 'Tên card mạng không hợp lệ.' };
  onLog(`▶ Đặt IP tĩnh ${opts.ip} / ${opts.subnetMask} cho "${safe}"...`, 'info');
  const gwPart = opts.gateway ? `gateway=${opts.gateway}` : '';
  const dnsLines: string[] = [];
  if (opts.dns1 && ipv4Re.test(opts.dns1)) {
    dnsLines.push(`netsh interface ip set dns name="${safe}" static ${opts.dns1} primary`);
    if (opts.dns2 && ipv4Re.test(opts.dns2)) {
      dnsLines.push(`netsh interface ip add dns name="${safe}" ${opts.dns2} index=2`);
    }
  }
  const script = `
    $ErrorActionPreference = 'Stop'
    netsh interface ip set address name="${safe}" static ${opts.ip} ${opts.subnetMask} ${gwPart}
    ${dnsLines.join('\n')}
    ipconfig /flushdns | Out-Null
    Write-Output "Đã áp dụng IP tĩnh ${opts.ip} cho ${safe}."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã đặt IP tĩnh ${opts.ip} thành công.` : 'Thất bại (cần quyền Admin).',
  };
}

// ============================================================
// 2. FIREWALL MANAGER
// ============================================================

export async function getFirewallStatus(): Promise<FirewallProfileStatus[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $profiles = Get-NetFirewallProfile
    $out = $profiles | ForEach-Object {
      [PSCustomObject]@{
        name = [string]$_.Name
        enabled = [bool]$_.Enabled
      }
    }
    @($out) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<FirewallProfileStatus[] | FirewallProfileStatus>(script, 15000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function setFirewallProfile(
  profile: 'Domain' | 'Private' | 'Public',
  enabled: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog(`▶ ${enabled ? 'Bật' : 'Tắt'} Windows Firewall (${profile})...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `Set-NetFirewallProfile -Profile ${profile} -Enabled ${enabled ? 'True' : 'False'}; Write-Output "Đã ${enabled ? 'bật' : 'tắt'} tường lửa ${profile}."`,
    onLog
  );
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã ${enabled ? 'bật' : 'tắt'} Firewall (${profile}).` : 'Thất bại (cần quyền Admin).',
  };
}

export async function openFirewallPort(
  port: number,
  protocol: 'TCP' | 'UDP',
  ruleName: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { ok: false, message: 'Số Port không hợp lệ (1-65535).' };
  }
  const safeName = (ruleName || `WinKit Port ${port} ${protocol}`).replace(/'/g, "''");
  onLog(`▶ Mở cổng Firewall ${port}/${protocol} (${safeName})...`, 'info');
  const script = `
    New-NetFirewallRule -DisplayName '${safeName}' -Direction Inbound -Protocol ${protocol} -LocalPort ${port} -Action Allow -ErrorAction Stop | Out-Null
    Write-Output "Đã mở Port ${port}/${protocol} thành công."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã mở Port ${port}/${protocol}.` : 'Thất bại (cần quyền Admin).',
  };
}

export async function resetFirewallDefaults(onLog: StreamCallback): Promise<ActionResult> {
  onLog('▶ Khôi phục Windows Firewall về mặc định gốc của Microsoft...', 'info');
  const { exitCode } = await runPowerShellStream('netsh advfirewall reset', onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? 'Đã khôi phục tường lửa về mặc định.' : 'Thất bại (cần quyền Admin).',
  };
}

// ============================================================
// 3. SERVER TOOLS (RDP, SMB SHARES/SESSIONS, NETWORK SERVICES)
// ============================================================

export async function getServerStatus(): Promise<ServerStatusInfo> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $rdpVal = (Get-ItemProperty -Path 'HKLM:\\System\\CurrentControlSet\\Control\\Terminal Server' -Name 'fDenyTSConnections').fDenyTSConnections
    $nlaVal = (Get-ItemProperty -Path 'HKLM:\\System\\CurrentControlSet\\Control\\Terminal Server\\WinStations\\RDP-Tcp' -Name 'UserAuthentication').UserAuthentication

    $shares = Get-SmbShare | Where-Object { $_.Name -notmatch '\\$$' } | ForEach-Object {
      [PSCustomObject]@{ name = [string]$_.Name; path = [string]$_.Path; description = [string]$_.Description }
    }
    $sessions = Get-SmbSession | ForEach-Object {
      [PSCustomObject]@{ clientComputerName = [string]$_.ClientComputerName; clientUserName = [string]$_.ClientUserName; numOpens = [int]$_.NumOpens }
    }
    $svcNames = @('TermService', 'LanmanServer', 'LanmanWorkstation', 'W3SVC', 'FTPSVC', 'FDResPub', 'Spooler')
    $svcs = @()
    foreach ($sn in $svcNames) {
      $s = Get-Service -Name $sn -ErrorAction SilentlyContinue
      if ($s) {
        $svcs += [PSCustomObject]@{ name = [string]$s.Name; displayName = [string]$s.DisplayName; status = [string]$s.Status }
      }
    }
    [PSCustomObject]@{
      rdpEnabled = ($rdpVal -eq 0)
      nlaEnabled = ($nlaVal -eq 1)
      shares = @($shares)
      sessions = @($sessions)
      services = @($svcs)
    } | ConvertTo-Json -Depth 4 -Compress
  `;
  try {
    const res = await runPowerShellJson<ServerStatusInfo>(script, 20000);
    return {
      rdpEnabled: !!res.rdpEnabled,
      nlaEnabled: !!res.nlaEnabled,
      shares: Array.isArray(res.shares) ? res.shares : res.shares ? [res.shares] : [],
      sessions: Array.isArray(res.sessions) ? res.sessions : res.sessions ? [res.sessions] : [],
      services: Array.isArray(res.services) ? res.services : res.services ? [res.services] : [],
    };
  } catch {
    return { rdpEnabled: false, nlaEnabled: false, shares: [], sessions: [], services: [] };
  }
}

export async function setRdpConfig(
  enableRdp: boolean,
  enableNla: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  onLog(`▶ Cấu hình Remote Desktop: RDP=${enableRdp ? 'Bật' : 'Tắt'}, NLA=${enableNla ? 'Bật' : 'Tắt'}...`, 'info');
  const script = `
    Set-ItemProperty -Path 'HKLM:\\System\\CurrentControlSet\\Control\\Terminal Server' -Name 'fDenyTSConnections' -Value ${enableRdp ? 0 : 1}
    Set-ItemProperty -Path 'HKLM:\\System\\CurrentControlSet\\Control\\Terminal Server\\WinStations\\RDP-Tcp' -Name 'UserAuthentication' -Value ${enableNla ? 1 : 0}
    if ($${enableRdp}) {
      Enable-NetFirewallRule -DisplayGroup 'Remote Desktop' -ErrorAction SilentlyContinue
    } else {
      Disable-NetFirewallRule -DisplayGroup 'Remote Desktop' -ErrorAction SilentlyContinue
    }
    Write-Output "Đã cập nhật cấu hình Remote Desktop (RDP)."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? 'Đã cập nhật cấu hình Remote Desktop.' : 'Thất bại (cần quyền Admin).',
  };
}

// ============================================================
// 4. PRINTER EXTRAS (CANON LBP 2900/3300 & CREDENTIALS)
// ============================================================

export async function addLanCredential(
  targetHost: string,
  username: string,
  password: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const host = targetHost.trim().replace(/^\\\\/, '');
  if (!host || !username.trim()) {
    return { ok: false, message: 'Vui lòng nhập IP/Tên máy chủ và tên tài khoản.' };
  }
  onLog(`▶ Thêm Windows Credential cho máy chủ in ${host}...`, 'info');
  const safeHost = host.replace(/"/g, '');
  const safeUser = username.trim().replace(/"/g, '');
  const safePass = password.replace(/"/g, '');
  const { exitCode } = await runPowerShellStream(
    `cmdkey /add:"${safeHost}" /user:"${safeUser}" /pass:"${safePass}"`,
    onLog
  );
  return {
    ok: exitCode === 0,
    message: exitCode === 0 ? `Đã lưu thông tin đăng nhập cho ${host}.` : 'Không thể lưu Credential.',
  };
}

export async function fixCanonLbp2900(onLog: StreamCallback): Promise<ActionResult> {
  onLog('▶ Bắt đầu quy trình chuyên trị máy in Canon LBP 2900 / 3300...', 'info');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    Write-Output "1/4 Dừng dịch vụ Print Spooler & Canon CAPT..."
    Stop-Service -Name Spooler -Force
    Get-Process -Name 'CAP*','CNAB*' -ErrorAction SilentlyContinue | Stop-Process -Force

    Write-Output "2/4 Xóa toàn bộ lệnh in bị kẹt trong hàng đợi..."
    Remove-Item -Path "$env:SystemRoot\\System32\\spool\\PRINTERS\\*" -Force -ErrorAction SilentlyContinue

    Write-Output "3/4 Làm sạch cổng ảo CNBJNP / USB Monitor lỗi trong Registry..."
    Remove-Item -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Print\\Monitors\\CNBJNP' -Recurse -Force -ErrorAction SilentlyContinue

    Write-Output "4/4 Khởi động lại Print Spooler ở chế độ Automatic..."
    Set-Service -Name Spooler -StartupType Automatic
    Start-Service -Name Spooler
    Write-Output "Hoàn tất! Hãy rút cáp USB máy in Canon LBP 2900/3300 ra 10 giây rồi cắm lại để Windows nhận mới."
  `;
  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message:
      exitCode === 0
        ? 'Đã reset Canon LBP 2900/3300! Hãy rút cáp USB 10 giây rồi cắm lại.'
        : 'Có lỗi xảy ra (cần quyền Administrator).',
  };
}
