import { contextBridge, ipcRenderer } from 'electron';
import type {
  ActionResult,
  AdbDeviceInfo,
  AppCatalogItem,
  AppxItem,
  BitLockerVolumeInfo,
  CleanupCategory,
  DiskAnalyzerItem,
  DnsPresetId,
  LanHost,
  LanShareStatus,
  LogMessage,
  OdtConfigOptions,
  PresetId,
  PrinterInfo,
  RepairTaskInfo,
  SmartDiskInfo,
  StartupItem,
  SystemInfo,
  TweakItem,
  UnattendOptions,
  UsbDriveInfo,
  VnCharset,
  WifiProfileInfo,
  WimEditionInfo,
} from './shared-types';

const api = {
  system: {
    getInfo: (): Promise<SystemInfo> => ipcRenderer.invoke('system:getInfo'),
    isAdmin: (): Promise<boolean> => ipcRenderer.invoke('system:isAdmin'),
    copyText: (text: string): Promise<boolean> => ipcRenderer.invoke('system:copyText', text),
    openExternal: (url: string): Promise<void> => ipcRenderer.invoke('system:openExternal', url),
  },
  apps: {
    getCatalog: (): Promise<AppCatalogItem[]> => ipcRenderer.invoke('apps:catalog'),
    checkWinget: (): Promise<{ available: boolean; version: string }> =>
      ipcRenderer.invoke('apps:checkWinget'),
    getInstalled: (): Promise<string[]> => ipcRenderer.invoke('apps:installed'),
    install: (wingetIds: string[]): Promise<ActionResult> =>
      ipcRenderer.invoke('apps:install', wingetIds),
    upgradeAll: (): Promise<ActionResult> => ipcRenderer.invoke('apps:upgradeAll'),
  },
  tweaks: {
    list: (): Promise<TweakItem[]> => ipcRenderer.invoke('tweaks:list'),
    createRestorePoint: (): Promise<ActionResult> => ipcRenderer.invoke('tweaks:restorePoint'),
    apply: (ids: string[], mode: 'apply' | 'revert'): Promise<ActionResult> =>
      ipcRenderer.invoke('tweaks:apply', ids, mode),
    applyPreset: (preset: PresetId): Promise<ActionResult> =>
      ipcRenderer.invoke('tweaks:preset', preset),
  },
  repair: {
    getTasks: (): Promise<RepairTaskInfo[]> => ipcRenderer.invoke('repair:tasks'),
    runTask: (taskId: string): Promise<ActionResult> => ipcRenderer.invoke('repair:run', taskId),
    listPrinters: (): Promise<PrinterInfo[]> => ipcRenderer.invoke('repair:printers'),
    scanLan: (): Promise<LanHost[]> => ipcRenderer.invoke('repair:scanLan'),
    connectPrinter: (uncPath: string): Promise<ActionResult> =>
      ipcRenderer.invoke('repair:connectPrinter', uncPath),
  },
  cleaner: {
    scan: (): Promise<CleanupCategory[]> => ipcRenderer.invoke('cleaner:scan'),
    run: (ids: string[]): Promise<ActionResult> => ipcRenderer.invoke('cleaner:run', ids),
    analyzeDisk: (targetPath: string): Promise<DiskAnalyzerItem[]> =>
      ipcRenderer.invoke('cleaner:analyzeDisk', targetPath),
    openPath: (targetPath: string): Promise<void> =>
      ipcRenderer.invoke('cleaner:openPath', targetPath),
  },
  dialog: {
    pickFolder: (title?: string): Promise<string | null> =>
      ipcRenderer.invoke('dialog:pickFolder', title),
    pickDocx: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickDocx'),
    pickIso: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickIso'),
    pickAnyFile: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickAnyFile'),
  },
  office: {
    convertText: (text: string, from: VnCharset, to: VnCharset): Promise<string> =>
      ipcRenderer.invoke('office:convertText', text, from, to),
    convertClipboard: (from: VnCharset, to: VnCharset): Promise<ActionResult> =>
      ipcRenderer.invoke('office:convertClipboard', from, to),
    convertDocx: (
      inputPath: string,
      from: VnCharset,
      to: VnCharset
    ): Promise<ActionResult & { outputPath?: string }> =>
      ipcRenderer.invoke('office:convertDocx', inputPath, from, to),
    runOdt: (opts: OdtConfigOptions): Promise<ActionResult> =>
      ipcRenderer.invoke('office:runOdt', opts),
    fixSignIn: (): Promise<ActionResult> => ipcRenderer.invoke('office:fixSignIn'),
    checkLicense: (): Promise<ActionResult> => ipcRenderer.invoke('office:checkLicense'),
    createNd30: (targetDir: string): Promise<ActionResult & { filePath?: string }> =>
      ipcRenderer.invoke('office:createNd30', targetDir),
  },
  driver: {
    backup: (destFolder: string): Promise<ActionResult> =>
      ipcRenderer.invoke('driver:backup', destFolder),
    restore: (sourceFolder: string): Promise<ActionResult> =>
      ipcRenderer.invoke('driver:restore', sourceFolder),
    listBitLocker: (): Promise<BitLockerVolumeInfo[]> =>
      ipcRenderer.invoke('driver:listBitLocker'),
    disableBitLocker: (mountPoint: string): Promise<ActionResult> =>
      ipcRenderer.invoke('driver:disableBitLocker', mountPoint),
    getSmartHealth: (): Promise<SmartDiskInfo[]> => ipcRenderer.invoke('driver:smartHealth'),
    cleanShortcut: (driveLetter: string): Promise<ActionResult> =>
      ipcRenderer.invoke('driver:cleanShortcut', driveLetter),
  },
  install: {
    previewUnattend: (opts: UnattendOptions): Promise<string> =>
      ipcRenderer.invoke('install:previewUnattend', opts),
    saveUnattend: (
      folder: string,
      opts: UnattendOptions
    ): Promise<ActionResult & { filePath?: string }> =>
      ipcRenderer.invoke('install:saveUnattend', folder, opts),
    listUsb: (): Promise<UsbDriveInfo[]> => ipcRenderer.invoke('install:listUsb'),
    inspectIso: (
      isoPath: string
    ): Promise<{ ok: boolean; driveLetter?: string; editions: WimEditionInfo[]; message: string }> =>
      ipcRenderer.invoke('install:inspectIso', isoPath),
    launchSetup: (driveLetter: string, bypassTpm: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('install:launchSetup', driveLetter, bypassTpm),
    openIsoFolder: (driveLetter: string): Promise<void> =>
      ipcRenderer.invoke('install:openIsoFolder', driveLetter),
  },
  phone: {
    checkScrcpy: (): Promise<{ scrcpy: boolean; adb: boolean }> =>
      ipcRenderer.invoke('phone:checkScrcpy'),
    listAdbDevices: (): Promise<AdbDeviceInfo[]> => ipcRenderer.invoke('phone:adbDevices'),
    launchScrcpy: (options: {
      serial?: string;
      turnScreenOff?: boolean;
      maxFps?: number;
      alwaysOnTop?: boolean;
    }): Promise<ActionResult> => ipcRenderer.invoke('phone:launchScrcpy', options),
    connectWifi: (ip: string): Promise<ActionResult> =>
      ipcRenderer.invoke('phone:connectWifi', ip),
    getLanStatus: (): Promise<LanShareStatus> => ipcRenderer.invoke('phone:lanStatus'),
    startLanShare: (): Promise<LanShareStatus> => ipcRenderer.invoke('phone:lanStart'),
    stopLanShare: (): Promise<LanShareStatus> => ipcRenderer.invoke('phone:lanStop'),
    addSharedFile: (filePath: string): Promise<LanShareStatus> =>
      ipcRenderer.invoke('phone:lanAddFile', filePath),
    removeSharedFile: (id: string): Promise<LanShareStatus> =>
      ipcRenderer.invoke('phone:lanRemoveFile', id),
  },
  syspro: {
    getWifiProfiles: (): Promise<WifiProfileInfo[]> => ipcRenderer.invoke('syspro:wifi'),
    getCurrentDns: (): Promise<{ adapter: string; servers: string[] }> =>
      ipcRenderer.invoke('syspro:currentDns'),
    applyDns: (preset: DnsPresetId): Promise<ActionResult> =>
      ipcRenderer.invoke('syspro:applyDns', preset),
    listBloatware: (): Promise<AppxItem[]> => ipcRenderer.invoke('syspro:listBloat'),
    removeBloatware: (names: string[]): Promise<ActionResult> =>
      ipcRenderer.invoke('syspro:removeBloat', names),
    listStartup: (): Promise<StartupItem[]> => ipcRenderer.invoke('syspro:listStartup'),
    removeStartup: (name: string, scope: 'User' | 'Machine'): Promise<ActionResult> =>
      ipcRenderer.invoke('syspro:removeStartup', name, scope),
  },
  updater: {
    getInfo: (): Promise<{
      status: string;
      currentVersion: string;
      latestVersion: string;
      percent: number;
      message: string;
    }> => ipcRenderer.invoke('updater:info'),
    check: (): Promise<ActionResult> => ipcRenderer.invoke('updater:check'),
    installNow: (): Promise<boolean> => ipcRenderer.invoke('updater:install'),
    onState: (
      callback: (state: {
        status: string;
        currentVersion: string;
        latestVersion: string;
        percent: number;
        message: string;
      }) => void
    ) => {
      const listener = (_e: Electron.IpcRendererEvent, payload: any) => callback(payload);
      ipcRenderer.on('updater:state', listener);
      return () => {
        ipcRenderer.removeListener('updater:state', listener);
      };
    },
  },
  onLog: (callback: (log: LogMessage) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, msg: LogMessage) => callback(msg);
    ipcRenderer.on('app:log', listener);
    return () => {
      ipcRenderer.removeListener('app:log', listener);
    };
  },
};

contextBridge.exposeInMainWorld('winkit', api);

export type WinKitApi = typeof api;
