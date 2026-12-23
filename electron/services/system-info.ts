import { runPowerShellJson } from '../ps-runner';
import { SystemInfo } from '../shared-types';

const SYSTEM_INFO_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

$os = Get-CimInstance Win32_OperatingSystem
$cs = Get-CimInstance Win32_ComputerSystem
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$gpu = Get-CimInstance Win32_VideoController | Where-Object { $_.Name -notmatch 'Basic Display' } | Select-Object -First 1
if (-not $gpu) { $gpu = Get-CimInstance Win32_VideoController | Select-Object -First 1 }
$board = Get-CimInstance Win32_BaseBoard | Select-Object -First 1
$bios = Get-CimInstance Win32_BIOS | Select-Object -First 1

$ramTotalGB = [math]::Round($os.TotalVisibleMemorySize / 1MB, 1)
$ramFreeGB = [math]::Round($os.FreePhysicalMemory / 1MB, 1)
$ramUsedGB = [math]::Round($ramTotalGB - $ramFreeGB, 1)
$ramUsedPercent = if ($ramTotalGB -gt 0) { [math]::Round(($ramUsedGB / $ramTotalGB) * 100) } else { 0 }

$memModules = @(Get-CimInstance Win32_PhysicalMemory)
$memArray = Get-CimInstance Win32_PhysicalMemoryArray | Select-Object -First 1
$ramSpeedMHz = if ($memModules.Count -gt 0 -and $memModules[0].Speed) { [int]$memModules[0].Speed } else { 0 }
$smbiosType = if ($memModules.Count -gt 0) { [int]$memModules[0].SMBIOSMemoryType } else { 0 }
$ramType = switch ($smbiosType) {
  24 { 'DDR3' }
  26 { 'DDR4' }
  34 { 'DDR5' }
  default { if ($ramSpeedMHz -ge 4000) { 'DDR5' } elseif ($ramSpeedMHz -ge 2000) { 'DDR4' } elseif ($ramSpeedMHz -gt 0) { 'DDR3' } else { 'RAM' } }
}
$ramSlotsUsed = $memModules.Count
$ramSlotsTotal = if ($memArray -and $memArray.MemoryDevices) { [int]$memArray.MemoryDevices } else { $ramSlotsUsed }

$installDate = if ($os.InstallDate) { $os.InstallDate.ToString('dd/MM/yyyy') } else { 'N/A' }
$uptimeSpan = if ($os.LastBootUpTime) { (Get-Date) - $os.LastBootUpTime } else { [TimeSpan]::Zero }
$uptimeText = "$($uptimeSpan.Days)d $($uptimeSpan.Hours)h $($uptimeSpan.Minutes)m"
$biosDate = if ($bios -and $bios.ReleaseDate) { $bios.ReleaseDate.ToString('dd/MM/yyyy') } else { 'N/A' }
$gpuVramGB = if ($gpu -and $gpu.AdapterRAM) { [math]::Round([double]$gpu.AdapterRAM / 1GB, 1) } else { 0 }
$gpuDriverVersion = if ($gpu -and $gpu.DriverVersion) { [string]$gpu.DriverVersion } else { 'N/A' }

$bootMode = 'Unknown'
try {
  $fwType = (Get-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control' -Name PEFirmwareType -ErrorAction Stop).PEFirmwareType
  if ($fwType -eq 2) { $bootMode = 'UEFI' } elseif ($fwType -eq 1) { $bootMode = 'Legacy' }
} catch {
  if ($env:firmware_type -eq 'UEFI') { $bootMode = 'UEFI' }
  elseif (Test-Path 'C:\\Windows\\Panther\\setupact.log') {
    $bootMode = 'UEFI'
  }
}

$partStyle = 'Unknown'
try {
  $sysPart = Get-Partition -DriveLetter C -ErrorAction Stop
  $sysDisk = Get-Disk -Number $sysPart.DiskNumber -ErrorAction Stop
  $partStyle = [string]$sysDisk.PartitionStyle
} catch {}

$tpmStatus = 'Cần quyền Admin'
if ($isAdmin) {
  try {
    $tpm = Get-Tpm -ErrorAction Stop
    if ($tpm.TpmPresent -and $tpm.TpmReady) { $tpmStatus = 'TPM 2.0 (Sẵn sàng)' }
    elseif ($tpm.TpmPresent) { $tpmStatus = 'Có TPM (Chưa bật)' }
    else { $tpmStatus = 'Không có TPM' }
  } catch { $tpmStatus = 'Không xác định' }
}

$secureBoot = 'Cần quyền Admin'
if ($isAdmin) {
  try {
    $sb = Confirm-SecureBootUEFI -ErrorAction Stop
    $secureBoot = if ($sb) { 'Đang bật (Enabled)' } else { 'Đang tắt (Disabled)' }
  } catch { $secureBoot = 'Không hỗ trợ / Legacy' }
}

$netCfg = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
if (-not $netCfg) {
  $netCfg = Get-NetIPConfiguration | Where-Object { $_.IPv4Address -ne $null } | Select-Object -First 1
}
$netName = if ($netCfg) { [string]$netCfg.InterfaceDescription } else { 'Chưa kết nối' }
$ipAddr = if ($netCfg -and $netCfg.IPv4Address) { [string]($netCfg.IPv4Address | Select-Object -First 1).IPAddress } else { 'Không có IP' }
$macAddr = if ($netCfg -and $netCfg.NetAdapter) { [string]$netCfg.NetAdapter.MacAddress } else { 'N/A' }
$gateway = if ($netCfg -and $netCfg.IPv4DefaultGateway) { [string]($netCfg.IPv4DefaultGateway | Select-Object -First 1).NextHop } else { 'N/A' }
$dnsServers = if ($netCfg) { @((Get-DnsClientServerAddress -InterfaceIndex $netCfg.InterfaceIndex -AddressFamily IPv4).ServerAddresses) } else { @() }

$vols = @()
Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | ForEach-Object {
  $tot = [math]::Round($_.Size / 1GB, 1)
  $free = [math]::Round($_.FreeSpace / 1GB, 1)
  $used = [math]::Round($tot - $free, 1)
  $pct = if ($tot -gt 0) { [math]::Round(($used / $tot) * 100) } else { 0 }
  $vols += [PSCustomObject]@{
    driveLetter = [string]$_.DeviceID
    label = if ($_.VolumeName) { [string]$_.VolumeName } else { 'Local Disk' }
    fileSystem = [string]$_.FileSystem
    totalGB = $tot
    freeGB = $free
    usedGB = $used
    usedPercent = $pct
  }
}

$result = [PSCustomObject]@{
  isAdmin = [bool]$isAdmin
  computerName = [string]$env:COMPUTERNAME
  userName = [string]$env:USERNAME
  manufacturer = if ($cs) { ([string]$cs.Manufacturer).Trim() } else { 'Unknown' }
  model = if ($cs) { ([string]$cs.Model).Trim() } else { 'Unknown' }
  osName = ([string]$os.Caption).Trim()
  osVersion = [string]$os.Version
  osBuild = [string]$os.BuildNumber
  architecture = [string]$os.OSArchitecture
  installDate = $installDate
  uptimeText = $uptimeText
  cpuName = ([string]$cpu.Name).Trim()
  cpuCores = [int]$cpu.NumberOfCores
  cpuThreads = [int]$cpu.NumberOfLogicalProcessors
  cpuMaxClockMHz = if ($cpu.MaxClockSpeed) { [int]$cpu.MaxClockSpeed } else { 0 }
  cpuLoadPercent = [int]($cpu.LoadPercentage)
  ramTotalGB = $ramTotalGB
  ramUsedGB = $ramUsedGB
  ramFreeGB = $ramFreeGB
  ramUsedPercent = $ramUsedPercent
  ramSpeedMHz = $ramSpeedMHz
  ramType = $ramType
  ramSlotsUsed = $ramSlotsUsed
  ramSlotsTotal = $ramSlotsTotal
  gpuName = if ($gpu) { ([string]$gpu.Name).Trim() } else { 'Unknown GPU' }
  gpuVramGB = $gpuVramGB
  gpuDriverVersion = $gpuDriverVersion
  boardManufacturer = if ($board) { ([string]$board.Manufacturer).Trim() } else { 'Unknown' }
  boardProduct = if ($board) { ([string]$board.Product).Trim() } else { 'Unknown' }
  boardSerial = if ($bios -and $bios.SerialNumber) { ([string]$bios.SerialNumber).Trim() } else { 'N/A' }
  biosVersion = if ($bios) { ([string]$bios.SMBIOSBIOSVersion).Trim() } else { 'N/A' }
  biosDate = $biosDate
  bootMode = $bootMode
  partitionStyle = $partStyle
  tpmStatus = $tpmStatus
  secureBootStatus = $secureBoot
  networkAdapter = $netName
  ipAddress = $ipAddr
  macAddress = $macAddr
  gateway = $gateway
  dnsServers = $dnsServers
  volumes = $vols
}

$result | ConvertTo-Json -Depth 4 -Compress
`;

export async function getSystemInfo(): Promise<SystemInfo> {
  const data = await runPowerShellJson<SystemInfo>(SYSTEM_INFO_SCRIPT, 25000);
  if (!Array.isArray(data.volumes)) {
    data.volumes = data.volumes ? [data.volumes as unknown as SystemInfo['volumes'][0]] : [];
  }
  return data;
}
