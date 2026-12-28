export interface DiskVolume {
  driveLetter: string;
  label: string;
  fileSystem: string;
  totalGB: number;
  freeGB: number;
  usedGB: number;
  usedPercent: number;
}

export interface SystemInfo {
  isAdmin: boolean;
  computerName: string;
  userName: string;
  manufacturer?: string;
  model?: string;
  osName: string;
  osVersion: string;
  osBuild: string;
  architecture: string;
  installDate?: string;
  uptimeText?: string;
  cpuName: string;
  cpuCores: number;
  cpuThreads: number;
  cpuMaxClockMHz?: number;
  cpuLoadPercent: number;
  ramTotalGB: number;
  ramUsedGB: number;
  ramFreeGB: number;
  ramUsedPercent: number;
  ramSpeedMHz?: number;
  ramType?: string;
  ramSlotsUsed?: number;
  ramSlotsTotal?: number;
  gpuName: string;
  gpuVramGB?: number;
  gpuDriverVersion?: string;
  boardManufacturer: string;
  boardProduct: string;
  boardSerial: string;
  biosVersion: string;
  biosDate?: string;
  bootMode: 'UEFI' | 'Legacy' | 'Unknown';
  partitionStyle: string;
  tpmStatus: string;
  secureBootStatus: string;
  networkAdapter: string;
  ipAddress: string;
  macAddress: string;
  gateway?: string;
  dnsServers?: string[];
  volumes: DiskVolume[];
}

export interface LogMessage {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  source: string;
  text: string;
}

export interface AppCatalogItem {
  id: string;
  name: string;
  wingetId: string;
  category:
    | 'browser'
    | 'office'
    | 'utility'
    | 'media'
    | 'tech'
    | 'runtime'
    | 'comm';
  description: string;
  openSource: boolean;
  recommended?: boolean;
}

export type PresetId = 'basic' | 'office' | 'gaming';

export interface TweakItem {
  id: string;
  name: string;
  description: string;
  category: 'privacy' | 'performance' | 'ui' | 'services' | 'gaming';
  presets: PresetId[];
  requiresAdmin: boolean;
  risk: 'safe' | 'moderate';
}

export interface RepairTaskInfo {
  id: string;
  name: string;
  description: string;
  category: 'system' | 'network' | 'printer' | 'update';
  requiresAdmin: boolean;
  estimatedTime: string;
}

export interface PrinterInfo {
  name: string;
  driverName: string;
  portName: string;
  shared: boolean;
  shareName: string;
  status: string;
}

export interface LanHost {
  ip: string;
  hostname: string;
  mac?: string;
  vendor?: string;
  smbOpen: boolean;
  printerPortOpen: boolean;
  responseMs: number;
}

export interface CleanupCategory {
  id: string;
  name: string;
  description: string;
  pathHint: string;
  sizeBytes: number;
  fileCount: number;
  requiresAdmin: boolean;
}

export interface DiskAnalyzerItem {
  name: string;
  fullPath: string;
  isDirectory: boolean;
  sizeBytes: number;
  percent: number;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  details?: string;
}

export type VnCharset = 'unicode' | 'tcvn3' | 'vni';

export interface OdtConfigOptions {
  productId:
    | 'ProPlus2024Volume'
    | 'ProPlus2021Volume'
    | 'ProPlus2019Volume'
    | 'ProPlus2016Volume'
    | 'O365ProPlusRetail'
    | 'VisioPro2021Volume'
    | 'ProjectPro2021Volume';
  arch: '64' | '32';
  language: 'vi-VN' | 'en-US';
  apps: string[];
  mode: 'install' | 'download';
  detached?: boolean;
  targetDir?: string;
}

export interface BitLockerVolumeInfo {
  mountPoint: string;
  volumeStatus: string;
  protectionStatus: string;
  encryptionPercentage: number;
}

export interface SmartDiskInfo {
  friendlyName: string;
  mediaType: string;
  busType: string;
  sizeGB: number;
  healthStatus: string;
  temperatureC: number | null;
  wearPercent: number | null;
  powerOnHours: number | null;
  readErrors: number | null;
  writeErrors: number | null;
}

export interface UnattendOptions {
  username: string;
  password: string;
  computerName: string;
  timeZone: string;
  vietnameseLocale: boolean;
  bypassWin11Checks: boolean;
  bypassNro: boolean;
  disableBitLockerAuto: boolean;
}

export interface UsbDriveInfo {
  diskNumber: number;
  friendlyName: string;
  sizeGB: number;
  partitionStyle: string;
  driveLetters: string;
}

export interface WimEditionInfo {
  index: number;
  name: string;
  sizeGB: number;
}

export interface AdbDeviceInfo {
  serial: string;
  state: string;
  model: string;
}

export interface LanShareStatus {
  running: boolean;
  url: string;
  qrDataUrl: string;
  receiveDir: string;
  sharedFiles: { id: string; name: string; size: number }[];
}

export interface WifiProfileInfo {
  ssid: string;
  password: string;
  authentication: string;
}

export type DnsPresetId = 'dhcp' | 'cloudflare' | 'google' | 'adguard' | 'quad9' | 'opendns';

export interface AppxItem {
  name: string;
  packageFullName: string;
  version: string;
}

export interface StartupItem {
  name: string;
  command: string;
  scope: 'User' | 'Machine' | 'RunOnceUser' | 'RunOnceMachine' | 'FolderUser' | 'FolderMachine';
  locationLabel?: string;
}

export interface InstalledProgram {
  id: string;
  name: string;
  version: string;
  publisher: string;
  installDate: string;
  sizeMB: number;
  uninstallString: string;
  quietUninstallString: string;
  arch: '64-bit' | '32-bit' | 'User';
}

export interface BatteryHealthInfo {
  present: boolean;
  status: string;
  acOnline: boolean;
  chargePercent: number;
  designCapacityMWh: number | null;
  fullChargeCapacityMWh: number | null;
  wearPercent: number | null;
  voltageMv: number | null;
  cycleCount: number | null;
}

export interface NetworkAdapterInfo {
  name: string;
  description: string;
  status: string;
  mac: string;
  dhcpEnabled: boolean;
  ip: string;
  prefixLength: number;
  subnetMask: string;
  gateway: string;
  dns: string[];
}

export interface FirewallProfileStatus {
  name: 'Domain' | 'Private' | 'Public';
  enabled: boolean;
}

export interface SmbShareInfo {
  name: string;
  path: string;
  description: string;
}

export interface SmbSessionInfo {
  clientComputerName: string;
  clientUserName: string;
  numOpens: number;
}

export interface ServerStatusInfo {
  rdpEnabled: boolean;
  nlaEnabled: boolean;
  shares: SmbShareInfo[];
  sessions: SmbSessionInfo[];
  services: { name: string; displayName: string; status: string }[];
}

export interface PowerEventLogEntry {
  time: string;
  eventId: number;
  type: 'normal' | 'unexpected' | 'crash';
  user: string;
  message: string;
}

export interface HostsEntry {
  id: string;
  ip: string;
  domain: string;
  comment: string;
  enabled: boolean;
}

export interface SendToItem {
  name: string;
  filePath: string;
  targetPath: string;
}

export interface DesktopIconsState {
  thisPc: boolean;
  userFiles: boolean;
  network: boolean;
  recycleBin: boolean;
  controlPanel: boolean;
}

export interface BcdEntry {
  identifier: string;
  description: string;
  device: string;
  isDefault: boolean;
}

export interface WindowsServiceInfo {
  name: string;
  displayName: string;
  status: string;
  startType: string;
}

export interface BrowserProfileStatus {
  id: 'chrome' | 'edge' | 'coccoc' | 'brave' | 'firefox';
  name: string;
  installed: boolean;
  profilePath: string;
  hasBookmarks: boolean;
  hasHistory: boolean;
  hasPasswords: boolean;
}

export interface CrackScanItem {
  category: 'Task' | 'Service' | 'File' | 'Registry';
  name: string;
  location: string;
  risk: string;
}

export interface SecurityExpertStatus {
  smbv1Disabled: boolean;
  wshBlocked: boolean;
  uacEnabled: boolean;
  smartScreenEnabled: boolean;
  sysMainRunning: boolean;
  wSearchRunning: boolean;
  devModeEnabled: boolean;
  testSigningEnabled: boolean;
  fastStartupEnabled: boolean;
}

export interface LaptopPowerConfig {
  screenAcMin: number;
  screenDcMin: number;
  sleepAcMin: number;
  sleepDcMin: number;
  batterySaverPct: number;
  fastStartup: boolean;
}

export interface TechProfileConfig {
  name: string;
  createdAt: string;
  tweakIds: string[];
  security: {
    disableSmbv1: boolean;
    blockWsh: boolean;
    blockPublicPorts: boolean;
    hardenEdge: boolean;
    hardenChrome: boolean;
    hardenFirefox: boolean;
  };
  expert: {
    disableSysMain: boolean;
    disableWSearch: boolean;
    disableFastStartup: boolean;
  };
}

export interface WinPeEnvInfo {
  hasAdk: boolean;
  oscdimgPath: string;
  winpeWimPath: string;
  winreWimPath: string;
  hasQemu: boolean;
  qemuPath: string;
}

export interface WinPeBuildOptions {
  outputIsoPath: string;
  arch: 'x64' | 'x86';
  ramDiskMB: number;
  injectHostDrivers: boolean;
  wallpaperPath?: string;
  logoPath?: string;
  brandTitle: string;
  extraAppsDir?: string;
  enabledTools: string[];
}

export interface LocalUserInfo {
  name: string;
  fullName: string;
  enabled: boolean;
  isAdmin: boolean;
  lastLogon: string;
  description: string;
}

export interface WindowsLangInfo {
  currentUiLang: string;
  systemLocale: string;
  installedLangs: string[];
}

export interface DiskPartitionItem {
  partitionNumber: number;
  driveLetter: string;
  label: string;
  fileSystem: string;
  sizeGB: number;
  freeGB: number;
  type: 'efi' | 'windows' | 'data' | 'usb' | 'recovery';
  isSystem: boolean;
}

export interface PhysicalDiskMapItem {
  diskNumber: number;
  friendlyName: string;
  busType: string;
  partitionStyle: string;
  sizeGB: number;
  partitions: DiskPartitionItem[];
}

export interface IrstCheckInfo {
  needed: boolean;
  reason: string;
  controllerName: string;
}

export interface AutoInstallConfig {
  mode: 'deploy-partition' | 'export-usb-oem' | 'apply-current-pc';
  isoPath?: string;
  editionIndex?: number;
  targetDrive?: string;
  exportDir?: string;
  irstDriverDir?: string;
  customXmlPath?: string;
  installOfficeOdt: boolean;
  wingetIds: string[];
  enableDotNet35: boolean;
  customInstallers: string[];
  removeBloatware: string[];
  postTweaks: string[];
  username: string;
  computerName: string;
}

export interface RemoteClientIds {
  hostname: string;
  ip: string;
  anydeskId: string;
  ultraviewerId: string;
  rustdeskId: string;
  teamviewerId: string;
}

export interface AndroidDeviceDetail {
  mode: 'adb' | 'fastboot' | 'none';
  serial: string;
  brand: string;
  model: string;
  codename: string;
  board: string;
  socPlatform: string;
  androidVersion: string;
  sdkLevel: string;
  securityPatch: string;
  firmwareVersion: string;
  bootloaderState: string;
  batteryLevel: string;
  deviceToken: string;
  rawOutput: string;
}

export interface AndroidPackageItem {
  packageName: string;
  isThirdParty: boolean;
}

export interface KbHotfixItem {
  hotFixId: string;
  description: string;
  installedOn: string;
}

export interface WindowsUpdateStatus {
  serviceStatus: string;
  startType: string;
  pausedUntil: string;
  hotfixes: KbHotfixItem[];
}









