import {
  app,
  BrowserWindow,
  ipcMain,
  clipboard,
  shell,
  dialog,
  Tray,
  Menu,
  nativeImage,
  desktopCapturer,
  screen,
} from 'electron';
import fs from 'fs';
import path from 'path';
import { checkIsAdmin, LogLevel } from './ps-runner';
import { getSystemInfo } from './services/system-info';
import {
  APP_CATALOG,
  checkWingetAvailable,
  getInstalledWingetIds,
  installWingetApps,
  upgradeAllWingetApps,
} from './services/winget';
import {
  applyPreset,
  applyTweaks,
  createRestorePoint,
  getPublicTweaks,
} from './services/tweaks';
import {
  connectLanPrinter,
  getPublicRepairTasks,
  listInstalledPrinters,
  pingSingleHost,
  runRepairTask,
  scanLanDevices,
} from './services/repair';
import {
  analyzeDiskPath,
  openPathInExplorer,
  runCleanup,
  scanCleanupCategories,
} from './services/cleaner';
import {
  checkLicenseStatus,
  convertDocxFile,
  convertVietnameseText,
  createNd30WordTemplate,
  fixOfficeSignInAndLicense,
  runOfficeOdt,
} from './services/office';
import {
  backupDrivers,
  cleanShortcutVirus,
  disableBitLocker,
  getBitLockerRecoveryKey,
  getSmartDiskHealth,
  listBitLockerVolumes,
  restoreDrivers,
} from './services/driver-disk';
import {
  generateAutounattendXml,
  inspectWindowsIso,
  launchIsoSetup,
  listUsbDrives,
  openIsoFolder,
  saveAutounattendXml,
} from './services/win-install';
import {
  addSharedFile,
  checkScrcpyAvailable,
  connectAdbWifi,
  getLanShareStatus,
  inspectAndroidDevice,
  installApkFiles,
  launchScrcpy,
  listAdbDevices,
  listAndroidPackages,
  rebootAndroidMode,
  removeSharedFile,
  startLanShareServer,
  stopLanShareServer,
  uninstallAndroidPackage,
} from './services/phone-link';
import {
  applyDnsPreset,
  getCurrentDns,
  getSavedWifiProfiles,
  listBloatwareAppx,
  listStartupItems,
  removeAppxPackages,
  removeStartupItem,
} from './services/sys-pro';
import {
  addStartupItem,
  decryptEfsFolder,
  getBatteryHealth,
  listAllStartupItems,
  listInstalledPrograms,
  removeStartupItemAny,
  runStartupCommandNow,
  uninstallProgram,
} from './services/system-admin';
import {
  addLanCredential,
  fixCanonLbp2900,
  getFirewallStatus,
  getServerStatus,
  listNetworkAdapters,
  openFirewallPort,
  resetFirewallDefaults,
  setAdapterDhcp,
  setAdapterStaticIp,
  setFirewallProfile,
  setRdpConfig,
} from './services/network-server';
import {
  addSendToShortcut,
  cancelScheduledShutdown,
  controlWindowsService,
  exportPowerLogsExcel,
  getDesktopIconsState,
  getPowerEventLogs,
  listBcdEntries,
  listSendToItems,
  listWindowsServices,
  openMsConfig,
  readHostsEntries,
  removeSendToShortcut,
  resetHostsDefault,
  saveHostsEntries,
  schedulePowerAction,
  setBcdTimeout,
  setDesktopIcon,
  syncDateTimeNtp,
  toggleSafeBoot,
} from './services/win-utils';
import {
  activateWindowsKey,
  backupBrowsers,
  listBrowserProfiles,
  removeCrackTools,
  restoreBrowsers,
  scanCrackTools,
} from './services/backup-license';
import {
  applyLaptopPowerConfig,
  ExpertToggleId,
  getSecurityExpertStatus,
  hardenBrowserPolicy,
  launchAdminTool,
  setBlockPublicDangerousPorts,
  setBlockWshScripts,
  setContextMenuItemHidden,
  setExpertToggle,
  setSmbv1Disabled,
} from './services/security-expert';
import {
  buildCustomWindowsIso,
  buildCustomWinPeIso,
  checkWinPeEnvironment,
  createBootableUsbFromIso,
  testIsoFile,
} from './services/winpe-studio';
import {
  applyWindowsWim,
  captureWindowsWim,
  createLocalUser,
  exportWingetAppsList,
  getWindowsLanguageInfo,
  importWingetAppsList,
  listLocalUsers,
  manageLocalUser,
  runSysprep,
  setWindowsAutoLogin,
  setWindowsDisplayLanguage,
} from './services/os-deploy-admin';
import {
  checkIntelRstRequirement,
  getRemoteClientIds,
  getVisualDiskMap,
  runAutoInstallWorkflow,
  runPreInstallBackup,
  sendRemoteInfoTelegram,
} from './services/auto-install';
import {
  debloatEdgeBackground,
  getWindowsUpdateStatus,
  pauseWindowsUpdate,
  removeOneDriveCompletely,
  toggleCopilotAndRecall,
  uninstallKbHotfix,
} from './services/update-removal';
import {
  checkForAppUpdates,
  getUpdateState,
  initAutoUpdater,
  installDownloadedUpdate,
} from './services/updater';
import {
  AutoInstallConfig,
  BrowserProfileStatus,
  DesktopIconsState,
  DnsPresetId,
  HostsEntry,
  InstalledProgram,
  LaptopPowerConfig,
  OdtConfigOptions,
  PowerEventLogEntry,
  PresetId,
  StartupItem,
  TechProfileConfig,
  UnattendOptions,
  VnCharset,
  WinPeBuildOptions,
} from './shared-types';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let minimizeToTray = true;

// Single Instance Lock — đánh thức cửa sổ hiện có thay vì mở trùng lặp
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function emitLog(source: string, text: string, level: LogLevel = 'info') {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('app:log', {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
    level,
    source,
    text,
  });
}

function resolveAppIconPath(): string {
  const icoPath = path.join(__dirname, '../build/icon.ico');
  if (fs.existsSync(icoPath)) return icoPath;
  return path.join(__dirname, '../build/icon.png');
}

function createTray() {
  try {
    const iconPath = resolveAppIconPath();
    const icon = fs.existsSync(iconPath)
      ? nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
      : nativeImage.createEmpty();
    tray = new Tray(icon);
    tray.setToolTip('ICTC WinKit — Bộ Công Cụ Kỹ Thuật Viên Windows');
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Hiện giao diện ICTC WinKit',
        click: () => {
          mainWindow?.show();
          mainWindow?.focus();
        },
      },
      { type: 'separator' },
      {
        label: 'Mở trang GitHub ICTC WinKit',
        click: () => shell.openExternal('https://github.com/huyictc-source/ictc-winkit'),
      },
      { type: 'separator' },
      {
        label: 'Thoát hoàn toàn',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(contextMenu);
    tray.on('double-click', () => {
      mainWindow?.show();
      mainWindow?.focus();
    });
  } catch {
    // Ignore tray errors in headless environments
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1340,
    height: 850,
    minWidth: 1024,
    minHeight: 680,
    title: 'ICTC WinKit — Bộ Công Cụ Kỹ Thuật Viên All-in-One',
    icon: resolveAppIconPath(),
    backgroundColor: '#f8fafc',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.on('close', (e) => {
    if (!isQuitting && minimizeToTray && tray) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
  if (!app.isPackaged) {
    mainWindow.loadURL(devUrl).catch(() => {
      mainWindow?.loadFile(path.join(__dirname, '../dist/index.html'));
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

function registerIpcHandlers() {
  // App Shell (Auto-Start, Zoom, Tray, Screen Capture, Save Text)
  ipcMain.handle('app:getAutoStart', async () => {
    const settings = app.getLoginItemSettings();
    return settings.openAtLogin;
  });
  ipcMain.handle('app:setAutoStart', async (_e, enable: boolean) => {
    app.setLoginItemSettings({ openAtLogin: enable });
    emitLog('Hệ Thống', `${enable ? 'Đã bật' : 'Đã tắt'} tự khởi động ICTC WinKit cùng Windows.`, 'info');
    return app.getLoginItemSettings().openAtLogin;
  });
  ipcMain.handle('app:setZoom', async (_e, factor: number) => {
    const clamped = Math.max(0.7, Math.min(1.2, factor));
    mainWindow?.webContents.setZoomFactor(clamped);
    return clamped;
  });
  ipcMain.handle('app:setMinimizeToTray', async (_e, enable: boolean) => {
    minimizeToTray = enable;
    return minimizeToTray;
  });
  ipcMain.handle('app:quit', async () => {
    isQuitting = true;
    app.quit();
  });
  ipcMain.handle('app:saveTextFile', async (_e, defaultName: string, content: string) => {
    const res = await dialog.showSaveDialog({
      title: 'Lưu báo cáo cấu hình',
      defaultPath: defaultName,
      filters: [{ name: 'Text File', extensions: ['txt'] }],
    });
    if (res.canceled || !res.filePath) return { ok: false, message: 'Đã hủy lưu.' };
    fs.writeFileSync(res.filePath, content, 'utf8');
    emitLog('Báo Cáo', `✓ Đã xuất tệp báo cáo: ${res.filePath}`, 'success');
    return { ok: true, message: `Đã lưu tại ${res.filePath}` };
  });
  ipcMain.handle('utils:captureScreen', async () => {
    const primary = screen.getPrimaryDisplay();
    const { width, height } = primary.size;
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: Math.min(width, 1920), height: Math.min(height, 1080) },
    });
    if (!sources.length) return null;
    const img = sources[0].thumbnail;
    clipboard.writeImage(img);
    emitLog('Screen Snip', '✓ Đã chụp màn hình và sao chép vào Clipboard!', 'success');
    return img.toDataURL();
  });

  // System Info
  ipcMain.handle('system:getInfo', async () => getSystemInfo());
  ipcMain.handle('system:isAdmin', async () => checkIsAdmin());
  ipcMain.handle('system:copyText', async (_e, text: string) => {
    clipboard.writeText(text);
    return true;
  });
  ipcMain.handle('system:openExternal', async (_e, url: string) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      await shell.openExternal(url);
    }
  });

  // Winget Software Store
  ipcMain.handle('apps:catalog', async () => APP_CATALOG);
  ipcMain.handle('apps:checkWinget', async () => checkWingetAvailable());
  ipcMain.handle('apps:installed', async () => getInstalledWingetIds());
  ipcMain.handle('apps:install', async (_e, wingetIds: string[]) =>
    installWingetApps(wingetIds, (text, level) => emitLog('Winget', text, level))
  );
  ipcMain.handle('apps:upgradeAll', async () =>
    upgradeAllWingetApps((text, level) => emitLog('Winget', text, level))
  );

  // Optimization & Tweaks
  ipcMain.handle('tweaks:list', async () => getPublicTweaks());
  ipcMain.handle('tweaks:restorePoint', async () =>
    createRestorePoint((text, level) => emitLog('Restore', text, level))
  );
  ipcMain.handle('tweaks:apply', async (_e, ids: string[], mode: 'apply' | 'revert') =>
    applyTweaks(ids, mode, (text, level) => emitLog('Tối Ưu', text, level))
  );
  ipcMain.handle('tweaks:preset', async (_e, preset: PresetId) =>
    applyPreset(preset, (text, level) => emitLog('Preset', text, level))
  );

  // Repair, Network & LAN Printer
  ipcMain.handle('repair:tasks', async () => getPublicRepairTasks());
  ipcMain.handle('repair:run', async (_e, taskId: string) =>
    runRepairTask(taskId, (text, level) => emitLog('Sửa Lỗi', text, level))
  );
  ipcMain.handle('repair:printers', async () => listInstalledPrinters());
  ipcMain.handle('repair:scanLan', async () =>
    scanLanDevices((text, level) => emitLog('LAN Scan', text, level))
  );
  ipcMain.handle('repair:pingHost', async (_e, ip: string) => pingSingleHost(ip));
  ipcMain.handle('repair:connectPrinter', async (_e, uncPath: string) =>
    connectLanPrinter(uncPath, (text, level) => emitLog('Máy In', text, level))
  );
  ipcMain.handle('repair:fixCanon2900', async () =>
    fixCanonLbp2900((text, level) => emitLog('Canon LBP', text, level))
  );
  ipcMain.handle('repair:addCredential', async (_e, host: string, user: string, pass: string) =>
    addLanCredential(host, user, pass, (text, level) => emitLog('Credential', text, level))
  );

  // Deep Cleaner & Disk Analyzer
  ipcMain.handle('cleaner:scan', async () => scanCleanupCategories());
  ipcMain.handle('cleaner:run', async (_e, ids: string[]) =>
    runCleanup(ids, (text, level) => emitLog('Dọn Rác', text, level))
  );
  ipcMain.handle('cleaner:analyzeDisk', async (_e, targetPath: string) =>
    analyzeDiskPath(targetPath)
  );
  ipcMain.handle('cleaner:openPath', async (_e, targetPath: string) =>
    openPathInExplorer(targetPath)
  );

  // Native Dialogs
  ipcMain.handle('dialog:pickFolder', async (_e, title?: string) => {
    const res = await dialog.showOpenDialog({
      title: title || 'Chọn thư mục',
      properties: ['openDirectory', 'createDirectory'],
    });
    return res.canceled ? null : res.filePaths[0];
  });
  ipcMain.handle('dialog:pickDocx', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn file Word (.docx)',
      filters: [{ name: 'Word Document', extensions: ['docx'] }],
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0];
  });
  ipcMain.handle('dialog:pickIso', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn file ISO Windows (.iso)',
      filters: [{ name: 'ISO Image', extensions: ['iso'] }],
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0];
  });
  ipcMain.handle('dialog:pickZip', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn file sao lưu trình duyệt (.zip)',
      filters: [{ name: 'ZIP Archive', extensions: ['zip'] }],
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0];
  });
  ipcMain.handle('dialog:pickAnyFile', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn tệp',
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0];
  });
  ipcMain.handle('dialog:pickImage', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn hình ảnh (PNG / JPG)',
      filters: [{ name: 'Image', extensions: ['png', 'jpg', 'jpeg', 'bmp', 'webp'] }],
      properties: ['openFile'],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    const p = res.filePaths[0];
    const ext = path.extname(p).slice(1).toLowerCase() || 'png';
    const b64 = fs.readFileSync(p).toString('base64');
    return { path: p, dataUrl: `data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,${b64}` };
  });
  ipcMain.handle('dialog:pickWim', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn file ảnh Windows (.wim / .esd)',
      filters: [{ name: 'Windows Image', extensions: ['wim', 'esd'] }],
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0];
  });
  ipcMain.handle('dialog:saveFile', async (_e, title: string, defaultName: string, ext: string) => {
    const res = await dialog.showSaveDialog({
      title,
      defaultPath: defaultName,
      filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
    });
    return res.canceled ? null : res.filePath;
  });
  ipcMain.handle('dialog:pickInstallers', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn tệp cài đặt riêng (.exe / .msi)',
      filters: [{ name: 'Windows Installer', extensions: ['exe', 'msi'] }],
      properties: ['openFile', 'multiSelections'],
    });
    return res.canceled ? [] : res.filePaths;
  });
  ipcMain.handle('dialog:pickXml', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn kịch bản Unattend XML ngoài (.xml)',
      filters: [{ name: 'XML File', extensions: ['xml'] }],
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0];
  });
  ipcMain.handle('dialog:pickApks', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn tệp ứng dụng Android (.apk)',
      filters: [{ name: 'Android APK', extensions: ['apk'] }],
      properties: ['openFile', 'multiSelections'],
    });
    return res.canceled ? [] : res.filePaths;
  });

  // Office & Vietnamese Font Converter
  ipcMain.handle('office:convertText', async (_e, text: string, from: VnCharset, to: VnCharset) =>
    convertVietnameseText(text, from, to)
  );
  ipcMain.handle('office:convertClipboard', async (_e, from: VnCharset, to: VnCharset) => {
    const raw = clipboard.readText();
    if (!raw) return { ok: false, message: 'Clipboard đang trống.' };
    const converted = convertVietnameseText(raw, from, to);
    clipboard.writeText(converted);
    emitLog('Font VN', `Đã chuyển mã Clipboard (${from.toUpperCase()} -> ${to.toUpperCase()})`, 'success');
    return { ok: true, message: 'Đã chuyển mã trực tiếp trong Clipboard! Bấm Ctrl+V để dán.' };
  });
  ipcMain.handle('office:convertDocx', async (_e, inputPath: string, from: VnCharset, to: VnCharset) =>
    convertDocxFile(inputPath, from, to, (text, level) => emitLog('Font DOCX', text, level))
  );
  ipcMain.handle('office:runOdt', async (_e, opts: OdtConfigOptions) =>
    runOfficeOdt(opts, (text, level) => emitLog('Office ODT', text, level))
  );
  ipcMain.handle('office:fixSignIn', async () =>
    fixOfficeSignInAndLicense((text, level) => emitLog('Office Fix', text, level))
  );
  ipcMain.handle('office:checkLicense', async () =>
    checkLicenseStatus((text, level) => emitLog('Bản Quyền', text, level))
  );
  ipcMain.handle('office:createNd30', async (_e, targetDir: string) =>
    createNd30WordTemplate(targetDir, (text, level) => emitLog('Chuẩn NĐ30', text, level))
  );

  // Driver, BitLocker, EFS, SMART & Shortcut Virus
  ipcMain.handle('driver:backup', async (_e, destFolder: string, essentialOnly = false) =>
    backupDrivers(destFolder, (text, level) => emitLog('Driver', text, level), essentialOnly)
  );
  ipcMain.handle('driver:restore', async (_e, sourceFolder: string) =>
    restoreDrivers(sourceFolder, (text, level) => emitLog('Driver', text, level))
  );
  ipcMain.handle('driver:listBitLocker', async () => listBitLockerVolumes());
  ipcMain.handle('driver:disableBitLocker', async (_e, mountPoint: string) =>
    disableBitLocker(mountPoint, (text, level) => emitLog('BitLocker', text, level))
  );
  ipcMain.handle('driver:bitlockerKey', async (_e, mountPoint: string) =>
    getBitLockerRecoveryKey(mountPoint, (text, level) => emitLog('BitLocker', text, level))
  );
  ipcMain.handle('driver:decryptEfs', async (_e, folder: string) =>
    decryptEfsFolder(folder, (text, level) => emitLog('EFS', text, level))
  );
  ipcMain.handle('driver:smartHealth', async () => getSmartDiskHealth());
  ipcMain.handle('driver:cleanShortcut', async (_e, driveLetter: string) =>
    cleanShortcutVirus(driveLetter, (text, level) => emitLog('Diệt Shortcut', text, level))
  );

  // Windows Install, Unattend & USB Boot
  ipcMain.handle('install:previewUnattend', async (_e, opts: UnattendOptions) =>
    generateAutounattendXml(opts)
  );
  ipcMain.handle('install:saveUnattend', async (_e, folder: string, opts: UnattendOptions) =>
    saveAutounattendXml(folder, opts, (text, level) => emitLog('Unattend', text, level))
  );
  ipcMain.handle('install:listUsb', async () => listUsbDrives());
  ipcMain.handle('install:inspectIso', async (_e, isoPath: string) =>
    inspectWindowsIso(isoPath, (text, level) => emitLog('ISO', text, level))
  );
  ipcMain.handle('install:launchSetup', async (_e, driveLetter: string, bypassTpm: boolean) =>
    launchIsoSetup(driveLetter, bypassTpm, (text, level) => emitLog('Cài Win', text, level))
  );
  ipcMain.handle('install:openIsoFolder', async (_e, driveLetter: string) =>
    openIsoFolder(driveLetter)
  );

  // Phone Link (Scrcpy & QR LAN Share)
  ipcMain.handle('phone:checkScrcpy', async () => checkScrcpyAvailable());
  ipcMain.handle('phone:adbDevices', async () => listAdbDevices());
  ipcMain.handle(
    'phone:launchScrcpy',
    async (
      _e,
      options: { serial?: string; turnScreenOff?: boolean; maxFps?: number; alwaysOnTop?: boolean }
    ) => launchScrcpy(options, (text, level) => emitLog('Scrcpy', text, level))
  );
  ipcMain.handle('phone:connectWifi', async (_e, ip: string) =>
    connectAdbWifi(ip, (text, level) => emitLog('ADB Wi-Fi', text, level))
  );
  ipcMain.handle('phone:lanStatus', async () => getLanShareStatus());
  ipcMain.handle('phone:lanStart', async () =>
    startLanShareServer((text, level) => emitLog('QR Share', text, level))
  );
  ipcMain.handle('phone:lanStop', async () =>
    stopLanShareServer((text, level) => emitLog('QR Share', text, level))
  );
  ipcMain.handle('phone:lanAddFile', async (_e, filePath: string) => addSharedFile(filePath));
  ipcMain.handle('phone:lanRemoveFile', async (_e, id: string) => removeSharedFile(id));
  ipcMain.handle('phone:inspectDevice', async (_e, preferFastboot: boolean, serial?: string) =>
    inspectAndroidDevice(preferFastboot, serial, (text, level) => emitLog('Android', text, level))
  );
  ipcMain.handle(
    'phone:reboot',
    async (_e, mode: 'system' | 'recovery' | 'bootloader' | 'fastbootd', serial?: string) =>
      rebootAndroidMode(mode, serial, (text, level) => emitLog('Android', text, level))
  );
  ipcMain.handle('phone:installApks', async (_e, apkPaths: string[], serial?: string) =>
    installApkFiles(apkPaths, serial, (text, level) => emitLog('Android APK', text, level))
  );
  ipcMain.handle('phone:listPackages', async (_e, thirdPartyOnly: boolean, serial?: string) =>
    listAndroidPackages(serial, thirdPartyOnly)
  );
  ipcMain.handle('phone:uninstallPackage', async (_e, pkg: string, serial?: string) =>
    uninstallAndroidPackage(pkg, serial, (text, level) => emitLog('Android Debloat', text, level))
  );

  // SysPro (Wi-Fi, DNS, Bloatware, Startup)
  ipcMain.handle('syspro:wifi', async () => getSavedWifiProfiles());
  ipcMain.handle('syspro:currentDns', async () => getCurrentDns());
  ipcMain.handle('syspro:applyDns', async (_e, preset: DnsPresetId) =>
    applyDnsPreset(preset, (text, level) => emitLog('DNS', text, level))
  );
  ipcMain.handle('syspro:listBloat', async () => listBloatwareAppx());
  ipcMain.handle('syspro:removeBloat', async (_e, names: string[]) =>
    removeAppxPackages(names, (text, level) => emitLog('Debloat', text, level))
  );
  ipcMain.handle('syspro:listStartup', async () => listStartupItems());
  ipcMain.handle('syspro:removeStartup', async (_e, name: string, scope: 'User' | 'Machine') =>
    removeStartupItem(name, scope, (text, level) => emitLog('Startup', text, level))
  );

  // System Admin (5-location Startup, Uninstall Manager, Battery)
  ipcMain.handle('sysadmin:listAllStartup', async () => listAllStartupItems());
  ipcMain.handle('sysadmin:addStartup', async (_e, name: string, command: string, scope: 'User' | 'Machine') =>
    addStartupItem(name, command, scope, (text, level) => emitLog('Startup', text, level))
  );
  ipcMain.handle(
    'sysadmin:removeStartupAny',
    async (_e, name: string, scope: StartupItem['scope'], command: string) =>
      removeStartupItemAny(name, scope, command, (text, level) => emitLog('Startup', text, level))
  );
  ipcMain.handle('sysadmin:runStartupNow', async (_e, command: string) =>
    runStartupCommandNow(command, (text, level) => emitLog('Startup', text, level))
  );
  ipcMain.handle('sysadmin:listPrograms', async () => listInstalledPrograms());
  ipcMain.handle('sysadmin:uninstallProgram', async (_e, program: InstalledProgram, silent: boolean) =>
    uninstallProgram(program, silent, (text, level) => emitLog('Uninstall', text, level))
  );
  ipcMain.handle('sysadmin:batteryHealth', async () => getBatteryHealth());

  // Network Manager, Firewall & Server Tools
  ipcMain.handle('net:listAdapters', async () => listNetworkAdapters());
  ipcMain.handle('net:setDhcp', async (_e, adapterName: string) =>
    setAdapterDhcp(adapterName, (text, level) => emitLog('IP Manager', text, level))
  );
  ipcMain.handle(
    'net:setStaticIp',
    async (
      _e,
      opts: { adapterName: string; ip: string; subnetMask: string; gateway: string; dns1?: string; dns2?: string }
    ) => setAdapterStaticIp(opts, (text, level) => emitLog('IP Manager', text, level))
  );
  ipcMain.handle('net:firewallStatus', async () => getFirewallStatus());
  ipcMain.handle('net:setFirewall', async (_e, profile: 'Domain' | 'Private' | 'Public', enabled: boolean) =>
    setFirewallProfile(profile, enabled, (text, level) => emitLog('Firewall', text, level))
  );
  ipcMain.handle('net:openPort', async (_e, port: number, protocol: 'TCP' | 'UDP', ruleName: string) =>
    openFirewallPort(port, protocol, ruleName, (text, level) => emitLog('Firewall', text, level))
  );
  ipcMain.handle('net:resetFirewall', async () =>
    resetFirewallDefaults((text, level) => emitLog('Firewall', text, level))
  );
  ipcMain.handle('net:serverStatus', async () => getServerStatus());
  ipcMain.handle('net:setRdp', async (_e, enableRdp: boolean, enableNla: boolean) =>
    setRdpConfig(enableRdp, enableNla, (text, level) => emitLog('Server Tools', text, level))
  );

  // Windows Utilities (Auto Shutdown, Hosts, SendTo, Desktop Icons, NTP, BCD, Services)
  ipcMain.handle(
    'utils:schedulePower',
    async (_e, action: 'shutdown' | 'restart' | 'sleep' | 'hibernate', delaySeconds: number) =>
      schedulePowerAction(action, delaySeconds, (text, level) => emitLog('Auto Shutdown', text, level))
  );
  ipcMain.handle('utils:cancelShutdown', async () =>
    cancelScheduledShutdown((text, level) => emitLog('Auto Shutdown', text, level))
  );
  ipcMain.handle('utils:powerEventLogs', async () => getPowerEventLogs(50));
  ipcMain.handle(
    'utils:exportPowerExcel',
    async (_e, entries: PowerEventLogEntry[], destFolder: string, techName: string) =>
      exportPowerLogsExcel(entries, destFolder, techName, (text, level) => emitLog('Excel', text, level))
  );
  ipcMain.handle('utils:readHosts', async () => readHostsEntries());
  ipcMain.handle('utils:saveHosts', async (_e, entries: HostsEntry[]) =>
    saveHostsEntries(entries, (text, level) => emitLog('Hosts', text, level))
  );
  ipcMain.handle('utils:resetHosts', async () =>
    resetHostsDefault((text, level) => emitLog('Hosts', text, level))
  );
  ipcMain.handle('utils:listSendTo', async () => listSendToItems());
  ipcMain.handle('utils:addSendTo', async (_e, name: string, targetPath: string) =>
    addSendToShortcut(name, targetPath, (text, level) => emitLog('SendTo', text, level))
  );
  ipcMain.handle('utils:removeSendTo', async (_e, filePath: string) =>
    removeSendToShortcut(filePath, (text, level) => emitLog('SendTo', text, level))
  );
  ipcMain.handle('utils:getDesktopIcons', async () => getDesktopIconsState());
  ipcMain.handle('utils:setDesktopIcon', async (_e, key: keyof DesktopIconsState, show: boolean) =>
    setDesktopIcon(key, show, (text, level) => emitLog('Desktop Icon', text, level))
  );
  ipcMain.handle('utils:syncNtp', async (_e, ntpServer: string, setVietnamTz: boolean) =>
    syncDateTimeNtp(ntpServer, setVietnamTz, (text, level) => emitLog('NTP Time', text, level))
  );
  ipcMain.handle('utils:listBcd', async () => listBcdEntries());
  ipcMain.handle('utils:setBcdTimeout', async (_e, seconds: number) =>
    setBcdTimeout(seconds, (text, level) => emitLog('Boot BCD', text, level))
  );
  ipcMain.handle('utils:toggleSafeBoot', async (_e, enable: boolean) =>
    toggleSafeBoot(enable, (text, level) => emitLog('Boot BCD', text, level))
  );
  ipcMain.handle('utils:openMsConfig', async () => openMsConfig());
  ipcMain.handle('utils:listServices', async () => listWindowsServices());
  ipcMain.handle(
    'utils:controlService',
    async (_e, name: string, action: 'start' | 'stop' | 'restart' | 'Automatic' | 'Manual' | 'Disabled') =>
      controlWindowsService(name, action, (text, level) => emitLog('Services', text, level))
  );

  // Browser Backup & License/Crack Scanner
  ipcMain.handle('backup:listBrowsers', async () => listBrowserProfiles());
  ipcMain.handle(
    'backup:backupBrowsers',
    async (
      _e,
      browserIds: BrowserProfileStatus['id'][],
      items: { bookmarks: boolean; history: boolean; passwords: boolean },
      destFolder: string
    ) => backupBrowsers(browserIds, items, destFolder, (text, level) => emitLog('Browser Backup', text, level))
  );
  ipcMain.handle('backup:restoreBrowsers', async (_e, zipPath: string) =>
    restoreBrowsers(zipPath, (text, level) => emitLog('Browser Restore', text, level))
  );
  ipcMain.handle('license:activateKey', async (_e, productKey: string) =>
    activateWindowsKey(productKey, (text, level) => emitLog('Bản Quyền', text, level))
  );
  ipcMain.handle('license:scanCrack', async () => scanCrackTools());
  ipcMain.handle('license:removeCrack', async () =>
    removeCrackTools((text, level) => emitLog('Gỡ Crack', text, level))
  );

  // Security Hardening, Expert KTV, Context Menu, Laptop Power & Tech Profile JSON
  ipcMain.handle('sec:status', async () => getSecurityExpertStatus());
  ipcMain.handle('sec:smbv1', async (_e, disable: boolean) =>
    setSmbv1Disabled(disable, (text, level) => emitLog('Bảo Mật', text, level))
  );
  ipcMain.handle('sec:wsh', async (_e, block: boolean) =>
    setBlockWshScripts(block, (text, level) => emitLog('Bảo Mật', text, level))
  );
  ipcMain.handle('sec:publicPorts', async (_e, block: boolean) =>
    setBlockPublicDangerousPorts(block, (text, level) => emitLog('Bảo Mật', text, level))
  );
  ipcMain.handle('sec:hardenBrowser', async (_e, browser: 'edge' | 'chrome' | 'firefox', enable: boolean) =>
    hardenBrowserPolicy(browser, enable, (text, level) => emitLog('Browser Hardening', text, level))
  );
  ipcMain.handle('sec:expertToggle', async (_e, id: ExpertToggleId, enable: boolean) =>
    setExpertToggle(id, enable, (text, level) => emitLog('Chuyên Gia', text, level))
  );
  ipcMain.handle('sec:launchTool', async (_e, toolKey: string) => launchAdminTool(toolKey));
  ipcMain.handle('sec:contextMenu', async (_e, itemId: string, hide: boolean) =>
    setContextMenuItemHidden(itemId, hide, (text, level) => emitLog('Context Menu', text, level))
  );
  ipcMain.handle('sec:laptopPower', async (_e, cfg: LaptopPowerConfig) =>
    applyLaptopPowerConfig(cfg, (text, level) => emitLog('Laptop Power', text, level))
  );
  ipcMain.handle('profile:exportJson', async (_e, profile: TechProfileConfig) => {
    const res = await dialog.showSaveDialog({
      title: 'Lưu Hồ Sơ Cấu Hình KTV (.json)',
      defaultPath: `WinKit_Profile_${profile.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'KTV'}.json`,
      filters: [{ name: 'JSON Profile', extensions: ['json'] }],
    });
    if (res.canceled || !res.filePath) return { ok: false, message: 'Đã hủy lưu.' };
    fs.writeFileSync(res.filePath, JSON.stringify(profile, null, 2), 'utf8');
    emitLog('Profile', `✓ Đã xuất hồ sơ KTV: ${res.filePath}`, 'success');
    return { ok: true, message: `Đã xuất hồ sơ tại ${path.basename(res.filePath)}.` };
  });
  ipcMain.handle('profile:importJson', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn Hồ Sơ Cấu Hình KTV (.json)',
      filters: [{ name: 'JSON Profile', extensions: ['json'] }],
      properties: ['openFile'],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    try {
      const raw = fs.readFileSync(res.filePaths[0], 'utf8');
      return JSON.parse(raw) as TechProfileConfig;
    } catch {
      return null;
    }
  });

  // WinPE Studio, Auto USB Boot & Custom Windows ISO
  ipcMain.handle('winpe:checkEnv', async () => checkWinPeEnvironment());
  ipcMain.handle('winpe:buildIso', async (_e, opts: WinPeBuildOptions) =>
    buildCustomWinPeIso(opts, (text, level) => emitLog('WinPE Studio', text, level))
  );
  ipcMain.handle('winpe:testIso', async (_e, isoPath: string) =>
    testIsoFile(isoPath, (text, level) => emitLog('WinPE Test', text, level))
  );
  ipcMain.handle('winpe:createUsb', async (_e, diskNumber: number, isoPath: string, label: string) =>
    createBootableUsbFromIso(diskNumber, isoPath, label, (text, level) => emitLog('USB Boot', text, level))
  );
  ipcMain.handle(
    'winpe:buildCustomWinIso',
    async (_e, sourceIso: string, outputIso: string, unattendXml: string) =>
      buildCustomWindowsIso(sourceIso, outputIso, unattendXml, (text, level) => emitLog('ISO Custom', text, level))
  );

  // Ghost/WIM, OS Migration, Language, Multi-Account & Winget Backup
  ipcMain.handle(
    'osdeploy:captureWim',
    async (_e, srcDrive: string, destWim: string, name: string, compress: 'max' | 'fast') =>
      captureWindowsWim(srcDrive, destWim, name, compress, (text, level) => emitLog('Ghost WIM', text, level))
  );
  ipcMain.handle(
    'osdeploy:applyWim',
    async (_e, wimPath: string, index: number, targetDrive: string, writeBoot: boolean) =>
      applyWindowsWim(wimPath, index, targetDrive, writeBoot, (text, level) => emitLog('Apply WIM', text, level))
  );
  ipcMain.handle('osdeploy:sysprep', async (_e, mode: 'oobe-shutdown' | 'oobe-reboot' | 'audit') =>
    runSysprep(mode, (text, level) => emitLog('Sysprep', text, level))
  );
  ipcMain.handle('osdeploy:getLang', async () => getWindowsLanguageInfo());
  ipcMain.handle('osdeploy:setLang', async (_e, langTag: string) =>
    setWindowsDisplayLanguage(langTag, (text, level) => emitLog('Ngôn Ngữ', text, level))
  );
  ipcMain.handle('osdeploy:listUsers', async () => listLocalUsers());
  ipcMain.handle('osdeploy:createUser', async (_e, u: string, p: string, isAdmin: boolean) =>
    createLocalUser(u, p, isAdmin, (text, level) => emitLog('Tài Khoản', text, level))
  );
  ipcMain.handle(
    'osdeploy:manageUser',
    async (
      _e,
      u: string,
      action: 'enable' | 'disable' | 'grant-admin' | 'revoke-admin' | 'delete' | 'reset-pass',
      newPass: string
    ) => manageLocalUser(u, action, newPass, (text, level) => emitLog('Tài Khoản', text, level))
  );
  ipcMain.handle('osdeploy:autoLogin', async (_e, u: string, p: string, enable: boolean) =>
    setWindowsAutoLogin(u, p, enable, (text, level) => emitLog('Auto-Login', text, level))
  );
  ipcMain.handle('osdeploy:exportApps', async (_e, destFile: string) =>
    exportWingetAppsList(destFile, (text, level) => emitLog('Backup App', text, level))
  );
  ipcMain.handle('osdeploy:importApps', async (_e, jsonFile: string) =>
    importWingetAppsList(jsonFile, (text, level) => emitLog('Restore App', text, level))
  );

  // WSAP-Pro Auto Install Windows Studio
  ipcMain.handle('autoinstall:diskMap', async () => getVisualDiskMap());
  ipcMain.handle('autoinstall:checkIrst', async () => checkIntelRstRequirement());
  ipcMain.handle('autoinstall:run', async (_e, cfg: AutoInstallConfig) =>
    runAutoInstallWorkflow(cfg, (text, level) => emitLog('Auto Install', text, level))
  );
  ipcMain.handle(
    'autoinstall:preBackup',
    async (
      _e,
      destFolder: string,
      options: {
        desktop: boolean;
        documents: boolean;
        downloads: boolean;
        pictures: boolean;
        drivers: boolean;
        wifi: boolean;
      }
    ) => runPreInstallBackup(destFolder, options, (text, level) => emitLog('Pre-Backup', text, level))
  );
  ipcMain.handle('autoinstall:remoteIds', async () => getRemoteClientIds());
  ipcMain.handle('autoinstall:sendTelegram', async (_e, token: string, chatId: string, msg: string) =>
    sendRemoteInfoTelegram(token, chatId, msg, (text, level) => emitLog('Remote Handoff', text, level))
  );

  // Windows Update Manager & Deep Removal (OneDrive, Copilot, Edge)
  ipcMain.handle('winupd:status', async () => getWindowsUpdateStatus());
  ipcMain.handle('winupd:pause', async (_e, days: number) =>
    pauseWindowsUpdate(days, (text, level) => emitLog('Windows Update', text, level))
  );
  ipcMain.handle('winupd:uninstallKb', async (_e, kbId: string) =>
    uninstallKbHotfix(kbId, (text, level) => emitLog('KB Hotfix', text, level))
  );
  ipcMain.handle('winupd:removeOneDrive', async () =>
    removeOneDriveCompletely((text, level) => emitLog('Deep Removal', text, level))
  );
  ipcMain.handle('winupd:toggleCopilot', async (_e, disable: boolean) =>
    toggleCopilotAndRecall(disable, (text, level) => emitLog('Deep Removal', text, level))
  );
  ipcMain.handle('winupd:debloatEdge', async (_e, optimize: boolean) =>
    debloatEdgeBackground(optimize, (text, level) => emitLog('Deep Removal', text, level))
  );

  // Auto-Updater
  ipcMain.handle('updater:info', async () => getUpdateState());
  ipcMain.handle('updater:check', async () => checkForAppUpdates(() => mainWindow, emitLog));
  ipcMain.handle('updater:install', async () => installDownloadedUpdate());
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createTray();
  createWindow();
  initAutoUpdater(() => mainWindow, emitLog);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) app.quit();
});
