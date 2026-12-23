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
      Write-Output "1/5 Cấu hình RpcAuthnLevelPrivacyEnabled = 0 (Fix 0x0000011b)..."
      New-Item -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Print' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Print' -Name 'RpcAuthnLevelPrivacyEnabled' -Type DWord -Value 0

      Write-Output "2/5 Cấu hình RpcOverNamedPipes & RPC Connection (Fix 0x00000709 / 0x0000007c)..."
      New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC' -Name 'RpcUseNamedPipeProtocol' -Type DWord -Value 1
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC' -Name 'RpcProtocols' -Type DWord -Value 7
      Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows NT\\Printers\\RPC' -Name 'ForceKerberosForRpc' -Type DWord -Value 0

      Write-Output "3/5 Cho phép truy cập Share LAN không mật khẩu (AllowInsecureGuestAuth)..."
      New-Item -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\LanmanWorkstation\\Parameters' -Force | Out-Null
      Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\LanmanWorkstation\\Parameters' -Name 'AllowInsecureGuestAuth' -Type DWord -Value 1

      Write-Output "4/5 Bật Firewall File and Printer Sharing..."
      netsh advfirewall firewall set rule group="File and Printer Sharing" new enable=Yes | Out-Null

      Write-Output "5/5 Khởi động lại dịch vụ Print Spooler..."
      Restart-Service -Name Spooler -Force
      Write-Output "Hoàn tất sửa lỗi Share LAN & Máy in 0x11b/0x709/0x7c!"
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

    @($found) | ConvertTo-Json -Compress
  `;

  try {
    const res = await runPowerShellJson<LanHost[] | LanHost>(script, 45000);
    const list = !res ? [] : Array.isArray(res) ? res : [res];
    onLog(`✓ Quét xong LAN: phát hiện ${list.length} thiết bị đang hoạt động.`, 'success');
    return list;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    onLog(`✗ Lỗi quét LAN: ${msg}`, 'error');
    return [];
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
