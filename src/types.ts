import type { WinKitApi } from '../electron/preload';
export type {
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
  DiskPartitionItem,
  DiskVolume,
  DnsPresetId,
  FirewallProfileStatus,
  HostsEntry,
  InstalledProgram,
  IrstCheckInfo,
  KbHotfixItem,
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
  SmbSessionInfo,
  SmbShareInfo,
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
} from '../electron/shared-types';

declare global {
  interface Window {
    winkit: WinKitApi;
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, i);
  return `${val >= 100 ? Math.round(val) : val.toFixed(1)} ${units[i]}`;
}
