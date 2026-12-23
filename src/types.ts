import type { WinKitApi } from '../electron/preload';
export type {
  ActionResult,
  AdbDeviceInfo,
  AppCatalogItem,
  AppxItem,
  BitLockerVolumeInfo,
  CleanupCategory,
  DiskAnalyzerItem,
  DiskVolume,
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
