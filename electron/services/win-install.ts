import fs from 'fs';
import path from 'path';
import { shell } from 'electron';
import { runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, UnattendOptions, UsbDriveInfo, WimEditionInfo } from '../shared-types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateAutounattendXml(opts: UnattendOptions): string {
  const user = escapeXml(opts.username.trim() || 'Admin');
  const pass = escapeXml(opts.password);
  const compName = escapeXml(opts.computerName.trim() || 'PC-KTV');
  const timeZone = escapeXml(opts.timeZone || 'SE Asia Standard Time');
  const locale = opts.vietnameseLocale ? 'vi-VN' : 'en-US';

  const bypassCommands = opts.bypassWin11Checks
    ? `
        <RunSynchronousCommand wcm:action="add">
          <Order>1</Order>
          <Path>reg add HKLM\\SYSTEM\\Setup\\LabConfig /v BypassTPMCheck /t REG_DWORD /d 1 /f</Path>
        </RunSynchronousCommand>
        <RunSynchronousCommand wcm:action="add">
          <Order>2</Order>
          <Path>reg add HKLM\\SYSTEM\\Setup\\LabConfig /v BypassSecureBootCheck /t REG_DWORD /d 1 /f</Path>
        </RunSynchronousCommand>
        <RunSynchronousCommand wcm:action="add">
          <Order>3</Order>
          <Path>reg add HKLM\\SYSTEM\\Setup\\LabConfig /v BypassRAMCheck /t REG_DWORD /d 1 /f</Path>
        </RunSynchronousCommand>
        <RunSynchronousCommand wcm:action="add">
          <Order>4</Order>
          <Path>reg add HKLM\\SYSTEM\\Setup\\LabConfig /v BypassCPUCheck /t REG_DWORD /d 1 /f</Path>
        </RunSynchronousCommand>`
    : '';

  const specializeCommands: string[] = [];
  if (opts.bypassNro) {
    specializeCommands.push(
      `reg add HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\OOBE /v BypassNRO /t REG_DWORD /d 1 /f`
    );
  }
  if (opts.disableBitLockerAuto) {
    specializeCommands.push(
      `reg add HKLM\\SYSTEM\\CurrentControlSet\\Control\\BitLocker /v PreventDeviceEncryption /t REG_DWORD /d 1 /f`
    );
  }

  const specializeBlock = specializeCommands
    .map(
      (cmd, idx) => `
        <RunSynchronousCommand wcm:action="add">
          <Order>${idx + 1}</Order>
          <Path>${cmd}</Path>
        </RunSynchronousCommand>`
    )
    .join('');

  return `<?xml version="1.0" encoding="utf-8"?>
<unattend xmlns="urn:schemas-microsoft-com:unattend" xmlns:wcm="http://schemas.microsoft.com/WMIConfig/2002/State">
  <settings pass="windowsPE">
    <component name="Microsoft-Windows-Setup" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS">
      <UserData>
        <AcceptEula>true</AcceptEula>
      </UserData>
      ${bypassCommands ? `<RunSynchronous>${bypassCommands}\n      </RunSynchronous>` : ''}
    </component>
  </settings>

  <settings pass="specialize">
    <component name="Microsoft-Windows-Shell-Setup" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS">
      <ComputerName>${compName}</ComputerName>
      <TimeZone>${timeZone}</TimeZone>
    </component>
    <component name="Microsoft-Windows-Deployment" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS">
      ${specializeBlock ? `<RunSynchronous>${specializeBlock}\n      </RunSynchronous>` : ''}
    </component>
  </settings>

  <settings pass="oobeSystem">
    <component name="Microsoft-Windows-International-Core" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS">
      <InputLocale>0409:00000409</InputLocale>
      <SystemLocale>${locale}</SystemLocale>
      <UILanguage>en-US</UILanguage>
      <UserLocale>${locale}</UserLocale>
    </component>
    <component name="Microsoft-Windows-Shell-Setup" processorArchitecture="amd64" publicKeyToken="31bf3856ad364e35" language="neutral" versionScope="nonSxS">
      <OOBE>
        <HideEULAPage>true</HideEULAPage>
        <HideLocalAccountScreen>true</HideLocalAccountScreen>
        <HideOEMRegistrationScreen>true</HideOEMRegistrationScreen>
        <HideOnlineAccountScreens>true</HideOnlineAccountScreens>
        <HideWirelessSetupInOOBE>true</HideWirelessSetupInOOBE>
        <ProtectYourPC>3</ProtectYourPC>
      </OOBE>
      <UserAccounts>
        <LocalAccounts>
          <LocalAccount wcm:action="add">
            <Name>${user}</Name>
            <DisplayName>${user}</DisplayName>
            <Group>Administrators</Group>
            <Password>
              <Value>${pass}</Value>
              <PlainText>true</PlainText>
            </Password>
          </LocalAccount>
        </LocalAccounts>
      </UserAccounts>
      <AutoLogon>
        <Enabled>true</Enabled>
        <Username>${user}</Username>
        <Password>
          <Value>${pass}</Value>
          <PlainText>true</PlainText>
        </Password>
        <LogonCount>1</LogonCount>
      </AutoLogon>
    </component>
  </settings>
</unattend>
`;
}

export async function saveAutounattendXml(
  targetFolder: string,
  opts: UnattendOptions,
  onLog: StreamCallback
): Promise<ActionResult & { filePath?: string }> {
  if (!targetFolder) return { ok: false, message: 'Chưa chọn thư mục lưu.' };
  const filePath = path.join(targetFolder, 'autounattend.xml');
  const xml = generateAutounattendXml(opts);
  fs.writeFileSync(filePath, xml, 'utf8');
  onLog(`✓ Đã tạo file tự động cài Win: ${filePath}`, 'success');
  return {
    ok: true,
    message: `Đã lưu autounattend.xml vào ${targetFolder}. Chép vào thư mục gốc USB cài Win để dùng!`,
    filePath,
  };
}

export async function listUsbDrives(): Promise<UsbDriveInfo[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    $disks = Get-Disk | Where-Object { $_.BusType -eq 'USB' }
    if (-not $disks) { Write-Output '[]'; exit 0 }
    $out = $disks | ForEach-Object {
      $letters = (Get-Partition -DiskNumber $_.Number -ErrorAction SilentlyContinue | Where-Object { $_.DriveLetter } | ForEach-Object { "$($_.DriveLetter):" }) -join ', '
      [PSCustomObject]@{
        diskNumber = [int]$_.Number
        friendlyName = [string]$_.FriendlyName
        sizeGB = [math]::Round($_.Size / 1GB, 1)
        partitionStyle = [string]$_.PartitionStyle
        driveLetters = $letters
      }
    }
    @($out) | ConvertTo-Json -Compress
  `;
  try {
    const res = await runPowerShellJson<UsbDriveInfo[] | UsbDriveInfo>(script, 15000);
    if (!res) return [];
    return Array.isArray(res) ? res : [res];
  } catch {
    return [];
  }
}

export async function inspectWindowsIso(
  isoPath: string,
  onLog: StreamCallback
): Promise<{ ok: boolean; driveLetter?: string; editions: WimEditionInfo[]; message: string }> {
  if (!isoPath || !fs.existsSync(isoPath)) {
    return { ok: false, editions: [], message: 'File ISO không tồn tại.' };
  }
  const safeIso = isoPath.replace(/'/g, "''");
  onLog(`Đang Mount file ISO: ${path.basename(isoPath)}...`, 'info');

  const script = `
    $ErrorActionPreference = 'Stop'
    $img = Mount-DiskImage -ImagePath '${safeIso}' -PassThru
    Start-Sleep -Milliseconds 700
    $vol = $img | Get-Volume | Select-Object -First 1
    $drv = "$($vol.DriveLetter):"
    $wim = Join-Path $drv 'sources\\install.wim'
    if (-not (Test-Path $wim)) { $wim = Join-Path $drv 'sources\\install.esd' }
    $editions = @()
    if (Test-Path $wim) {
      $imgs = Get-WindowsImage -ImagePath $wim -ErrorAction SilentlyContinue
      foreach ($i in $imgs) {
        $editions += [PSCustomObject]@{
          index = [int]$i.ImageIndex
          name = [string]$i.ImageName
          sizeGB = [math]::Round($i.ImageSize / 1GB, 2)
        }
      }
    }
    [PSCustomObject]@{
      driveLetter = $drv
      hasSetup = (Test-Path (Join-Path $drv 'setup.exe'))
      editions = $editions
    } | ConvertTo-Json -Depth 4 -Compress
  `;

  try {
    const data = await runPowerShellJson<{
      driveLetter: string;
      hasSetup: boolean;
      editions: WimEditionInfo[] | WimEditionInfo;
    }>(script, 30000);
    const editions = !data.editions
      ? []
      : Array.isArray(data.editions)
      ? data.editions
      : [data.editions];
    onLog(
      `✓ Đã Mount ISO vào ổ ${data.driveLetter} — tìm thấy ${editions.length} phiên bản Windows.`,
      'success'
    );
    return {
      ok: true,
      driveLetter: data.driveLetter,
      editions,
      message: `Đã Mount ISO tại ổ ${data.driveLetter} (${editions.length} phiên bản).`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    onLog(`✗ Không thể đọc ISO: ${msg}`, 'error');
    return { ok: false, editions: [], message: `Lỗi đọc ISO: ${msg}` };
  }
}

export async function launchIsoSetup(
  driveLetter: string,
  bypassTpm: boolean,
  onLog: StreamCallback
): Promise<ActionResult> {
  const clean = driveLetter.trim().replace(/\\+$/, '');
  if (!/^[A-Za-z]:$/.test(clean)) {
    return { ok: false, message: 'Ký tự ổ đĩa ISO không hợp lệ.' };
  }
  const setupPath = `${clean}\\setup.exe`;
  if (!fs.existsSync(setupPath)) {
    return { ok: false, message: `Không tìm thấy ${setupPath}.` };
  }
  const args = bypassTpm ? '/product server' : '';
  onLog(
    `Đang khởi chạy trình cài đặt Windows (${setupPath} ${args})...`,
    'info'
  );
  const { exitCode } = await runPowerShellStream(
    `Start-Process -FilePath '${setupPath}' ${args ? `-ArgumentList '${args}'` : ''}`,
    onLog
  );
  return {
    ok: exitCode === 0,
    message:
      exitCode === 0
        ? `Đã mở trình cài đặt Windows${bypassTpm ? ' (đã bật Bypass TPM Win 11)' : ''}.`
        : 'Không thể khởi chạy setup.exe.',
  };
}

export async function openIsoFolder(driveLetter: string): Promise<void> {
  if (/^[A-Za-z]:$/.test(driveLetter.trim())) {
    await shell.openPath(`${driveLetter.trim()}\\`);
  }
}
