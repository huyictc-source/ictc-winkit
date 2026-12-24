import fs from 'fs';
import path from 'path';
import os from 'os';
import { shell } from 'electron';
import { runPowerShell, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, WinPeBuildOptions, WinPeEnvInfo } from '../shared-types';

const ADK_OSCDIMG_CANDIDATES = [
  'C:\\Program Files (x86)\\Windows Kits\\10\\Assessment and Deployment Kit\\Deployment Tools\\amd64\\Oscdimg\\oscdimg.exe',
  'C:\\Program Files\\Windows Kits\\10\\Assessment and Deployment Kit\\Deployment Tools\\amd64\\Oscdimg\\oscdimg.exe',
];

const ADK_WINPE_CANDIDATES = [
  'C:\\Program Files (x86)\\Windows Kits\\10\\Assessment and Deployment Kit\\Windows Preinstallation Environment\\amd64\\en-us\\winpe.wim',
  'C:\\Program Files\\Windows Kits\\10\\Assessment and Deployment Kit\\Windows Preinstallation Environment\\amd64\\en-us\\winpe.wim',
];

const QEMU_CANDIDATES = [
  'C:\\Program Files\\qemu\\qemu-system-x86_64.exe',
  'C:\\Program Files (x86)\\qemu\\qemu-system-x86_64.exe',
];

export async function checkWinPeEnvironment(): Promise<WinPeEnvInfo> {
  const oscdimgPath = ADK_OSCDIMG_CANDIDATES.find((p) => fs.existsSync(p)) || '';
  const winpeWimPath = ADK_WINPE_CANDIDATES.find((p) => fs.existsSync(p)) || '';
  const winrePath = path.join(
    process.env.SystemRoot || 'C:\\Windows',
    'System32',
    'Recovery',
    'Winre.wim'
  );
  const winreWimPath = fs.existsSync(winrePath) ? winrePath : '';
  const qemuPath = QEMU_CANDIDATES.find((p) => fs.existsSync(p)) || '';

  return {
    hasAdk: Boolean(oscdimgPath && winpeWimPath),
    oscdimgPath,
    winpeWimPath,
    winreWimPath,
    hasQemu: Boolean(qemuPath),
    qemuPath,
  };
}

export async function buildCustomWinPeIso(
  opts: WinPeBuildOptions,
  onLog: StreamCallback
): Promise<ActionResult & { outputPath?: string }> {
  const env = await checkWinPeEnvironment();
  const baseWim = env.winpeWimPath || env.winreWimPath;
  if (!baseWim) {
    return {
      ok: false,
      message:
        'Không tìm thấy winpe.wim (Windows ADK) hoặc Winre.wim trên máy. Hãy cài Windows ADK + WinPE Add-on hoặc chạy bằng quyền Administrator.',
    };
  }

  const workDir = path.join(os.tmpdir(), `WinKit-WinPE-${Date.now()}`);
  const mediaDir = path.join(workDir, 'media');
  const mountDir = path.join(workDir, 'mount');
  const sourcesDir = path.join(mediaDir, 'sources');
  const appsDir = path.join(mediaDir, 'Apps');

  fs.mkdirSync(sourcesDir, { recursive: true });
  fs.mkdirSync(mountDir, { recursive: true });
  fs.mkdirSync(appsDir, { recursive: true });

  onLog(`▶ [1/5] Chuẩn bị ảnh WinPE gốc từ: ${baseWim}`, 'info');
  const targetWim = path.join(sourcesDir, 'boot.wim');

  try {
    fs.copyFileSync(baseWim, targetWim);
    // Copy boot files from ADK media if available
    const adkMedia = path.join(path.dirname(path.dirname(env.winpeWimPath || '')), 'Media');
    if (env.winpeWimPath && fs.existsSync(adkMedia)) {
      const safeSrc = adkMedia.replace(/'/g, "''");
      const safeDst = mediaDir.replace(/'/g, "''");
      await runPowerShell(`robocopy "${safeSrc}" "${safeDst}" /E /NFL /NDL /NJH /NJS`);
    }

    onLog('▶ [2/5] Mount boot.wim bằng DISM để nhúng cấu hình, hình nền & công cụ...', 'info');
    const safeWim = targetWim.replace(/'/g, "''");
    const safeMount = mountDir.replace(/'/g, "''");
    const mountRes = await runPowerShellStream(
      `Mount-WindowsImage -ImagePath '${safeWim}' -Index 1 -Path '${safeMount}'`,
      onLog
    );
    if (mountRes.exitCode !== 0) {
      return {
        ok: false,
        message: 'Mount-WindowsImage thất bại (yêu cầu quyền Administrator).',
      };
    }

    try {
      // Save brand config & wallpaper inside WinPE
      const sys32 = path.join(mountDir, 'Windows', 'System32');
      fs.writeFileSync(
        path.join(sys32, 'ICTC_WinPE_Config.json'),
        JSON.stringify(
          {
            brandTitle: opts.brandTitle || 'ICTC WinPE Rescue',
            arch: opts.arch,
            ramDiskMB: opts.ramDiskMB,
            enabledTools: opts.enabledTools,
            builtAt: new Date().toISOString(),
          },
          null,
          2
        ),
        'utf8'
      );

      if (opts.wallpaperPath && fs.existsSync(opts.wallpaperPath)) {
        fs.copyFileSync(opts.wallpaperPath, path.join(sys32, 'winpe.jpg'));
        onLog('  ✓ Đã nhúng hình nền tùy chỉnh vào WinPE.', 'info');
      }
      if (opts.logoPath && fs.existsSync(opts.logoPath)) {
        fs.copyFileSync(opts.logoPath, path.join(sys32, 'ictc_logo.png'));
        onLog('  ✓ Đã nhúng Logo thương hiệu vào WinPE.', 'info');
      }

      // Configure startnet.cmd with scratch space & welcome banner
      const startnetPath = path.join(sys32, 'startnet.cmd');
      fs.writeFileSync(
        startnetPath,
        [
          '@echo off',
          'wpeinit',
          `title ${opts.brandTitle || 'ICTC WinPE Rescue'}`,
          'echo ======================================================',
          `echo   ${opts.brandTitle || 'ICTC WinPE Rescue'} (${opts.arch})`,
          'echo   Thu muc cong cu cuu ho: X:\\Windows\\System32 & \\Apps',
          'echo ======================================================',
          '',
        ].join('\r\n'),
        'utf8'
      );

      // Inject host network/storage drivers if requested
      if (opts.injectHostDrivers) {
        onLog('▶ [3/5] Trích xuất Driver mạng/NVMe từ máy hiện tại & nạp vào WinPE...', 'info');
        const drvDir = path.join(workDir, 'drivers');
        fs.mkdirSync(drvDir, { recursive: true });
        const safeDrv = drvDir.replace(/'/g, "''");
        await runPowerShellStream(
          `Export-WindowsDriver -Online -Destination '${safeDrv}' | Out-Null; Add-WindowsDriver -Path '${safeMount}' -Driver '${safeDrv}' -Recurse -ErrorAction SilentlyContinue | Out-Null; Write-Output "Đã nạp driver vào WinPE."`,
          onLog
        );
      } else {
        onLog('▶ [3/5] Bỏ qua nhúng driver máy chủ (dùng driver mặc định WinPE).', 'info');
      }

      // Copy external portable Apps into ISO\Apps
      if (opts.extraAppsDir && fs.existsSync(opts.extraAppsDir)) {
        onLog(`  Đang sao chép bộ Apps ngoài từ ${opts.extraAppsDir} vào ISO\\Apps...`, 'info');
        const safeAppSrc = opts.extraAppsDir.replace(/'/g, "''");
        const safeAppDst = appsDir.replace(/'/g, "''");
        await runPowerShell(`robocopy "${safeAppSrc}" "${safeAppDst}" /E /NFL /NDL /NJH /NJS`);
      }

      onLog('▶ [4/5] Lưu thay đổi & Unmount boot.wim...', 'info');
      await runPowerShellStream(`Dismount-WindowsImage -Path '${safeMount}' -Save`, onLog);
    } catch (innerErr) {
      await runPowerShell(`Dismount-WindowsImage -Path '${safeMount}' -Discard`);
      throw innerErr;
    }

    // Package ISO with oscdimg if available
    if (env.oscdimgPath) {
      onLog('▶ [5/5] Đóng gói file ISO Boot chuẩn UEFI + Legacy bằng oscdimg...', 'info');
      const outIso = opts.outputIsoPath || path.join(os.homedir(), 'Desktop', 'ICTC_WinPE_Custom.iso');
      fs.mkdirSync(path.dirname(outIso), { recursive: true });
      const etfs = path.join(mediaDir, 'boot', 'etfsboot.com');
      const efisys = path.join(mediaDir, 'efi', 'microsoft', 'boot', 'efisys.bin');
      const bootArgs =
        fs.existsSync(etfs) && fs.existsSync(efisys)
          ? `-bootdata:2#p0,e,b"${etfs}"#pEF,e,b"${efisys}"`
          : '';
      const cmd = `& '${env.oscdimgPath}' -m -o -u2 -udfver102 ${bootArgs} '${mediaDir}' '${outIso}'`;
      const isoRes = await runPowerShellStream(cmd, onLog);
      if (isoRes.exitCode === 0 && fs.existsSync(outIso)) {
        onLog(`✓ Tạo ISO WinPE Custom thành công: ${outIso}`, 'success');
        return { ok: true, message: `Đã tạo xong ISO WinPE: ${path.basename(outIso)}`, outputPath: outIso };
      }
      return { ok: false, message: 'oscdimg đóng gói ISO thất bại (xem log chi tiết).' };
    }

    // Fallback when ADK oscdimg isn't installed: export ready-to-boot media folder
    const exportDir = path.join(
      path.dirname(opts.outputIsoPath || path.join(os.homedir(), 'Desktop', 'ICTC_WinPE.iso')),
      'ICTC_WinPE_Media'
    );
    fs.mkdirSync(exportDir, { recursive: true });
    await runPowerShell(`robocopy "${mediaDir}" "${exportDir}" /E /NFL /NDL /NJH /NJS`);
    onLog(
      `✓ Đã tạo xong thư mục WinPE (boot.wim + Apps) tại ${exportDir}. Cài Windows ADK để xuất trực tiếp ra .ISO!`,
      'success'
    );
    await shell.openPath(exportDir);
    return {
      ok: true,
      message: `Đã xuất bộ WinPE hoàn chỉnh tại ${exportDir} (cài Windows ADK để đóng gói thẳng thành .ISO).`,
      outputPath: exportDir,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    onLog(`✗ Lỗi tạo WinPE: ${msg}`, 'error');
    return { ok: false, message: `Lỗi tạo WinPE: ${msg}` };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

export async function testIsoFile(
  isoPath: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!isoPath || !fs.existsSync(isoPath)) {
    return { ok: false, message: 'Chưa có file ISO hợp lệ để chạy thử.' };
  }
  const env = await checkWinPeEnvironment();
  if (env.hasQemu) {
    onLog(`▶ Đang khởi chạy thử ${path.basename(isoPath)} trên QEMU (2GB RAM)...`, 'info');
    await runPowerShell(
      `Start-Process -FilePath '${env.qemuPath}' -ArgumentList '-m 2048 -cdrom "${isoPath}" -boot d'`
    );
    return { ok: true, message: 'Đã mở cửa sổ máy ảo QEMU để test ISO!' };
  }
  await shell.showItemInFolder(isoPath);
  return {
    ok: true,
    message: 'Đã mở thư mục chứa file ISO (cài QEMU hoặc mở Hyper-V / VMware để test trực tiếp).',
  };
}

// ============================================================
// 2. TẠO USB BOOT TỰ ĐỘNG (UEFI + LEGACY) TỪ ISO
// ============================================================

export async function createBootableUsbFromIso(
  diskNumber: number,
  isoPath: string,
  label: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!isoPath || !fs.existsSync(isoPath)) {
    return { ok: false, message: 'File ISO không tồn tại.' };
  }
  const safeLabel = (label || 'ICTC_BOOT').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 11) || 'ICTC_BOOT';
  const safeIso = isoPath.replace(/'/g, "''");

  onLog(`▶ Bắt đầu tạo USB Boot tự động trên Disk ${diskNumber} từ ${path.basename(isoPath)}...`, 'info');
  const script = `
    $ErrorActionPreference = 'Stop'
    $disk = Get-Disk -Number ${diskNumber}
    if ($disk.BusType -ne 'USB') {
      throw "AN TOÀN: Disk ${diskNumber} không phải là USB ($($disk.BusType)). Đã hủy để bảo vệ ổ cứng!"
    }

    Write-Output "1/4 Mount file ISO nguồn và kiểm tra dung lượng install.wim..."
    $img = Mount-DiskImage -ImagePath '${safeIso}' -PassThru
    $isoLetter = ($img | Get-Volume).DriveLetter

    try {
      $largeFile = Get-ChildItem -Path "$($isoLetter):\\" -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.Length -ge 4GB } | Select-Object -First 1
      $fsType = if ($largeFile) { 'NTFS' } else { 'FAT32' }
      Write-Output "2/4 Định dạng USB Disk ${diskNumber} chuẩn MBR/$fsType ($(if ($largeFile) { 'có file > 4GB nên dùng NTFS' } else { 'tương thích 100% UEFI + Legacy' }))..."
      Clear-Disk -Number ${diskNumber} -RemoveData -Confirm:$false
      Initialize-Disk -Number ${diskNumber} -PartitionStyle MBR
      $part = New-Partition -DiskNumber ${diskNumber} -UseMaximumSize -IsActive -AssignDriveLetter
      $usbLetter = $part.DriveLetter
      Format-Volume -DriveLetter $usbLetter -FileSystem $fsType -NewFileSystemLabel '${safeLabel}' -Confirm:$false | Out-Null

      Write-Output "3/4 Sao chép toàn bộ dữ liệu từ ISO ($($isoLetter):\\) sang USB ($($usbLetter):\\)..."
      robocopy "$($isoLetter):\\" "$($usbLetter):\\" /E /NFL /NDL /NJH /NJS | Out-Null

      Write-Output "4/4 Ghi mã khởi động Boot Sector lên USB..."
      if (Test-Path "$($isoLetter):\\boot\\bootsect.exe") {
        & "$($isoLetter):\\boot\\bootsect.exe" /nt60 "$($usbLetter):" /force /mbr | Out-Null
      }
    } finally {
      Dismount-DiskImage -ImagePath '${safeIso}' -ErrorAction SilentlyContinue
    }
    Write-Output "Hoàn tất tạo USB Boot ($($usbLetter):\\ - $fsType)!"
  `;

  const { exitCode } = await runPowerShellStream(script, onLog);
  return {
    ok: exitCode === 0,
    message:
      exitCode === 0
        ? `Đã tạo USB Boot thành công trên Disk ${diskNumber}!`
        : 'Tạo USB Boot thất bại (yêu cầu quyền Administrator và ổ USB hợp lệ).',
  };
}

// ============================================================
// 3. TẠO ISO WINDOWS CUSTOM (NHÚNG AUTOUNATTEND.XML & $OEM$)
// ============================================================

export async function buildCustomWindowsIso(
  sourceIsoPath: string,
  outputIsoPath: string,
  unattendXml: string,
  onLog: StreamCallback
): Promise<ActionResult> {
  if (!sourceIsoPath || !fs.existsSync(sourceIsoPath)) {
    return { ok: false, message: 'File ISO Windows gốc không tồn tại.' };
  }
  const env = await checkWinPeEnvironment();
  if (!env.oscdimgPath) {
    return {
      ok: false,
      message: 'Cần cài Windows ADK (oscdimg.exe) để đóng gói lại file .ISO Windows Custom.',
    };
  }

  const workDir = path.join(os.tmpdir(), `WinKit-CustomISO-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const safeSrc = sourceIsoPath.replace(/'/g, "''");
  const safeWork = workDir.replace(/'/g, "''");

  onLog(`▶ [1/3] Mount và trích xuất ISO Windows gốc: ${path.basename(sourceIsoPath)}...`, 'info');
  try {
    const extractRes = await runPowerShellStream(
      `
        $img = Mount-DiskImage -ImagePath '${safeSrc}' -PassThru
        $drv = ($img | Get-Volume).DriveLetter
        try {
          robocopy "$($drv):\\" "${safeWork}" /E /NFL /NDL /NJH /NJS | Out-Null
        } finally {
          Dismount-DiskImage -ImagePath '${safeSrc}' -ErrorAction SilentlyContinue
        }
        Write-Output "Đã trích xuất xong ISO nguồn."
      `,
      onLog
    );
    if (extractRes.exitCode !== 0) {
      return { ok: false, message: 'Không thể giải nén ISO gốc.' };
    }

    onLog('▶ [2/3] Nhúng autounattend.xml vào thư mục gốc ISO Custom...', 'info');
    fs.writeFileSync(path.join(workDir, 'autounattend.xml'), unattendXml, 'utf8');

    onLog('▶ [3/3] Đóng gói file ISO Windows Custom chuẩn UEFI + Legacy...', 'info');
    fs.mkdirSync(path.dirname(outputIsoPath), { recursive: true });
    const etfs = path.join(workDir, 'boot', 'etfsboot.com');
    const efisys = path.join(workDir, 'efi', 'microsoft', 'boot', 'efisys.bin');
    const bootArgs =
      fs.existsSync(etfs) && fs.existsSync(efisys)
        ? `-bootdata:2#p0,e,b"${etfs}"#pEF,e,b"${efisys}"`
        : '';
    const isoRes = await runPowerShellStream(
      `& '${env.oscdimgPath}' -m -o -u2 -udfver102 ${bootArgs} '${workDir}' '${outputIsoPath}'`,
      onLog
    );
    if (isoRes.exitCode === 0 && fs.existsSync(outputIsoPath)) {
      onLog(`✓ Đã tạo xong ISO Windows Custom: ${outputIsoPath}`, 'success');
      return { ok: true, message: `Đã tạo ISO Custom: ${path.basename(outputIsoPath)}` };
    }
    return { ok: false, message: 'Đóng gói ISO Custom thất bại.' };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}
