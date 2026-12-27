import React, { useEffect, useMemo, useState } from 'react';
import {
  Smartphone,
  QrCode,
  Wifi,
  Play,
  Square,
  RefreshCw,
  Plus,
  Trash2,
  FolderOpen,
  Download,
  Cpu,
  KeyRound,
  Copy,
  RotateCcw,
  Package,
  Search,
} from 'lucide-react';
import {
  AdbDeviceInfo,
  AndroidDeviceDetail,
  AndroidPackageItem,
  formatBytes,
  LanShareStatus,
} from '../types';

interface PhoneLinkPageProps {
  onOpenLog: () => void;
}

export const PhoneLinkPage: React.FC<PhoneLinkPageProps> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<'inspect' | 'apk' | 'mirror'>('inspect');
  const [toolsReady, setToolsReady] = useState<{ scrcpy: boolean; adb: boolean; fastboot: boolean }>({
    scrcpy: false,
    adb: false,
    fastboot: false,
  });
  const [devices, setDevices] = useState<AdbDeviceInfo[]>([]);
  const [selectedSerial, setSelectedSerial] = useState<string>('');
  const [deviceDetail, setDeviceDetail] = useState<AndroidDeviceDetail | null>(null);

  // APK & Debloat
  const [packages, setPackages] = useState<AndroidPackageItem[]>([]);
  const [thirdPartyOnly, setThirdPartyOnly] = useState(true);
  const [pkgSearch, setPkgSearch] = useState('');

  // Mirror & QR LAN
  const [turnOffScreen, setTurnOffScreen] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [wifiIp, setWifiIp] = useState('');
  const [lanStatus, setLanStatus] = useState<LanShareStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const refreshPhoneState = async () => {
    const [avail, devs, lan] = await Promise.all([
      window.winkit.phone.checkScrcpy(),
      window.winkit.phone.listAdbDevices(),
      window.winkit.phone.getLanStatus(),
    ]);
    setToolsReady(avail);
    setDevices(devs);
    if (devs.length > 0 && !selectedSerial) setSelectedSerial(devs[0].serial);
    setLanStatus(lan);
  };

  useEffect(() => {
    refreshPhoneState();
  }, []);

  const handleInspectDevice = async (preferFastboot: boolean) => {
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const info = await window.winkit.phone.inspectDevice(
        preferFastboot,
        selectedSerial || undefined
      );
      setDeviceDetail(info);
      if (info.mode === 'none') {
        setStatusMsg(
          'Chưa phát hiện điện thoại Android. Hãy bật USB Debugging (chế độ ADB) hoặc đưa máy về Fastboot rồi thử lại.'
        );
      } else {
        setStatusMsg(
          `Đã đọc thành công (${info.mode.toUpperCase()}): Codename = ${info.codename || 'N/A'} | Token/Serial = ${info.deviceToken || 'N/A'}`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReboot = async (mode: 'system' | 'recovery' | 'bootloader' | 'fastbootd') => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.phone.reboot(mode, selectedSerial || undefined);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleInstallApks = async () => {
    const files = await window.winkit.dialog.pickApks();
    if (!files.length) return;
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.phone.installApks(files, selectedSerial || undefined);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLoadPackages = async (only3rd = thirdPartyOnly) => {
    setBusy(true);
    try {
      const list = await window.winkit.phone.listPackages(only3rd, selectedSerial || undefined);
      setPackages(list);
      setStatusMsg(`Tìm thấy ${list.length} gói ứng dụng trên thiết bị.`);
    } finally {
      setBusy(false);
    }
  };

  const handleUninstallPkg = async (pkg: string) => {
    if (!window.confirm(`Gỡ gói "${pkg}" khỏi thiết bị (User 0)?`)) return;
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.phone.uninstallPackage(pkg, selectedSerial || undefined);
      setStatusMsg(res.message);
      if (res.ok) setPackages((prev) => prev.filter((p) => p.packageName !== pkg));
    } finally {
      setBusy(false);
    }
  };

  const handleInstallPlatformTools = async () => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.apps.install(['Genymobile.scrcpy', 'Google.PlatformTools']);
      setStatusMsg(res.message);
      await refreshPhoneState();
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchScrcpy = async (serial?: string) => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.phone.launchScrcpy({
        serial,
        turnScreenOff: turnOffScreen,
        alwaysOnTop,
        maxFps: 60,
      });
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConnectWifi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wifiIp.trim()) return;
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.phone.connectWifi(wifiIp);
      setStatusMsg(res.message);
      await refreshPhoneState();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLanShare = async () => {
    setBusy(true);
    onOpenLog();
    try {
      const next = lanStatus?.running
        ? await window.winkit.phone.stopLanShare()
        : await window.winkit.phone.startLanShare();
      setLanStatus(next);
    } finally {
      setBusy(false);
    }
  };

  const filteredPackages = useMemo(() => {
    const q = pkgSearch.trim().toLowerCase();
    return packages.filter((p) => !q || p.packageName.toLowerCase().includes(q)).slice(0, 150);
  }, [packages, pkgSearch]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Liên Kết Điện Thoại · Đọc Tên Mã (Codename) & Device Token · ADB/Fastboot
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Đọc Tên mã thiết bị (Codename), Device Token (ADB/Fastboot), Bootloader status, Reboot 1-Click, cài APK hàng loạt, Debloat Android, Scrcpy 60 FPS & QR Share LAN.
          </p>
        </div>

        <div className="flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl flex-wrap">
          {[
            { id: 'inspect', label: 'Codename & Token', icon: <KeyRound className="w-3.5 h-3.5" /> },
            { id: 'apk', label: 'Cài APK & Debloat', icon: <Package className="w-3.5 h-3.5" /> },
            { id: 'mirror', label: 'Scrcpy & QR Share', icon: <Smartphone className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                subTab === t.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tool readiness bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-2 py-0.5 rounded font-semibold ${toolsReady.adb ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            ADB: {toolsReady.adb ? 'Sẵn sàng' : 'Chưa cài'}
          </span>
          <span className={`px-2 py-0.5 rounded font-semibold ${toolsReady.fastboot ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            Fastboot: {toolsReady.fastboot ? 'Sẵn sàng' : 'Chưa cài'}
          </span>
          <span className={`px-2 py-0.5 rounded font-semibold ${toolsReady.scrcpy ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            Scrcpy: {toolsReady.scrcpy ? 'Sẵn sàng' : 'Chưa cài'}
          </span>
          {devices.length > 0 && (
            <select
              value={selectedSerial}
              onChange={(e) => setSelectedSerial(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
            >
              {devices.map((d) => (
                <option key={d.serial} value={d.serial}>
                  {d.model} ({d.serial})
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="flex items-center gap-2">
          {(!toolsReady.adb || !toolsReady.fastboot || !toolsReady.scrcpy) && (
            <button
              onClick={handleInstallPlatformTools}
              disabled={busy}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#0052CC] text-white font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Cài ADB + Fastboot + Scrcpy
            </button>
          )}
          <button
            onClick={refreshPhoneState}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Làm mới
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs font-medium">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: CODENAME, DEVICE TOKEN & FASTBOOT/ADB */}
      {subTab === 'inspect' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleInspectDevice(false)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-bold disabled:opacity-50"
              >
                <Cpu className="w-4 h-4" /> Đọc Tên Mã & Thông Số (ADB / Auto)
              </button>
              <button
                onClick={() => handleInspectDevice(true)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
              >
                <KeyRound className="w-4 h-4" /> Đọc Device Token & Codename (Fastboot)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-semibold">Reboot:</span>
              {(
                [
                  ['system', 'System'],
                  ['recovery', 'Recovery'],
                  ['bootloader', 'Fastboot'],
                  ['fastbootd', 'Fastbootd'],
                ] as const
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  onClick={() => handleReboot(m)}
                  disabled={busy}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-semibold"
                >
                  <RotateCcw className="w-3 h-3" /> {lbl}
                </button>
              ))}
            </div>
          </div>

          {deviceDetail && deviceDetail.mode !== 'none' ? (
            <div className="space-y-4">
              {/* Highlighted Codename & Device Token Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-blue-50/70 dark:bg-blue-950/30 rounded-2xl border border-blue-200 dark:border-blue-800 p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase text-[#0052CC] dark:text-blue-400">
                      Tên Mã Thiết Bị (Device Codename)
                    </div>
                    <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-0.5 truncate">
                      {deviceDetail.codename || 'Không rõ'}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {deviceDetail.brand} {deviceDetail.model} · Board: {deviceDetail.board || '—'} · SoC: {deviceDetail.socPlatform || '—'}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      window.winkit.system.copyText(deviceDetail.codename);
                      setStatusMsg(`Đã sao chép tên mã thiết bị: ${deviceDetail.codename}`);
                    }}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0052CC] text-white text-xs font-semibold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Mã
                  </button>
                </div>

                <div className="bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                      Device Token / Serial Định Danh ({deviceDetail.mode.toUpperCase()})
                    </div>
                    <div className="text-sm font-extrabold font-mono text-slate-900 dark:text-white mt-1 break-all select-text">
                      {deviceDetail.deviceToken || deviceDetail.serial || 'Không có'}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Bootloader: <strong>{deviceDetail.bootloaderState || '—'}</strong>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      window.winkit.system.copyText(deviceDetail.deviceToken || deviceDetail.serial);
                      setStatusMsg('Đã sao chép Device Token vào Clipboard!');
                    }}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Token
                  </button>
                </div>
              </div>

              {/* Detail Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {[
                  ['Serial Number', deviceDetail.serial || '—'],
                  ['Android / SDK', `${deviceDetail.androidVersion || '—'} (SDK ${deviceDetail.sdkLevel || '—'})`],
                  ['Bản vá bảo mật', deviceDetail.securityPatch || '—'],
                  ['Firmware / Pin', `${deviceDetail.firmwareVersion || '—'} ${deviceDetail.batteryLevel ? `· Pin ${deviceDetail.batteryLevel}` : ''}`],
                ].map(([lbl, val]) => (
                  <div key={lbl} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                    <div className="text-[10px] uppercase font-bold text-slate-400">{lbl}</div>
                    <div className="font-mono font-semibold mt-0.5 truncate" title={val}>
                      {val}
                    </div>
                  </div>
                ))}
              </div>

              {/* Raw Diagnostic Output */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">Dữ liệu thô ADB / Fastboot (getvar / oem token)</span>
                  <button
                    onClick={() => {
                      window.winkit.system.copyText(deviceDetail.rawOutput);
                      setStatusMsg('Đã sao chép toàn bộ log thiết bị!');
                    }}
                    className="text-[#0052CC] font-semibold hover:underline"
                  >
                    Copy toàn bộ
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-56 select-text">
                  {deviceDetail.rawOutput}
                </pre>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
              Cắm cáp USB điện thoại Android (bật <strong>USB Debugging</strong> để đọc qua ADB, hoặc vào <strong>Fastboot Mode</strong> để đọc <strong>Token / Unlock Data / Codename</strong>), sau đó bấm nút phía trên.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BATCH APK INSTALL & ANDROID DEBLOAT */}
      {subTab === 'apk' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-sm">Cài Đặt Tệp .APK Hàng Loạt Qua ADB</div>
              <p className="text-xs text-slate-500">Chọn 1 hoặc nhiều tệp `.apk` trên máy tính để cài thẳng sang điện thoại Android.</p>
            </div>
            <button
              onClick={handleInstallApks}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-bold disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> Chọn & Cài tệp .APK
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 justify-between">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={pkgSearch}
                  onChange={(e) => setPkgSearch(e.target.value)}
                  placeholder="Tìm tên gói ứng dụng (vd: com.miui, com.facebook, bloatware)..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                />
              </div>
              <label className="flex items-center gap-1.5 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={thirdPartyOnly}
                  onChange={(e) => {
                    setThirdPartyOnly(e.target.checked);
                    handleLoadPackages(e.target.checked);
                  }}
                />
                Chỉ app bên thứ 3
              </label>
              <button
                onClick={() => handleLoadPackages(thirdPartyOnly)}
                disabled={busy}
                className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
              >
                Quét danh sách App Android
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {filteredPackages.map((p) => (
                <div key={p.packageName} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <span className="font-mono">{p.packageName}</span>
                  <button
                    onClick={() => handleUninstallPkg(p.packageName)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-semibold"
                  >
                    <Trash2 className="w-3 h-3" /> Gỡ (User 0)
                  </button>
                </div>
              ))}
              {filteredPackages.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-400">
                  Bấm "Quét danh sách App Android" để hiển thị các gói ứng dụng đang cài trên điện thoại.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SCRCPY & QR SHARE LAN */}
      {subTab === 'mirror' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* LEFT: QR SHARE LAN */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-blue-600" /> Quét QR Gửi/Nhận File & Clipboard LAN
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dùng Camera iPhone/Android quét mã QR (cùng Wi-Fi), không cần cài app.
                </p>
              </div>
              <button
                onClick={handleToggleLanShare}
                disabled={busy}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white ${
                  lanStatus?.running ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#0052CC] hover:bg-[#0043A8]'
                }`}
              >
                {lanStatus?.running ? (
                  <>
                    <Square className="w-3.5 h-3.5" /> Tắt máy chủ
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" /> Bật QR Share
                  </>
                )}
              </button>
            </div>

            {lanStatus?.running ? (
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                {lanStatus.qrDataUrl && (
                  <img
                    src={lanStatus.qrDataUrl}
                    alt="QR LAN Share"
                    className="w-44 h-44 rounded-xl border border-slate-200 bg-white p-1.5 shrink-0"
                  />
                )}
                <div className="space-y-2 text-xs min-w-0">
                  <div className="font-semibold text-emerald-600">Máy chủ LAN đang hoạt động!</div>
                  <div className="font-mono bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 break-all select-text">
                    {lanStatus.url}
                  </div>
                  <button
                    onClick={() => window.winkit.cleaner.openPath(lanStatus.receiveDir)}
                    className="inline-flex items-center gap-1 text-[#0052CC] hover:underline font-semibold"
                  >
                    <FolderOpen className="w-3.5 h-3.5" /> Mở thư mục file đã nhận
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
                Bấm <strong>"Bật QR Share"</strong> để khởi tạo mã QR chia sẻ file & Clipboard 2 chiều trong mạng Wi-Fi nội bộ.
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">
                  File chia sẻ từ PC → Điện thoại ({lanStatus?.sharedFiles.length ?? 0})
                </span>
                <button
                  onClick={async () => {
                    const file = await window.winkit.dialog.pickAnyFile();
                    if (file) setLanStatus(await window.winkit.phone.addSharedFile(file));
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm file
                </button>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {(lanStatus?.sharedFiles ?? []).map((f) => (
                  <div
                    key={f.id}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                  >
                    <span className="truncate font-medium">
                      {f.name} <span className="text-slate-400">({formatBytes(f.size)})</span>
                    </span>
                    <button
                      onClick={async () => setLanStatus(await window.winkit.phone.removeSharedFile(f.id))}
                      className="text-rose-500 hover:text-rose-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: SCRCPY ANDROID 60 FPS */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="font-bold text-sm flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-emerald-600" /> Chiếu & Điều Khiển Android (Scrcpy 60 FPS)
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={turnOffScreen} onChange={(e) => setTurnOffScreen(e.target.checked)} />
                Tắt màn hình điện thoại khi chiếu
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={alwaysOnTop} onChange={(e) => setAlwaysOnTop(e.target.checked)} />
                Luôn hiển thị trên cùng
              </label>
            </div>

            <div className="space-y-2">
              {devices.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-500">
                  Chưa thấy thiết bị Android. Bật <strong>USB Debugging</strong>, cắm cáp USB rồi bấm Làm mới.
                </div>
              ) : (
                devices.map((d) => (
                  <div
                    key={d.serial}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold">{d.model}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {d.serial} · {d.state}
                      </div>
                    </div>
                    <button
                      onClick={() => handleLaunchScrcpy(d.serial)}
                      disabled={busy || !toolsReady.scrcpy}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5" /> Chiếu 60 FPS
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleConnectWifi} className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5 text-sky-600" /> Kết nối ADB không dây (Wi-Fi)
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={wifiIp}
                  onChange={(e) => setWifiIp(e.target.value)}
                  placeholder="Nhập IP điện thoại, ví dụ: 192.168.1.50"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
                />
                <button
                  type="submit"
                  disabled={busy || !wifiIp.trim()}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  Kết nối Wi-Fi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
