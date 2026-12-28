import { contextBridge, ipcRenderer } from 'electron';
import type {
  ActionResult,
  AdbDeviceInfo,
  AndroidDeviceDetail,
  AndroidPackageItem,
  AppCatalogItem,
  AppxItem,
  AutoInstallConfig,
  BatteryHealthInfo,
  BcdEntry,
  BitLockerVolumeInfo,
  BrowserProfileStatus,
  CleanupCategory,
  CrackScanItem,
  DesktopIconsState,
  DiskAnalyzerItem,
  DnsPresetId,
  FirewallProfileStatus,
  HostsEntry,
  InstalledProgram,
  IrstCheckInfo,
  LanHost,
  LanShareStatus,
  LaptopPowerConfig,
  LocalUserInfo,
  LogMessage,
  NetworkAdapterInfo,
  OdtConfigOptions,
  PhysicalDiskMapItem,
  PowerEventLogEntry,
  PresetId,
  PrinterInfo,
  RemoteClientIds,
  RepairTaskInfo,
  SecurityExpertStatus,
  SendToItem,
  ServerStatusInfo,
  SmartDiskInfo,
  StartupItem,
  SystemInfo,
  TechProfileConfig,
  TweakItem,
  UnattendOptions,
  UsbDriveInfo,
  VnCharset,
  WifiProfileInfo,
  WimEditionInfo,
  WindowsLangInfo,
  WindowsServiceInfo,
  WindowsUpdateStatus,
  WinPeBuildOptions,
  WinPeEnvInfo,
} from './shared-types';

const api = {
  app: {
    getAutoStart: (): Promise<boolean> => ipcRenderer.invoke('app:getAutoStart'),
    setAutoStart: (enable: boolean): Promise<boolean> => ipcRenderer.invoke('app:setAutoStart', enable),
    setZoom: (factor: number): Promise<number> => ipcRenderer.invoke('app:setZoom', factor),
    setMinimizeToTray: (enable: boolean): Promise<boolean> =>
      ipcRenderer.invoke('app:setMinimizeToTray', enable),
    quit: (): Promise<void> => ipcRenderer.invoke('app:quit'),
    saveTextFile: (defaultName: string, content: string): Promise<ActionResult> =>
      ipcRenderer.invoke('app:saveTextFile', defaultName, content),
    captureScreen: (): Promise<string | null> => ipcRenderer.invoke('utils:captureScreen'),
  },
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
    pingHost: (ip: string): Promise<{ ok: boolean; latencyMs: number; message: string }> =>
      ipcRenderer.invoke('repair:pingHost', ip),
    connectPrinter: (uncPath: string): Promise<ActionResult> =>
      ipcRenderer.invoke('repair:connectPrinter', uncPath),
    fixCanon2900: (): Promise<ActionResult> => ipcRenderer.invoke('repair:fixCanon2900'),
    addCredential: (host: string, user: string, pass: string): Promise<ActionResult> =>
      ipcRenderer.invoke('repair:addCredential', host, user, pass),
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
    pickZip: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickZip'),
    pickAnyFile: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickAnyFile'),
    pickImage: (): Promise<{ path: string; dataUrl: string } | null> =>
      ipcRenderer.invoke('dialog:pickImage'),
    pickWim: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickWim'),
    saveFile: (title: string, defaultName: string, ext: string): Promise<string | null> =>
      ipcRenderer.invoke('dialog:saveFile', title, defaultName, ext),
    pickInstallers: (): Promise<string[]> => ipcRenderer.invoke('dialog:pickInstallers'),
    pickXml: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickXml'),
    pickApks: (): Promise<string[]> => ipcRenderer.invoke('dialog:pickApks'),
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
    backup: (destFolder: string, essentialOnly = false): Promise<ActionResult> =>
      ipcRenderer.invoke('driver:backup', destFolder, essentialOnly),
    restore: (sourceFolder: string): Promise<ActionResult> =>
      ipcRenderer.invoke('driver:restore', sourceFolder),
    listBitLocker: (): Promise<BitLockerVolumeInfo[]> =>
      ipcRenderer.invoke('driver:listBitLocker'),
    disableBitLocker: (mountPoint: string): Promise<ActionResult> =>
      ipcRenderer.invoke('driver:disableBitLocker', mountPoint),
    getBitLockerKey: (
      mountPoint: string
    ): Promise<{ ok: boolean; recoveryKey: string; message: string }> =>
      ipcRenderer.invoke('driver:bitlockerKey', mountPoint),
    decryptEfs: (folder: string): Promise<ActionResult> =>
      ipcRenderer.invoke('driver:decryptEfs', folder),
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
    checkScrcpy: (): Promise<{ scrcpy: boolean; adb: boolean; fastboot: boolean }> =>
      ipcRenderer.invoke('phone:checkScrcpy'),
    listAdbDevices: (): Promise<AdbDeviceInfo[]> => ipcRenderer.invoke('phone:adbDevices'),
    inspectDevice: (preferFastboot: boolean, serial?: string): Promise<AndroidDeviceDetail> =>
      ipcRenderer.invoke('phone:inspectDevice', preferFastboot, serial),
    reboot: (
      mode: 'system' | 'recovery' | 'bootloader' | 'fastbootd',
      serial?: string
    ): Promise<ActionResult> => ipcRenderer.invoke('phone:reboot', mode, serial),
    installApks: (apkPaths: string[], serial?: string): Promise<ActionResult> =>
      ipcRenderer.invoke('phone:installApks', apkPaths, serial),
    listPackages: (thirdPartyOnly: boolean, serial?: string): Promise<AndroidPackageItem[]> =>
      ipcRenderer.invoke('phone:listPackages', thirdPartyOnly, serial),
    uninstallPackage: (pkg: string, serial?: string): Promise<ActionResult> =>
      ipcRenderer.invoke('phone:uninstallPackage', pkg, serial),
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
  sysadmin: {
    listAllStartup: (): Promise<StartupItem[]> => ipcRenderer.invoke('sysadmin:listAllStartup'),
    addStartup: (name: string, command: string, scope: 'User' | 'Machine'): Promise<ActionResult> =>
      ipcRenderer.invoke('sysadmin:addStartup', name, command, scope),
    removeStartupAny: (name: string, scope: StartupItem['scope'], command: string): Promise<ActionResult> =>
      ipcRenderer.invoke('sysadmin:removeStartupAny', name, scope, command),
    runStartupNow: (command: string): Promise<ActionResult> =>
      ipcRenderer.invoke('sysadmin:runStartupNow', command),
    listPrograms: (): Promise<InstalledProgram[]> => ipcRenderer.invoke('sysadmin:listPrograms'),
    uninstallProgram: (program: InstalledProgram, silent: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('sysadmin:uninstallProgram', program, silent),
    getBatteryHealth: (): Promise<BatteryHealthInfo> => ipcRenderer.invoke('sysadmin:batteryHealth'),
  },
  net: {
    listAdapters: (): Promise<NetworkAdapterInfo[]> => ipcRenderer.invoke('net:listAdapters'),
    setDhcp: (adapterName: string): Promise<ActionResult> =>
      ipcRenderer.invoke('net:setDhcp', adapterName),
    setStaticIp: (opts: {
      adapterName: string;
      ip: string;
      subnetMask: string;
      gateway: string;
      dns1?: string;
      dns2?: string;
    }): Promise<ActionResult> => ipcRenderer.invoke('net:setStaticIp', opts),
    getFirewallStatus: (): Promise<FirewallProfileStatus[]> =>
      ipcRenderer.invoke('net:firewallStatus'),
    setFirewall: (profile: 'Domain' | 'Private' | 'Public', enabled: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('net:setFirewall', profile, enabled),
    openPort: (port: number, protocol: 'TCP' | 'UDP', ruleName: string): Promise<ActionResult> =>
      ipcRenderer.invoke('net:openPort', port, protocol, ruleName),
    resetFirewall: (): Promise<ActionResult> => ipcRenderer.invoke('net:resetFirewall'),
    getServerStatus: (): Promise<ServerStatusInfo> => ipcRenderer.invoke('net:serverStatus'),
    setRdp: (enableRdp: boolean, enableNla: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('net:setRdp', enableRdp, enableNla),
  },
  utils: {
    schedulePower: (
      action: 'shutdown' | 'restart' | 'sleep' | 'hibernate',
      delaySeconds: number
    ): Promise<ActionResult> => ipcRenderer.invoke('utils:schedulePower', action, delaySeconds),
    cancelShutdown: (): Promise<ActionResult> => ipcRenderer.invoke('utils:cancelShutdown'),
    getPowerEventLogs: (): Promise<PowerEventLogEntry[]> => ipcRenderer.invoke('utils:powerEventLogs'),
    exportPowerExcel: (
      entries: PowerEventLogEntry[],
      destFolder: string,
      techName: string
    ): Promise<ActionResult & { filePath?: string }> =>
      ipcRenderer.invoke('utils:exportPowerExcel', entries, destFolder, techName),
    readHosts: (): Promise<HostsEntry[]> => ipcRenderer.invoke('utils:readHosts'),
    saveHosts: (entries: HostsEntry[]): Promise<ActionResult> =>
      ipcRenderer.invoke('utils:saveHosts', entries),
    resetHosts: (): Promise<ActionResult> => ipcRenderer.invoke('utils:resetHosts'),
    listSendTo: (): Promise<SendToItem[]> => ipcRenderer.invoke('utils:listSendTo'),
    addSendTo: (name: string, targetPath: string): Promise<ActionResult> =>
      ipcRenderer.invoke('utils:addSendTo', name, targetPath),
    removeSendTo: (filePath: string): Promise<ActionResult> =>
      ipcRenderer.invoke('utils:removeSendTo', filePath),
    getDesktopIcons: (): Promise<DesktopIconsState> => ipcRenderer.invoke('utils:getDesktopIcons'),
    setDesktopIcon: (key: keyof DesktopIconsState, show: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('utils:setDesktopIcon', key, show),
    syncNtp: (ntpServer: string, setVietnamTz: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('utils:syncNtp', ntpServer, setVietnamTz),
    listBcd: (): Promise<{ timeout: number; entries: BcdEntry[] }> =>
      ipcRenderer.invoke('utils:listBcd'),
    setBcdTimeout: (seconds: number): Promise<ActionResult> =>
      ipcRenderer.invoke('utils:setBcdTimeout', seconds),
    toggleSafeBoot: (enable: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('utils:toggleSafeBoot', enable),
    openMsConfig: (): Promise<void> => ipcRenderer.invoke('utils:openMsConfig'),
    listServices: (): Promise<WindowsServiceInfo[]> => ipcRenderer.invoke('utils:listServices'),
    controlService: (
      name: string,
      action: 'start' | 'stop' | 'restart' | 'Automatic' | 'Manual' | 'Disabled'
    ): Promise<ActionResult> => ipcRenderer.invoke('utils:controlService', name, action),
  },
  backup: {
    listBrowsers: (): Promise<BrowserProfileStatus[]> => ipcRenderer.invoke('backup:listBrowsers'),
    backupBrowsers: (
      browserIds: BrowserProfileStatus['id'][],
      items: { bookmarks: boolean; history: boolean; passwords: boolean },
      destFolder: string
    ): Promise<ActionResult & { zipPath?: string }> =>
      ipcRenderer.invoke('backup:backupBrowsers', browserIds, items, destFolder),
    restoreBrowsers: (zipPath: string): Promise<ActionResult> =>
      ipcRenderer.invoke('backup:restoreBrowsers', zipPath),
    activateKey: (productKey: string): Promise<ActionResult> =>
      ipcRenderer.invoke('license:activateKey', productKey),
    scanCrack: (): Promise<CrackScanItem[]> => ipcRenderer.invoke('license:scanCrack'),
    removeCrack: (): Promise<ActionResult> => ipcRenderer.invoke('license:removeCrack'),
  },
  sec: {
    getStatus: (): Promise<SecurityExpertStatus> => ipcRenderer.invoke('sec:status'),
    setSmbv1Disabled: (disable: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('sec:smbv1', disable),
    setBlockWsh: (block: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('sec:wsh', block),
    setBlockPublicPorts: (block: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('sec:publicPorts', block),
    hardenBrowser: (browser: 'edge' | 'chrome' | 'firefox', enable: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('sec:hardenBrowser', browser, enable),
    setExpertToggle: (
      id: 'uac' | 'smartscreen' | 'sysmain' | 'wsearch' | 'devmode' | 'testsigning',
      enable: boolean
    ): Promise<ActionResult> => ipcRenderer.invoke('sec:expertToggle', id, enable),
    launchTool: (toolKey: string): Promise<ActionResult> =>
      ipcRenderer.invoke('sec:launchTool', toolKey),
    setContextMenuHidden: (itemId: string, hide: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('sec:contextMenu', itemId, hide),
    applyLaptopPower: (cfg: LaptopPowerConfig): Promise<ActionResult> =>
      ipcRenderer.invoke('sec:laptopPower', cfg),
    exportProfileJson: (profile: TechProfileConfig): Promise<ActionResult> =>
      ipcRenderer.invoke('profile:exportJson', profile),
    importProfileJson: (): Promise<TechProfileConfig | null> =>
      ipcRenderer.invoke('profile:importJson'),
  },
  winpe: {
    checkEnv: (): Promise<WinPeEnvInfo> => ipcRenderer.invoke('winpe:checkEnv'),
    buildIso: (opts: WinPeBuildOptions): Promise<ActionResult & { outputPath?: string }> =>
      ipcRenderer.invoke('winpe:buildIso', opts),
    testIso: (isoPath: string): Promise<ActionResult> => ipcRenderer.invoke('winpe:testIso', isoPath),
    createUsb: (diskNumber: number, isoPath: string, label: string): Promise<ActionResult> =>
      ipcRenderer.invoke('winpe:createUsb', diskNumber, isoPath, label),
    buildCustomWinIso: (sourceIso: string, outputIso: string, unattendXml: string): Promise<ActionResult> =>
      ipcRenderer.invoke('winpe:buildCustomWinIso', sourceIso, outputIso, unattendXml),
  },
  osdeploy: {
    captureWim: (
      srcDrive: string,
      destWim: string,
      name: string,
      compress: 'max' | 'fast'
    ): Promise<ActionResult> => ipcRenderer.invoke('osdeploy:captureWim', srcDrive, destWim, name, compress),
    applyWim: (
      wimPath: string,
      index: number,
      targetDrive: string,
      writeBoot: boolean
    ): Promise<ActionResult> => ipcRenderer.invoke('osdeploy:applyWim', wimPath, index, targetDrive, writeBoot),
    runSysprep: (mode: 'oobe-shutdown' | 'oobe-reboot' | 'audit'): Promise<ActionResult> =>
      ipcRenderer.invoke('osdeploy:sysprep', mode),
    getLang: (): Promise<WindowsLangInfo> => ipcRenderer.invoke('osdeploy:getLang'),
    setLang: (langTag: string): Promise<ActionResult> => ipcRenderer.invoke('osdeploy:setLang', langTag),
    listUsers: (): Promise<LocalUserInfo[]> => ipcRenderer.invoke('osdeploy:listUsers'),
    createUser: (u: string, p: string, isAdmin: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('osdeploy:createUser', u, p, isAdmin),
    manageUser: (
      u: string,
      action: 'enable' | 'disable' | 'grant-admin' | 'revoke-admin' | 'delete' | 'reset-pass',
      newPass: string
    ): Promise<ActionResult> => ipcRenderer.invoke('osdeploy:manageUser', u, action, newPass),
    setAutoLogin: (u: string, p: string, enable: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('osdeploy:autoLogin', u, p, enable),
    exportApps: (destFile: string): Promise<ActionResult> =>
      ipcRenderer.invoke('osdeploy:exportApps', destFile),
    importApps: (jsonFile: string): Promise<ActionResult> =>
      ipcRenderer.invoke('osdeploy:importApps', jsonFile),
  },
  autoinstall: {
    getDiskMap: (): Promise<PhysicalDiskMapItem[]> => ipcRenderer.invoke('autoinstall:diskMap'),
    checkIrst: (): Promise<IrstCheckInfo> => ipcRenderer.invoke('autoinstall:checkIrst'),
    run: (cfg: AutoInstallConfig): Promise<ActionResult> =>
      ipcRenderer.invoke('autoinstall:run', cfg),
    runPreBackup: (
      destFolder: string,
      options: {
        desktop: boolean;
        documents: boolean;
        downloads: boolean;
        pictures: boolean;
        drivers: boolean;
        wifi: boolean;
      }
    ): Promise<ActionResult> => ipcRenderer.invoke('autoinstall:preBackup', destFolder, options),
    getRemoteIds: (): Promise<RemoteClientIds> => ipcRenderer.invoke('autoinstall:remoteIds'),
    sendTelegram: (token: string, chatId: string, msg: string): Promise<ActionResult> =>
      ipcRenderer.invoke('autoinstall:sendTelegram', token, chatId, msg),
  },
  winupd: {
    getStatus: (): Promise<WindowsUpdateStatus> => ipcRenderer.invoke('winupd:status'),
    pause: (days: number): Promise<ActionResult> => ipcRenderer.invoke('winupd:pause', days),
    uninstallKb: (kbId: string): Promise<ActionResult> =>
      ipcRenderer.invoke('winupd:uninstallKb', kbId),
    removeOneDrive: (): Promise<ActionResult> => ipcRenderer.invoke('winupd:removeOneDrive'),
    toggleCopilot: (disable: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('winupd:toggleCopilot', disable),
    debloatEdge: (optimize: boolean): Promise<ActionResult> =>
      ipcRenderer.invoke('winupd:debloatEdge', optimize),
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
