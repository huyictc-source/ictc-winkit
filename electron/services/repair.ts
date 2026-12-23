import { runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, LanHost, PrinterInfo, RepairTaskInfo } from '../shared-types';

interface RepairDefinition extends RepairTaskInfo {
  script: string;
}

export const REPAIR_TASKS: RepairDefinition[] = [
  {
    id: 'fix-lan-share-printer',
    name: 'Fix Lỗi Share LAN & Máy In (0x11b / 0x709 / 0x7c)',
    description:
      'Sửa triệt để lỗi không kết nối được máy in chia sẻ qua mạng LAN trên Windows 10/11 (RpcAuthnLevelPrivacyEnabled, NamedPipes, AllowInsecureGuestAuth) và khởi động lại Print Spooler.',
    category: 'printer',
    requiresAdmin: true,
    estimatedTime: '~10 giây',
    script: `
      Write-Output "[STEP 1/4] Nạp Registry RPC & PointAndPrint (Fix 0x0000011b, 0x00000709, 0x0000007c, 0x00000bcb)..."
      New-Item -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Print' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Print' -Name 'RpcAuthnLevelPrivacyEnabled' -Type DWord -Value 0
      New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC' -Name 'RpcUseNamedPipeProtocol' -Type DWord -Value 1
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC' -Name 'RpcProtocols' -Type DWord -Value 7
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC' -Name 'ForceKerberosForRpc' -Type DWord -Value 0
      New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\PointAndPrint' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\PointAndPrint' -Name 'RestrictDriverInstallationToAdministrators' -Type DWord -Value 0
      New-Item -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\LanmanWorkstation\\Parameters' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\LanmanWorkstation\\Parameters' -Name 'AllowInsecureGuestAuth' -Type DWord -Value 1
      Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Lsa' -Name 'forceguest' -Type DWord -Value 0 -ErrorAction SilentlyContinue

      Write-Output "[STEP 2/4] Dọn sạch hàng đợi in bị kẹt và mở Firewall File & Printer Sharing + Network Discovery..."
      Stop-Service -Name Spooler -Force -ErrorAction SilentlyContinue
      Remove-Item -Path "$env:SystemRoot\\System32\\spool\\PRINTERS\\*" -Force -ErrorAction SilentlyContinue
      netsh advfirewall firewall set rule group="File and Printer Sharing" new enable=Yes | Out-Null
      netsh advfirewall firewall set rule group="Network Discovery" new enable=Yes | Out-Null

      Write-Output "[STEP 3/4] Cấu hình Automatic cho Print Spooler & các dịch vụ mạng LAN (LanmanServer, FDResPub, SSDPSRV)..."
      $svcs = @('Spooler','LanmanWorkstation','LanmanServer','fdPHost','FDResPub','SSDPSRV','upnphost')
      foreach ($s in $svcs) {
        Set-Service -Name $s -StartupType Automatic -ErrorAction SilentlyContinue
        Start-Service -Name $s -ErrorAction SilentlyContinue
      }
      Restart-Service -Name Spooler -Force

      Write-Output "[STEP 4/4] Hoàn tất! Hệ thống đã sẵn sàng in qua mạng LAN."
    `,
  },
  {
    id: 'clear-print-queue',
    name: 'Xóa Kẹt Lệnh In & Reset Print Spooler',
    description: 'Dừng Spooler, xóa toàn bộ lệnh in bị treo trong hàng đợi và khởi động lại dịch vụ in.',
    category: 'printer',
    requiresAdmin: true,
    estimatedTime: '~5 giây',
    script: `
      Stop-Service -Name Spooler -Force
      Remove-Item -Path "$env:SystemRoot\\System32\\spool\\PRINTERS\\*" -Force -ErrorAction SilentlyContinue
      Start-Service -Name Spooler
      Write-Output "Đã xóa sạch hàng đợi in và khởi động lại Print Spooler."
    `,
  },
  {
    id: 'reset-network',
    name: 'Reset Mạng Toàn Diện (DNS / Winsock / TCP-IP)',
    description: 'Xóa cache DNS, đặt lại Winsock và ngăn xếp TCP/IP khi mất mạng, chấm than vàng hoặc không vào được web.',
    category: 'network',
    requiresAdmin: true,
    estimatedTime: '~15 giây',
    script: `
      Write-Output "Đang xóa DNS Cache..."
      ipconfig /flushdns
      Write-Output "Đang reset Winsock..."
      netsh winsock reset
      Write-Output "Đang reset TCP/IP..."
      netsh int ip reset
      Write-Output "Đang làm mới IP..."
      ipconfig /release | Out-Null
      ipconfig /renew | Out-Null
      Write-Output "Hoàn tất Reset mạng! (Khuyên khởi động lại máy nếu vẫn còn lỗi)."
    `,
  },
  {
    id: 'dism-sfc-repair',
    name: 'Sửa Lỗi Hệ Thống Windows (DISM + SFC)',
    description: 'Chạy DISM /RestoreHealth và SFC /scannow để khôi phục các file hệ thống Windows bị hỏng.',
    category: 'system',
    requiresAdmin: true,
    estimatedTime: '3 - 10 phút',
    script: `
      Write-Output "Bước 1/2: Chạy DISM RestoreHealth..."
      DISM /Online /Cleanup-Image /RestoreHealth
      Write-Output "Bước 2/2: Chạy SFC /scannow..."
      sfc /scannow
      Write-Output "Hoàn tất kiểm tra và sửa file hệ thống."
    `,
  },
  {
    id: 'reset-windows-update',
    name: 'Sửa Lỗi Windows Update Bị Kẹt',
    description: 'Dừng dịch vụ Update, xóa thư mục cache SoftwareDistribution & Catroot2 rồi khởi động lại.',
    category: 'update',
    requiresAdmin: true,
    estimatedTime: '~20 giây',
    script: `
      $svcs = @('wuauserv', 'cryptSvc', 'bits', 'msiserver')
      foreach ($s in $svcs) { Stop-Service -Name $s -Force -ErrorAction SilentlyContinue }
      Remove-Item -Path "$env:SystemRoot\\SoftwareDistribution\\Download\\*" -Recurse -Force -ErrorAction SilentlyContinue
      foreach ($s in $svcs) { Start-Service -Name $s -ErrorAction SilentlyContinue }
      Write-Output "Đã xóa cache và khởi động lại các dịch vụ Windows Update."
    `,
  },
  {
    id: 'restart-explorer',
    name: 'Khởi Động Lại Windows Explorer & Taskbar',
    description: 'Sửa nhanh lỗi đơ thanh Taskbar, Start Menu không mở được, hoặc áp dụng ngay tinh chỉnh UI.',
    category: 'system',
    requiresAdmin: false,
    estimatedTime: '~3 giây',
    script: `
      Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
      Start-Sleep -Milliseconds 600
      Start-Process explorer.exe
      Write-Output "Đã khởi động lại Windows Explorer."
    `,
  },
];

export function getPublicRepairTasks(): RepairTaskInfo[] {
  return REPAIR_TASKS.map(({ script: _s, ...rest }) => rest);
}

export async function runRepairTask(taskId: string, onLog: StreamCallback): Promise<ActionResult> {
  const task = REPAIR_TASKS.find((t) => t.id === taskId);
  if (!task) {
    return { ok: false, message: `Không tìm thấy tác vụ ${taskId}.` };
  }
  onLog(`▶ Bắt đầu: ${task.name}`, 'info');
  const { exitCode } = await runPowerShellStream(task.script, onLog);
  if (exitCode === 0) {
    onLog(`✓ Hoàn tất: ${task.name}`, 'success');
    return { ok: true, message: `Đã hoàn tất ${task.name}.` };
  }
  return {
    ok: false,
    message: `Tác vụ kết thúc với mã ${exitCode}. Kiểm tra quyền Administrator hoặc xem log.`,
  };
}

export async function listInstalledPrinters(): Promise<PrinterInfo[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $list = Get-Printer | ForEach-Object {
      [PSCustomObject]@{
        name = [string]$_.Name
        driverName = [string]$_.DriverName
        portName = [string]$_.PortName
        shared = [bool]$_.Shared
        shareName = if ($_.ShareName) { [string]$_.ShareName } else { '' }
        status = [string]$_.PrinterStatus
      }
    }
    @($list) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<PrinterInfo[] | PrinterInfo>(script, 15000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function scanLanDevices(onLog: StreamCallback): Promise<LanHost[]> {
  onLog('Đang dò tìm dải mạng LAN hiện tại và quét 254 IP (SMB 445 / Máy in 9100)...', 'info');
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $ipObj = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
    if (-not $ipObj -or -not $ipObj.IPv4Address) {
      Write-Output '[]'
      exit 0
    }
    $localIp = ($ipObj.IPv4Address | Select-Object -First 1).IPAddress
    $parts = $localIp.Split('.')
    $subnet = "$($parts[0]).$($parts[1]).$($parts[2])"

    $pool = [RunspaceFactory]::CreateRunspacePool(1, 64)
    $pool.Open()
    $jobs = @()

    $sb = {
      param($targetIp)
      $ping = New-Object System.Net.NetworkInformation.Ping
      try {
        $reply = $ping.Send($targetIp, 250)
        if ($reply.Status -eq 'Success') {
          $smb = $false
          $prt = $false
          try {
            $t1 = New-Object System.Net.Sockets.TcpClient
            $ar1 = $t1.BeginConnect($targetIp, 445, $null, $null)
            if ($ar1.AsyncWaitHandle.WaitOne(220, $false) -and $t1.Connected) { $smb = $true }
            $t1.Close()
          } catch {}
          try {
            $t2 = New-Object System.Net.Sockets.TcpClient
            $ar2 = $t2.BeginConnect($targetIp, 9100, $null, $null)
            if ($ar2.AsyncWaitHandle.WaitOne(220, $false) -and $t2.Connected) { $prt = $true }
            $t2.Close()
          } catch {}
          $hostName = ''
          try { $hostName = [System.Net.Dns]::GetHostEntry($targetIp).HostName } catch {}
          return [PSCustomObject]@{
            ip = $targetIp
            hostname = $hostName
            smbOpen = $smb
            printerPortOpen = $prt
            responseMs = [int]$reply.RoundtripTime
          }
        }
      } catch {}
      return $null
    }

    1..254 | ForEach-Object {
      $ps = [PowerShell]::Create()
      $ps.RunspacePool = $pool
      [void]$ps.AddScript($sb).AddArgument("$subnet.$_")
      $jobs += [PSCustomObject]@{ Pipe = $ps; Handle = $ps.BeginInvoke() }
    }

    $found = @()
    foreach ($j in $jobs) {
      $r = $j.Pipe.EndInvoke($j.Handle)
      if ($r) { $found += $r }
      $j.Pipe.Dispose()
    }
    $pool.Close()
    $pool.Dispose()

    $arpMap = @{}
    arp -a | ForEach-Object {
      if ($_ -match '^\\s*(\\d+\\.\\d+\\.\\d+\\.\\d+)\\s+([0-9a-fA-F-]{17})') {
        $arpMap[$Matches[1]] = $Matches[2].ToUpper().Replace('-', ':')
      }
    }
    foreach ($item in $found) {
      $mac = if ($arpMap.ContainsKey($item.ip)) { $arpMap[$item.ip] } else { '' }
      $item | Add-Member -NotePropertyName mac -NotePropertyValue $mac -Force
    }

    @($found) | ConvertTo-Json -Compress
  `;

  const OUI_MAP: Record<string, string> = {
    '00:50:56': 'VMware', '00:0C:29': 'VMware', '08:00:27': 'VirtualBox',
    'DC:A6:32': 'Raspberry Pi', 'B8:27:EB': 'Raspberry Pi',
    'AC:DE:48': 'Apple', '3C:22:FB': 'Apple', 'F0:18:98': 'Apple', 'A4:83:E7': 'Apple',
    '50:C7:BF': 'TP-Link', 'C0:25:E9': 'TP-Link', '14:CC:20': 'TP-Link', 'B0:BE:76': 'TP-Link',
    '00:1A:2B': 'Cisco', '00:1B:21': 'Intel', '3C:A9:F4': 'Intel', 'D4:3D:7E': 'Micro-Star (MSI)',
    'F8:32:E4': 'Asus', '04:D4:C4': 'Asus', '2C:FD:A1': 'Asus',
    '18:03:73': 'Dell', 'D4:BE:D9': 'Dell', 'B8:CA:3A': 'Dell',
    '3C:D9:2B': 'HP', '94:57:A5': 'HP', '00:23:24': 'G-PRO / Canon',
    '00:1E:8F': 'Canon', '00:00:85': 'Canon', '00:15:99': 'Samsung', 'CC:07:AB': 'Samsung',
    'D8:50:E6': 'Asus', '70:85:C2': 'ASRock', '00:E0:4C': 'Realtek',
  };

  try {
    const res = await runPowerShellJson<LanHost[] | LanHost>(script, 45000);
    const list = (!res ? [] : Array.isArray(res) ? res : [res]).map((h) => {
      const prefix = (h.mac || '').slice(0, 8).toUpperCase();
      return { ...h, vendor: OUI_MAP[prefix] || (h.mac ? 'LAN Device' : '') };
    });
    onLog(`✓ Quét xong LAN: phát hiện ${list.length} thiết bị đang hoạt động.`, 'success');
    return list;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    onLog(`✗ Lỗi quét LAN: ${msg}`, 'error');
    return [];
  }
}

export async function pingSingleHost(ip: string): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip.trim())) {
    return { ok: false, latencyMs: -1, message: 'IP không hợp lệ.' };
  }
  const script = `
    $p = New-Object System.Net.NetworkInformation.Ping
    try {
      $r = $p.Send('${ip.trim()}', 1000)
      [PSCustomObject]@{ ok = ($r.Status -eq 'Success'); latencyMs = [int]$r.RoundtripTime; message = [string]$r.Status } | ConvertTo-Json -Compress
    } catch {
      [PSCustomObject]@{ ok = $false; latencyMs = -1; message = 'Timeout' } | ConvertTo-Json -Compress
    }
  `;
  try {
    return await runPowerShellJson<{ ok: boolean; latencyMs: number; message: string }>(script, 5000);
  } catch {
    return { ok: false, latencyMs: -1, message: 'Lỗi Ping' };
  }
}

export async function connectLanPrinter(
  uncPath: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  const trimmed = uncPath.trim();
  if (!/^\\\\[A-Za-z0-9._-]+\\[^<>:"/|?*]+$/.test(trimmed)) {
    return {
      ok: false,
      message: 'Đường dẫn máy in không hợp lệ. Ví dụ đúng: \\\\192.168.1.10\\Canon2900',
    };
  }
  onLog(`Đang kết nối máy in mạng ${trimmed}...`, 'info');
  const { exitCode } = await runPowerShellStream(
    `Add-Printer -ConnectionName "${trimmed}"`,
    onLog
  );
  if (exitCode === 0) {
    onLog(`✓ Đã kết nối máy in ${trimmed}`, 'success');
    return { ok: true, message: `Đã kết nối thành công ${trimmed}.` };
  }
  return {
    ok: false,
    message: 'Không thể kết nối máy in. Hãy chạy "Fix Lỗi Share LAN" trước rồi thử lại.',
  };
}
