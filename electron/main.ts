import { app, BrowserWindow, ipcMain, clipboard, shell, dialog } from 'electron';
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
  launchScrcpy,
  listAdbDevices,
  removeSharedFile,
  startLanShareServer,
  stopLanShareServer,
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
  checkForAppUpdates,
  getUpdateState,
  initAutoUpdater,
  installDownloadedUpdate,
} from './services/updater';
import { DnsPresetId, OdtConfigOptions, PresetId, UnattendOptions, VnCharset } from './shared-types';

let mainWindow: BrowserWindow | null = null;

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

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 1024,
    minHeight: 680,
    title: 'ICTC WinKit — Bộ Công Cụ Kỹ Thuật Viên All-in-One',
    icon: path.join(__dirname, '../build/icon.png'),
    backgroundColor: '#f8fafc',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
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
  ipcMain.handle('repair:connectPrinter', async (_e, uncPath: string) =>
    connectLanPrinter(uncPath, (text, level) => emitLog('Máy In', text, level))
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

  // Phase 2: Office & Vietnamese Font Converter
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

  // Phase 2: Driver, BitLocker, SMART & Shortcut Virus
  ipcMain.handle('driver:backup', async (_e, destFolder: string) =>
    backupDrivers(destFolder, (text, level) => emitLog('Driver', text, level))
  );
  ipcMain.handle('driver:restore', async (_e, sourceFolder: string) =>
    restoreDrivers(sourceFolder, (text, level) => emitLog('Driver', text, level))
  );
  ipcMain.handle('driver:listBitLocker', async () => listBitLockerVolumes());
  ipcMain.handle('driver:disableBitLocker', async (_e, mountPoint: string) =>
    disableBitLocker(mountPoint, (text, level) => emitLog('BitLocker', text, level))
  );
  ipcMain.handle('driver:smartHealth', async () => getSmartDiskHealth());
  ipcMain.handle('driver:cleanShortcut', async (_e, driveLetter: string) =>
    cleanShortcutVirus(driveLetter, (text, level) => emitLog('Diệt Shortcut', text, level))
  );

  // Dialogs Phase 3
  ipcMain.handle('dialog:pickIso', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn file ISO Windows (.iso)',
      filters: [{ name: 'ISO Image', extensions: ['iso'] }],
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0];
  });
  ipcMain.handle('dialog:pickAnyFile', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Chọn tệp để chia sẻ qua QR LAN',
      properties: ['openFile'],
    });
    return res.canceled ? null : res.filePaths[0];
  });

  // Phase 3: Windows Install, Unattend & USB Boot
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

  // Phase 3: Phone Link (Scrcpy & QR LAN Share)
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

  // OSS Pro Utilities (Wi-Fi, DNS, Bloatware, Startup)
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

  // Auto-Updater
  ipcMain.handle('updater:info', async () => getUpdateState());
  ipcMain.handle('updater:check', async () => checkForAppUpdates(() => mainWindow, emitLog));
  ipcMain.handle('updater:install', async () => installDownloadedUpdate());
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();
  initAutoUpdater(() => mainWindow, emitLog);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
