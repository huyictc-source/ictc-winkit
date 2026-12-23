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
  osName: string;
  osVersion: string;
  osBuild: string;
  architecture: string;
  cpuName: string;
  cpuCores: number;
  cpuThreads: number;
  cpuLoadPercent: number;
  ramTotalGB: number;
  ramUsedGB: number;
  ramFreeGB: number;
  ramUsedPercent: number;
  gpuName: string;
  boardManufacturer: string;
  boardProduct: string;
  boardSerial: string;
  biosVersion: string;
  bootMode: 'UEFI' | 'Legacy' | 'Unknown';
  partitionStyle: string;
  tpmStatus: string;
  secureBootStatus: string;
  networkAdapter: string;
  ipAddress: string;
  macAddress: string;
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
  productId: 'ProPlus2024Volume' | 'ProPlus2021Volume' | 'O365ProPlusRetail';
  arch: '64' | '32';
  language: 'vi-VN' | 'en-US';
  apps: string[];
  mode: 'install' | 'download';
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

export type DnsPresetId = 'dhcp' | 'cloudflare' | 'google' | 'adguard' | 'quad9';

export interface AppxItem {
  name: string;
  packageFullName: string;
  version: string;
}

export interface StartupItem {
  name: string;
  command: string;
  scope: 'User' | 'Machine';
}



