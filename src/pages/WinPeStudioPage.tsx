import React, { useEffect, useMemo, useState } from 'react';
import {
  Disc,
  Usb,
  Layers,
  Play,
  FolderOpen,
  Search,
  RefreshCw,
  Image as ImageIcon,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { SystemInfo, UsbDriveInfo, WinPeEnvInfo } from '../types';

interface Props {
  sysInfo: SystemInfo | null;
  onOpenLog: () => void;
}

interface RescueTool {
  id: string;
  name: string;
  short: string;
  category: 'rescue' | 'disk' | 'remote' | 'hardware' | 'utils';
  sizeMB: number;
  color: string;
}

const RESCUE_TOOLS: RescueTool[] = [
  { id: 'ntpwedit', name: 'Đặt lại mật khẩu Win (NTPWEdit)', short: 'Reset Pass', category: 'rescue', sizeMB: 2, color: '#ef4444' },
  { id: 'winntsetup', name: 'Cài Win Tự Động (WinNTSetup)', short: 'WinNTSetup', category: 'rescue', sizeMB: 18, color: '#2563eb' },
  { id: 'dismpp', name: 'Dism++ (Tối ưu & Backup)', short: 'Dism++', category: 'rescue', sizeMB: 14, color: '#0284c7' },
  { id: 'easyuefi', name: 'Fix Boot UEFI + MBR', short: 'Fix Boot', category: 'rescue', sizeMB: 22, color: '#0ea5e9' },
  { id: 'diskgenius', name: 'DiskGenius (Phân vùng & Cứu dữ liệu)', short: 'DiskGenius', category: 'disk', sizeMB: 85, color: '#f97316' },
  { id: 'partwizard', name: 'Partition Wizard (Chia ổ)', short: 'Part. Wizard', category: 'disk', sizeMB: 65, color: '#6366f1' },
  { id: 'aomei', name: 'AOMEI Backupper (Backup OS)', short: 'AOMEI', category: 'disk', sizeMB: 140, color: '#3b82f6' },
  { id: 'macrium', name: 'Macrium Reflect (Clone SSD)', short: 'Macrium', category: 'disk', sizeMB: 160, color: '#1d4ed8' },
  { id: 'testdisk', name: 'TestDisk & PhotoRec (Cứu file)', short: 'TestDisk', category: 'disk', sizeMB: 15, color: '#10b981' },
  { id: 'crystaldisk', name: 'CrystalDiskInfo (Sức khỏe SSD)', short: 'Disk Info', category: 'hardware', sizeMB: 12, color: '#06b6d4' },
  { id: 'diskmark', name: 'CrystalDiskMark (Đo tốc độ ổ)', short: 'Disk Mark', category: 'hardware', sizeMB: 10, color: '#14b8a6' },
  { id: 'cpuz', name: 'CPU-Z (Thông số CPU/Main)', short: 'CPU-Z', category: 'hardware', sizeMB: 8, color: '#8b5cf6' },
  { id: 'hwmonitor', name: 'HWMonitor (Nhiệt độ & Nguồn)', short: 'HWMonitor', category: 'hardware', sizeMB: 9, color: '#ec4899' },
  { id: 'kbtest', name: 'Test Bàn Phím & Màn Hình', short: 'Test HW', category: 'hardware', sizeMB: 6, color: '#22c55e' },
  { id: 'ultraviewer', name: 'UltraViewer (Hỗ trợ từ xa)', short: 'UltraViewer', category: 'remote', sizeMB: 12, color: '#2563eb' },
  { id: 'anydesk', name: 'AnyDesk (Điều khiển từ xa)', short: 'AnyDesk', category: 'remote', sizeMB: 8, color: '#dc2626' },
  { id: 'teamviewer', name: 'TeamViewer Portable', short: 'TeamViewer', category: 'remote', sizeMB: 45, color: '#0284c7' },
  { id: '7zip', name: '7-Zip File Manager', short: '7-Zip', category: 'utils', sizeMB: 5, color: '#475569' },
  { id: 'notepadpp', name: 'Notepad++ Portable', short: 'Notepad++', category: 'utils', sizeMB: 12, color: '#16a34a' },
  { id: 'everything', name: 'Everything Search x64', short: 'Everything', category: 'utils', sizeMB: 4, color: '#f59e0b' },
  { id: 'explorerpp', name: 'Explorer++ File Manager', short: 'Explorer++', category: 'utils', sizeMB: 6, color: '#ca8a04' },
  { id: 'browser', name: 'Trình duyệt cứu hộ Portable', short: 'Browser', category: 'utils', sizeMB: 120, color: '#0ea5e9' },
];

const WALLPAPER_PRESETS = [
  { id: 'royal', label: 'Royal Blue', css: 'linear-gradient(135deg, #0b193a 0%, #0052cc 55%, #06b6d4 100%)' },
  { id: 'midnight', label: 'Midnight Tech', css: 'linear-gradient(135deg, #090d16 0%, #1e293b 50%, #0f172a 100%)' },
  { id: 'emerald', label: 'Emerald Matrix', css: 'linear-gradient(135deg, #022c22 0%, #047857 60%, #10b981 100%)' },
  { id: 'sunset', label: 'Cyber Sunset', css: 'linear-gradient(135deg, #1e1b4b 0%, #7c3aed 55%, #ec4899 100%)' },
  { id: 'steel', label: 'Slate Carbon', css: 'linear-gradient(135deg, #111827 0%, #374151 50%, #1f2937 100%)' },
  { id: 'ocean', label: 'Deep Ocean', css: 'linear-gradient(135deg, #082f49 0%, #0369a1 50%, #0e7490 100%)' },
];

const LOGO_BADGES = [
  { id: 'ictc', label: 'ICTC', bg: '#0052cc', accent: '#06b6d4' },
  { id: 'shield', label: 'PRO', bg: '#059669', accent: '#34d399' },
  { id: 'bolt', label: 'FAST', bg: '#d97706', accent: '#fbbf24' },
  { id: 'cyber', label: 'PE', bg: '#7c3aed', accent: '#c084fc' },
];

export const WinPeStudioPage: React.FC<Props> = ({ sysInfo, onOpenLog }) => {
  const [subTab, setSubTab] = useState<'winpe' | 'usb' | 'customiso'>('winpe');
  const [env, setEnv] = useState<WinPeEnvInfo | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // WinPE Studio State
  const [outputIso, setOutputIso] = useState('C:\\Users\\Public\\Desktop\\ICTC_WinPE_Custom.iso');
  const [arch, setArch] = useState<'x64' | 'x86'>('x64');
  const [ramDiskMB, setRamDiskMB] = useState(512);
  const [injectDrivers, setInjectDrivers] = useState(true);
  const [brandTitle, setBrandTitle] = useState('ICTC WINPE — CỨU HỘ HỆ THỐNG');
  const [wallpaperPreset, setWallpaperPreset] = useState('royal');
  const [customWallpaper, setCustomWallpaper] = useState<{ path: string; dataUrl: string } | null>(null);
  const [showLogo, setShowLogo] = useState(true);
  const [logoPreset, setLogoPreset] = useState('ictc');
  const [customLogo, setCustomLogo] = useState<{ path: string; dataUrl: string } | null>(null);
  const [bgFit, setBgFit] = useState<'cover' | 'contain'>('cover');
  const [bgZoom, setBgZoom] = useState(100);
  const [bgBrightness, setBgBrightness] = useState(100);
  const [logoSize, setLogoSize] = useState(96);
  const [extraAppsDir, setExtraAppsDir] = useState('');
  const [toolSearch, setToolSearch] = useState('');
  const [toolCat, setToolCat] = useState<'all' | RescueTool['category']>('all');
  const [enabledTools, setEnabledTools] = useState<Set<string>>(
    new Set(RESCUE_TOOLS.map((t) => t.id))
  );
  const [building, setBuilding] = useState(false);
  const [lastBuiltPath, setLastBuiltPath] = useState('');

  // Auto USB Boot State
  const [usbDrives, setUsbDrives] = useState<UsbDriveInfo[]>([]);
  const [selectedDisk, setSelectedDisk] = useState<number | null>(null);
  const [usbIsoPath, setUsbIsoPath] = useState('');
  const [usbLabel, setUsbLabel] = useState('ICTC_BOOT');
  const [creatingUsb, setCreatingUsb] = useState(false);

  // Custom Windows ISO State
  const [srcWinIso, setSrcWinIso] = useState('');
  const [outWinIso, setOutWinIso] = useState('C:\\Users\\Public\\Desktop\\Windows_Custom_ICTC.iso');
  const [customUser, setCustomUser] = useState('Admin');
  const [customPcName, setCustomPcName] = useState('ICTC-PC');
  const [bypassWin11, setBypassWin11] = useState(true);
  const [buildingCustomIso, setBuildingCustomIso] = useState(false);

  const loadEnvAndUsb = async () => {
    const [e, usbs] = await Promise.all([
      window.winkit.winpe.checkEnv(),
      window.winkit.install.listUsb(),
    ]);
    setEnv(e);
    setUsbDrives(usbs);
    if (usbs.length > 0 && selectedDisk === null) setSelectedDisk(usbs[0].diskNumber);
  };

  useEffect(() => {
    loadEnvAndUsb();
  }, []);

  const estimatedSizeGB = useMemo(() => {
    const baseMB = 480 + (injectDrivers ? 180 : 0);
    const toolsMB = RESCUE_TOOLS.filter((t) => enabledTools.has(t.id)).reduce((s, t) => s + t.sizeMB, 0);
    return ((baseMB + toolsMB) / 1024).toFixed(2);
  }, [enabledTools, injectDrivers]);

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    return RESCUE_TOOLS.filter(
      (t) =>
        (toolCat === 'all' || t.category === toolCat) &&
        (!q || t.name.toLowerCase().includes(q) || t.short.toLowerCase().includes(q))
    );
  }, [toolSearch, toolCat]);

  const activeToolsList = useMemo(
    () => RESCUE_TOOLS.filter((t) => enabledTools.has(t.id)),
    [enabledTools]
  );

  const toggleTool = (id: string) => {
    setEnabledTools((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBuildWinPe = async () => {
    setBuilding(true);
    onOpenLog();
    try {
      const res = await window.winkit.winpe.buildIso({
        outputIsoPath: outputIso,
        arch,
        ramDiskMB,
        injectHostDrivers: injectDrivers,
        wallpaperPath: customWallpaper?.path,
        logoPath: customLogo?.path,
        brandTitle,
        extraAppsDir: extraAppsDir || undefined,
        enabledTools: Array.from(enabledTools),
      });
      setToast(res.message);
      if (res.outputPath) setLastBuiltPath(res.outputPath);
    } finally {
      setBuilding(false);
    }
  };

  const handleCreateUsb = async () => {
    if (selectedDisk === null || !usbIsoPath) return;
    if (
      !window.confirm(
        `CẢNH BÁO: Toàn bộ dữ liệu trên USB Disk ${selectedDisk} sẽ bị xóa sạch để tạo USB Boot. Tiếp tục?`
      )
    ) {
      return;
    }
    setCreatingUsb(true);
    onOpenLog();
    try {
      const res = await window.winkit.winpe.createUsb(selectedDisk, usbIsoPath, usbLabel);
      setToast(res.message);
      loadEnvAndUsb();
    } finally {
      setCreatingUsb(false);
    }
  };

  const handleBuildCustomWinIso = async () => {
    if (!srcWinIso || !outWinIso) return;
    setBuildingCustomIso(true);
    onOpenLog();
    try {
      const xml = await window.winkit.install.previewUnattend({
        username: customUser,
        password: '',
        computerName: customPcName,
        timeZone: 'SE Asia Standard Time',
        vietnameseLocale: true,
        bypassWin11Checks: bypassWin11,
        bypassNro: true,
        disableBitLockerAuto: true,
      });
      const res = await window.winkit.winpe.buildCustomWinIso(srcWinIso, outWinIso, xml);
      setToast(res.message);
    } finally {
      setBuildingCustomIso(false);
    }
  };

  const currentWallpaperCss =
    WALLPAPER_PRESETS.find((w) => w.id === wallpaperPreset)?.css || WALLPAPER_PRESETS[0].css;
  const currentBadge = LOGO_BADGES.find((b) => b.id === logoPreset) || LOGO_BADGES[0];

  return (
    <div className="space-y-4">
      {/* Header & Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Studio Tạo ISO WinPE Custom · USB Boot · ISO Windows Custom
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tùy biến giao diện, logo thương hiệu KTV, nhúng driver & công cụ cứu hộ tạo ISO WinPE chuẩn UEFI+Legacy, tạo USB Boot 1-Click.
          </p>
        </div>

        <div className="flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl">
          {[
            { id: 'winpe', label: 'Tạo ISO WinPE Custom', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'usb', label: 'Tạo USB Boot Tự Động', icon: <Usb className="w-3.5 h-3.5" /> },
            { id: 'customiso', label: 'Tạo ISO Win Custom', icon: <Layers className="w-3.5 h-3.5" /> },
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

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 flex items-center justify-between">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-[11px] font-bold">
            Đóng
          </button>
        </div>
      )}

      {/* SUB-TAB 1: 3-ZONE WINPE STUDIO */}
      {subTab === 'winpe' && (
        <div className="space-y-4">
          {/* PHẦN 1: TOP CONFIG BAR */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#0052CC] text-white text-[10px] font-bold">
                  PHẦN 1
                </span>
                <span className="font-bold text-xs">ICTC Custom ISO Boot</span>
                <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-[#0052CC] dark:text-blue-300 text-[11px] font-semibold">
                  UEFI + Legacy
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                  {enabledTools.size}/{RESCUE_TOOLS.length} công cụ
                </span>
                {env && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                      env.hasAdk
                        ? 'bg-emerald-50 text-emerald-700'
                        : env.winreWimPath
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {env.hasAdk ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" /> Windows ADK Sẵn sàng
                      </>
                    ) : env.winreWimPath ? (
                      <>
                        <AlertTriangle className="w-3 h-3" /> Dùng Winre.wim (Cài ADK để xuất .ISO)
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3 h-3" /> Cần Windows ADK
                      </>
                    )}
                  </span>
                )}
              </div>

              <button
                onClick={() =>
                  window.winkit.system.openExternal(
                    'https://learn.microsoft.com/en-us/windows-hardware/get-started/adk-install'
                  )
                }
                className="text-[11px] font-semibold text-[#0052CC] hover:underline"
              >
                Tải Windows ADK + WinPE Add-on →
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                value={outputIso}
                onChange={(e) => setOutputIso(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
              />
              <button
                onClick={async () => {
                  const p = await window.winkit.dialog.saveFile(
                    'Chọn vị trí lưu ISO WinPE',
                    'ICTC_WinPE_Custom.iso',
                    'iso'
                  );
                  if (p) setOutputIso(p);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                Lưu...
              </button>
              <span className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-bold">
                ISO ≈ {estimatedSizeGB} GB
              </span>
              <select
                value={arch}
                onChange={(e) => setArch(e.target.value as 'x64' | 'x86')}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              >
                <option value="x64">x64</option>
                <option value="x86">x86</option>
              </select>
              <select
                value={ramDiskMB}
                onChange={(e) => setRamDiskMB(Number(e.target.value))}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              >
                <option value={512}>512M RAMDisk</option>
                <option value={1024}>1024M RAMDisk</option>
              </select>
              <label className="flex items-center gap-1.5 text-xs font-medium px-2">
                <input
                  type="checkbox"
                  checked={injectDrivers}
                  onChange={(e) => setInjectDrivers(e.target.checked)}
                />
                Nhúng Driver LAN/Wi-Fi
              </label>
              <button
                onClick={handleBuildWinPe}
                disabled={building}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-bold disabled:opacity-50"
              >
                <Disc className={`w-3.5 h-3.5 ${building ? 'animate-spin' : ''}`} />
                {building ? 'Đang tạo ISO...' : 'TẠO ISO BOOT'}
              </button>
              <button
                onClick={async () => {
                  onOpenLog();
                  const res = await window.winkit.winpe.testIso(lastBuiltPath || outputIso);
                  setToast(res.message);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <Play className="w-3.5 h-3.5" /> Test ngay
              </button>
            </div>
          </div>

          {/* PHẦN 2 (LEFT/CENTER) & PHẦN 3 (RIGHT) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* PHẦN 2: LIVE WINPE DESKTOP PREVIEW */}
            <div className="xl:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px] font-bold">
                    PHẦN 2
                  </span>
                  <span className="font-bold text-xs">XEM TRƯỚC WINPE (LIVE PREVIEW)</span>
                </div>
                <input
                  value={brandTitle}
                  onChange={(e) => setBrandTitle(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-[11px] font-semibold w-60"
                  placeholder="Tiêu đề thương hiệu WinPE..."
                />
              </div>

              {/* Simulated WinPE Desktop Screen */}
              <div className="relative rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 aspect-[16/9] bg-slate-950 select-none">
                {/* Wallpaper Layer */}
                <div
                  className="absolute inset-0 transition-all"
                  style={{
                    backgroundImage: customWallpaper
                      ? `url(${customWallpaper.dataUrl})`
                      : currentWallpaperCss,
                    backgroundSize: bgFit,
                    backgroundPosition: 'center',
                    transform: `scale(${bgZoom / 100})`,
                    filter: `brightness(${bgBrightness}%)`,
                  }}
                />

                {/* Center Brand Logo */}
                {showLogo && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    {customLogo ? (
                      <img
                        src={customLogo.dataUrl}
                        alt="WinPE Logo"
                        style={{ width: logoSize, height: logoSize }}
                        className="object-contain drop-shadow-2xl"
                      />
                    ) : (
                      <div
                        style={{
                          width: logoSize,
                          height: logoSize,
                          backgroundColor: currentBadge.bg,
                          borderColor: currentBadge.accent,
                        }}
                        className="rounded-3xl border-2 shadow-2xl flex flex-col items-center justify-center text-white"
                      >
                        <span className="font-black tracking-tight" style={{ fontSize: logoSize * 0.28 }}>
                          {currentBadge.label}
                        </span>
                        <span className="text-[9px] font-semibold opacity-80">WINPE</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Desktop Icons Grid (Left side) */}
                <div className="relative z-10 p-3 grid grid-cols-5 sm:grid-cols-6 gap-2 max-w-[66%]">
                  {activeToolsList.slice(0, 18).map((tool) => (
                    <div key={tool.id} className="flex flex-col items-center text-center gap-0.5">
                      <div
                        style={{ backgroundColor: tool.color }}
                        className="w-8 h-8 rounded-lg shadow-md flex items-center justify-center text-white text-[10px] font-extrabold border border-white/25"
                      >
                        {tool.short.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="text-[9px] text-white font-medium drop-shadow leading-tight line-clamp-1">
                        {tool.short}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Live System Info HUD Widget (Top Right) */}
                <div className="absolute top-3 right-3 z-10 w-52 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 p-2.5 text-white space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="truncate text-sky-300">{brandTitle}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px]">UEFI+MBR</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-center">
                    <div className="p-1.5 rounded-lg bg-white/5">
                      <div className="text-xs font-extrabold text-emerald-400">
                        {sysInfo?.cpuLoadPercent ?? 8}%
                      </div>
                      <div className="text-[8px] text-slate-300">CPU</div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-white/5">
                      <div className="text-xs font-extrabold text-sky-400">
                        {sysInfo?.ramUsedPercent ?? 42}%
                      </div>
                      <div className="text-[8px] text-slate-300">RAM</div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-white/5">
                      <div className="text-xs font-extrabold text-amber-400">
                        {sysInfo?.volumes?.[0]?.usedPercent ?? 60}%
                      </div>
                      <div className="text-[8px] text-slate-300">DISK C:</div>
                    </div>
                  </div>
                  <div className="text-[9px] text-slate-300 space-y-0.5 font-mono truncate">
                    <div className="truncate">CPU: {sysInfo?.cpuName || 'x64 Processor'}</div>
                    <div>
                      RAM: {sysInfo?.ramTotalGB ?? 16} GB · X: {ramDiskMB}MB
                    </div>
                    <div>LAN: {sysInfo?.ipAddress || '192.168.1.x'}</div>
                  </div>
                </div>

                {/* WinPE Taskbar */}
                <div className="absolute bottom-0 inset-x-0 h-7 bg-slate-950/85 backdrop-blur border-t border-white/10 px-2.5 flex items-center justify-between text-[10px] text-slate-200 z-10">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-[#0052CC] font-bold text-[9px]">
                      ICTC
                    </span>
                    <span className="text-slate-400">Win11PE {arch}</span>
                  </div>
                  <span className="font-mono text-[9px]">
                    {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {/* Personalization Controls (Wallpaper, Logo, Zoom, Brightness, Logo Size) */}
              <div className="space-y-2.5 pt-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-500 font-semibold w-24">Hình nền mẫu:</span>
                  {WALLPAPER_PRESETS.map((w) => (
                    <button
                      key={w.id}
                      onClick={() => {
                        setWallpaperPreset(w.id);
                        setCustomWallpaper(null);
                      }}
                      style={{ backgroundImage: w.css }}
                      className={`w-10 h-6 rounded-md border-2 ${
                        !customWallpaper && wallpaperPreset === w.id
                          ? 'border-[#0052CC] scale-105'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                      title={w.label}
                    />
                  ))}
                  <button
                    onClick={async () => {
                      const img = await window.winkit.dialog.pickImage();
                      if (img) setCustomWallpaper(img);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold text-[11px]"
                  >
                    <ImageIcon className="w-3.5 h-3.5" /> Chọn ảnh riêng
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 font-semibold w-24">
                    <input
                      type="checkbox"
                      checked={showLogo}
                      onChange={(e) => setShowLogo(e.target.checked)}
                    />
                    Logo giữa:
                  </label>
                  {LOGO_BADGES.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => {
                        setLogoPreset(b.id);
                        setCustomLogo(null);
                      }}
                      style={{ backgroundColor: b.bg }}
                      className={`px-2 py-1 rounded-md text-white text-[10px] font-bold border-2 ${
                        !customLogo && logoPreset === b.id ? 'border-slate-900 dark:border-white' : 'border-transparent'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                  <button
                    onClick={async () => {
                      const img = await window.winkit.dialog.pickImage();
                      if (img) {
                        setCustomLogo(img);
                        setShowLogo(true);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold text-[11px]"
                  >
                    Chọn Logo riêng
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span>Kiểu:</span>
                    <select
                      value={bgFit}
                      onChange={(e) => setBgFit(e.target.value as 'cover' | 'contain')}
                      className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="cover">Cắt đầy (Cover)</option>
                      <option value="contain">Vừa khung (Contain)</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>Zoom {bgZoom}%</span>
                    <input
                      type="range"
                      min={100}
                      max={140}
                      value={bgZoom}
                      onChange={(e) => setBgZoom(Number(e.target.value))}
                      className="w-20"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>Sáng {bgBrightness}%</span>
                    <input
                      type="range"
                      min={50}
                      max={130}
                      value={bgBrightness}
                      onChange={(e) => setBgBrightness(Number(e.target.value))}
                      className="w-20"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>Logo {logoSize}px</span>
                    <input
                      type="range"
                      min={48}
                      max={160}
                      value={logoSize}
                      onChange={(e) => setLogoSize(Number(e.target.value))}
                      className="w-20"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* PHẦN 3: RESCUE TOOLS CATALOG */}
            <div className="xl:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">
                    PHẦN 3
                  </span>
                  <span className="font-bold text-xs">CÔNG CỤ CỨU HỘ</span>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => setEnabledTools(new Set())}
                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold"
                  >
                    Bỏ chọn
                  </button>
                  <button
                    onClick={() => setEnabledTools(new Set(RESCUE_TOOLS.map((t) => t.id)))}
                    className="px-2 py-0.5 rounded bg-blue-50 text-[#0052CC] text-[10px] font-semibold"
                  >
                    Mặc định
                  </button>
                </div>
              </div>

              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input
                    value={toolSearch}
                    onChange={(e) => setToolSearch(e.target.value)}
                    placeholder="Tìm công cụ cứu hộ..."
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                  />
                </div>
                <select
                  value={toolCat}
                  onChange={(e) => setToolCat(e.target.value as typeof toolCat)}
                  className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                >
                  <option value="all">Tất cả</option>
                  <option value="rescue">Cứu hộ</option>
                  <option value="disk">Ổ đĩa</option>
                  <option value="hardware">Phần cứng</option>
                  <option value="remote">Remote</option>
                  <option value="utils">Tiện ích</option>
                </select>
              </div>

              <div className="flex-1 max-h-[360px] overflow-y-auto space-y-1.5 pr-1">
                {filteredTools.map((t) => {
                  const on = enabledTools.has(t.id);
                  return (
                    <div
                      key={t.id}
                      onClick={() => toggleTool(t.id)}
                      className={`px-2.5 py-2 rounded-xl border cursor-pointer flex items-center justify-between text-xs transition-colors ${
                        on
                          ? 'border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          style={{ backgroundColor: t.color }}
                          className="w-6 h-6 rounded-md text-white text-[9px] font-bold flex items-center justify-center shrink-0"
                        >
                          {t.short.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="truncate font-medium">{t.name}</span>
                      </div>
                      <span
                        className={`w-8 h-4 rounded-full p-0.5 transition-colors shrink-0 ${
                          on ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`block w-3 h-3 rounded-full bg-white transition-transform ${
                            on ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Extra Portable Apps Folder */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                <div className="truncate text-slate-500 font-mono text-[11px]">
                  {extraAppsDir ? `ISO\\Apps ← ${extraAppsDir}` : 'ISO\\Apps (Chưa thêm Apps ngoài)'}
                </div>
                <button
                  onClick={async () => {
                    const dir = await window.winkit.dialog.pickFolder('Chọn thư mục Apps Portable nhúng vào ISO\\Apps');
                    if (dir) setExtraAppsDir(dir);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-[11px] font-semibold shrink-0"
                >
                  <Plus className="w-3 h-3" /> Apps ngoài
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: AUTO USB BOOT CREATOR */}
      {subTab === 'usb' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-3xl">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm">Tạo USB Boot Tự Động (UEFI + Legacy) Từ File ISO</div>
            <button
              onClick={loadEnvAndUsb}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Quét lại USB
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold">1. Chọn ổ USB đích (chỉ liệt kê thiết bị BusType = USB an toàn):</label>
            {usbDrives.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs">
                Chưa phát hiện USB nào đang cắm. Hãy cắm USB ≥ 8GB rồi bấm "Quét lại USB".
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {usbDrives.map((u) => (
                  <button
                    key={u.diskNumber}
                    onClick={() => setSelectedDisk(u.diskNumber)}
                    className={`p-3 rounded-xl border text-left text-xs ${
                      selectedDisk === u.diskNumber
                        ? 'border-[#0052CC] bg-blue-50/50 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="font-bold">
                      Disk {u.diskNumber}: {u.friendlyName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {u.sizeGB} GB · {u.partitionStyle} · {u.driveLetters || 'Chưa gắn ký tự'}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold">2. Chọn file ISO (Windows 10/11 hoặc WinPE):</label>
            <div className="flex gap-2">
              <input
                value={usbIsoPath}
                onChange={(e) => setUsbIsoPath(e.target.value)}
                placeholder="Chọn file .iso..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
              />
              <button
                onClick={async () => {
                  const p = await window.winkit.dialog.pickIso();
                  if (p) setUsbIsoPath(p);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                <FolderOpen className="w-3.5 h-3.5" /> Chọn ISO
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              value={usbLabel}
              onChange={(e) => setUsbLabel(e.target.value)}
              placeholder="Nhãn USB (vd: ICTC_BOOT)"
              className="w-44 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono uppercase"
            />
            <button
              onClick={handleCreateUsb}
              disabled={creatingUsb || selectedDisk === null || !usbIsoPath}
              className="px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-bold disabled:opacity-50"
            >
              {creatingUsb ? 'Đang tạo USB Boot...' : 'Bắt đầu tạo USB Boot 1-Click'}
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CUSTOM WINDOWS ISO BUILDER */}
      {subTab === 'customiso' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-3xl">
          <div className="font-bold text-sm">
            Tạo ISO Windows Custom (Tự động nhúng `autounattend.xml` Bypass TPM + Tự tạo User)
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex gap-2">
              <input
                value={srcWinIso}
                onChange={(e) => setSrcWinIso(e.target.value)}
                placeholder="File ISO Windows 10/11 gốc..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-mono"
              />
              <button
                onClick={async () => {
                  const p = await window.winkit.dialog.pickIso();
                  if (p) setSrcWinIso(p);
                }}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold"
              >
                Chọn ISO gốc
              </button>
            </div>
            <div className="flex gap-2">
              <input
                value={outWinIso}
                onChange={(e) => setOutWinIso(e.target.value)}
                placeholder="Đường dẫn lưu ISO Custom mới..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-mono"
              />
              <button
                onClick={async () => {
                  const p = await window.winkit.dialog.saveFile('Lưu ISO Windows Custom', 'Windows_Custom_ICTC.iso', 'iso');
                  if (p) setOutWinIso(p);
                }}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold"
              >
                Lưu tại...
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-500">Tài khoản tự tạo:</label>
                <input
                  value={customUser}
                  onChange={(e) => setCustomUser(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-slate-500">Tên máy tính:</label>
                <input
                  value={customPcName}
                  onChange={(e) => setCustomPcName(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={bypassWin11}
                onChange={(e) => setBypassWin11(e.target.checked)}
              />
              Tự động Bypass TPM 2.0 / Secure Boot / Tài khoản Microsoft (BypassNRO) & Tắt BitLocker mặc định
            </label>
            <button
              onClick={handleBuildCustomWinIso}
              disabled={buildingCustomIso || !srcWinIso}
              className="px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white font-bold disabled:opacity-50"
            >
              {buildingCustomIso ? 'Đang đóng gói ISO Custom...' : 'Đóng gói ISO Windows Custom ngay'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
