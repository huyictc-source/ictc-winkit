import React, { useEffect, useMemo, useState } from 'react';
import {
  Cpu,
  Monitor,
  CircuitBoard,
  MemoryStick,
  HardDrive,
  ShieldCheck,
  RefreshCw,
  FolderOpen,
  FileCode2,
  Plus,
  Search,
  Disc,
  Play,
  Archive,
  Send,
  Copy,
  Trash2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  IrstCheckInfo,
  PhysicalDiskMapItem,
  RemoteClientIds,
  SystemInfo,
  WimEditionInfo,
} from '../types';

interface Props {
  sysInfo: SystemInfo | null;
  onOpenLog: () => void;
}

interface PostAppItem {
  id: string;
  name: string;
  wingetId: string;
  cat: 'office' | 'browser' | 'remote' | 'util' | 'media';
  defaultOn?: boolean;
}

const POST_APPS: PostAppItem[] = [
  { id: 'ultraviewer', name: 'UltraViewer', wingetId: 'DucFabulous.UltraViewer', cat: 'remote', defaultOn: true },
  { id: 'anydesk', name: 'AnyDesk', wingetId: 'AnyDesk.AnyDesk', cat: 'remote', defaultOn: true },
  { id: 'rustdesk', name: 'RustDesk', wingetId: 'RustDesk.RustDesk', cat: 'remote' },
  { id: 'teamviewer', name: 'TeamViewer', wingetId: 'TeamViewer.TeamViewer', cat: 'remote' },
  { id: 'everything', name: 'Everything', wingetId: 'voidtools.Everything', cat: 'util', defaultOn: true },
  { id: 'winrar', name: 'WinRAR', wingetId: 'RARLab.WinRAR', cat: 'util', defaultOn: true },
  { id: '7zip', name: '7-Zip', wingetId: '7zip.7zip', cat: 'util', defaultOn: true },
  { id: 'klite', name: 'K-Lite Codec Standard', wingetId: 'CodecGuide.K-LiteCodecPack.Standard', cat: 'media', defaultOn: true },
  { id: 'foxit', name: 'Foxit PDF Reader', wingetId: 'Foxit.FoxitReader', cat: 'office', defaultOn: true },
  { id: 'evkey', name: 'EVKey 6.0', wingetId: 'LamQuangMinh.EVKey', cat: 'office', defaultOn: true },
  { id: 'zalo', name: 'Zalo PC', wingetId: 'VNGCorp.Zalo', cat: 'browser', defaultOn: true },
  { id: 'chrome', name: 'Google Chrome', wingetId: 'Google.Chrome', cat: 'browser', defaultOn: true },
  { id: 'coccoc', name: 'Cốc Cốc', wingetId: 'CocCoc.CocCoc', cat: 'browser', defaultOn: true },
  { id: 'vcredist64', name: 'Visual C++ AIO (x64)', wingetId: 'Microsoft.VCRedist.2015+.x64', cat: 'util', defaultOn: true },
  { id: 'telegram', name: 'Telegram Desktop', wingetId: 'Telegram.TelegramDesktop', cat: 'browser' },
  { id: 'idm', name: 'Internet Download Manager', wingetId: 'Tonec.InternetDownloadManager', cat: 'util' },
  { id: 'libreoffice', name: 'LibreOffice', wingetId: 'TheDocumentFoundation.LibreOffice', cat: 'office' },
  { id: 'wpsoffice', name: 'WPS Office', wingetId: 'Kingsoft.WPSOffice', cat: 'office' },
  { id: 'onlyoffice', name: 'ONLYOFFICE', wingetId: 'ONLYOFFICE.DesktopEditors', cat: 'office' },
  { id: 'googledrive', name: 'Google Drive', wingetId: 'Google.GoogleDrive', cat: 'util' },
  { id: 'msteams', name: 'Microsoft Teams', wingetId: 'Microsoft.Teams', cat: 'browser' },
  { id: 'vlc', name: 'VLC Media Player', wingetId: 'VideoLAN.VLC', cat: 'media' },
  { id: 'notepadpp', name: 'Notepad++', wingetId: 'Notepad++.Notepad++', cat: 'media' },
  { id: 'vscode', name: 'Visual Studio Code', wingetId: 'Microsoft.VisualStudioCode', cat: 'media' },
];

const BLOATWARE_LIST = [
  { id: 'Microsoft.BingSearch', name: 'Microsoft Bing', desc: 'Tìm kiếm Bing tích hợp' },
  { id: 'Microsoft.BingNews', name: 'Microsoft News', desc: 'Ứng dụng tin tức Microsoft' },
  { id: 'Microsoft.BingWeather', name: 'MSN Weather', desc: 'Ứng dụng thời tiết mặc định' },
  { id: 'Microsoft.Todos', name: 'Microsoft To Do', desc: 'Ghi chú công việc cá nhân' },
  { id: 'Clipchamp.Clipchamp', name: 'Clipchamp', desc: 'Trình dựng video mặc định' },
  { id: 'Microsoft.MicrosoftSolitaireCollection', name: 'Solitaire Collection', desc: 'Trò chơi bài cài sẵn' },
  { id: 'Microsoft.XboxGamingOverlay', name: 'Xbox Game Bar', desc: 'Lớp phủ quay màn hình Xbox' },
  { id: 'Microsoft.WindowsFeedbackHub', name: 'Feedback Hub', desc: 'Gửi phản hồi cho Microsoft' },
  { id: 'Microsoft.GetHelp', name: 'Get Help', desc: 'Trợ giúp trực tuyến' },
  { id: 'Microsoft.YourPhone', name: 'Phone Link', desc: 'Ứng dụng liên kết điện thoại MS' },
  { id: 'Microsoft.People', name: 'Microsoft People', desc: 'Danh bạ cài sẵn' },
  { id: 'Microsoft.PowerAutomateDesktop', name: 'Power Automate', desc: 'Tự động hóa cài sẵn' },
  { id: 'MSTeams', name: 'Microsoft Teams (Chat)', desc: 'Ứng dụng chat mặc định Win 11' },
  { id: 'Microsoft.549981C3F5F10', name: 'Cortana', desc: 'Trợ lý ảo Cortana cũ' },
];

const POST_TWEAKS = [
  { id: 'disable-win-update', name: 'Tắt Windows Update', desc: 'Dừng & vô hiệu hóa wuauserv, chặn tự cập nhật', defaultOn: false },
  { id: 'enable-hyperv', name: 'Bật Hyper-V', desc: 'Bật nền tảng máy ảo Microsoft Hyper-V', defaultOn: false },
  { id: 'enable-directplay', name: 'Bật DirectPlay / Direct Legacy', desc: 'Bật Legacy Components & DirectPlay chơi game cũ', defaultOn: false },
  { id: 'enable-ie-mode', name: 'Bật Internet Explorer Mode (Edge)', desc: 'Hỗ trợ mở các trang thuế/kho bạc/ngân hàng cũ', defaultOn: false },
  { id: 'disable-cortana', name: 'Tắt Cortana', desc: 'Đặt AllowCortana = 0 và gỡ gói Cortana', defaultOn: true },
  { id: 'disable-bing-search', name: 'Tắt Bing Search Start Menu', desc: 'Chỉ tìm tệp/ứng dụng cục bộ siêu nhanh', defaultOn: true },
  { id: 'show-clock-seconds', name: 'Hiển thị giây đồng hồ Taskbar', desc: 'Bật ShowSecondsInSystemClock trên thanh Taskbar', defaultOn: false },
  { id: 'classic-context-menu', name: 'Menu chuột phải cổ điển Win 10', desc: 'Bỏ menu rút gọn trên Windows 11', defaultOn: true },
  { id: 'show-file-ext', name: 'Hiển thị đuôi file (.exe, .docx)', desc: 'Tránh nhầm tệp giả mạo / virus', defaultOn: true },
  { id: 'disable-telemetry', name: 'Tắt Telemetry Microsoft', desc: 'Giảm tiến trình nền DiagTrack', defaultOn: true },
  { id: 'disable-hibernate', name: 'Tắt Hibernate (Giải phóng ổ C)', desc: 'Xóa hiberfil.sys tiết kiệm 4–16GB', defaultOn: false },
  { id: 'ultimate-power', name: 'Bật Ultimate Performance', desc: 'Gói hiệu năng tối đa cho CPU', defaultOn: false },
  { id: 'disable-fast-startup', name: 'Tắt Fast Startup', desc: 'Tránh kẹt driver USB/máy in khi tắt máy', defaultOn: false },
];

export const AutoInstallPage: React.FC<Props> = ({ sysInfo, onOpenLog }) => {
  const [topTab, setTopTab] = useState<'install' | 'backup' | 'remote'>('install');
  const [toast, setToast] = useState<string | null>(null);

  // Telemetry & Disk Map
  const [diskMap, setDiskMap] = useState<PhysicalDiskMapItem[]>([]);
  const [loadingDisks, setLoadingDisks] = useState(false);
  const [irstInfo, setIrstInfo] = useState<IrstCheckInfo | null>(null);
  const [bitlockerStatus, setBitlockerStatus] = useState('Chưa mã hóa');

  // Left Column State
  const [injectIrst, setInjectIrst] = useState(false);
  const [irstDir, setIrstDir] = useState('');
  const [customXmlPath, setCustomXmlPath] = useState('');
  const [targetDrive, setTargetDrive] = useState('C:');
  const [deployMode, setDeployMode] = useState<'apply-current-pc' | 'export-usb-oem' | 'deploy-partition'>('apply-current-pc');

  // ISO Inspector State
  const [isoPath, setIsoPath] = useState('');
  const [editions, setEditions] = useState<WimEditionInfo[]>([]);
  const [editionIndex, setEditionIndex] = useState(1);

  // Middle Column: Post-Install Apps
  const [appSearch, setAppSearch] = useState('');
  const [appCat, setAppCat] = useState<'all' | 'selected' | PostAppItem['cat']>('all');
  const [installOfficeOdt, setInstallOfficeOdt] = useState(true);
  const [enableDotNet35, setEnableDotNet35] = useState(true);
  const [selectedApps, setSelectedApps] = useState<Set<string>>(
    new Set(POST_APPS.filter((a) => a.defaultOn).map((a) => a.wingetId))
  );
  const [customInstallers, setCustomInstallers] = useState<string[]>([]);

  // Right Column: Bloatware & Tweaks
  const [rightTab, setRightTab] = useState<'tweaks' | 'bloat'>('tweaks');
  const [rightSearch, setRightSearch] = useState('');
  const [removeBloat, setRemoveBloat] = useState<Set<string>>(new Set());
  const [enabledTweaks, setEnabledTweaks] = useState<Set<string>>(
    new Set(POST_TWEAKS.filter((t) => t.defaultOn).map((t) => t.id))
  );
  const [running, setRunning] = useState(false);

  // Pre-Install Backup State
  const [bkOpts, setBkOpts] = useState({
    desktop: true,
    documents: true,
    downloads: true,
    pictures: true,
    drivers: true,
    wifi: true,
  });

  // Remote Handoff State
  const [remoteIds, setRemoteIds] = useState<RemoteClientIds | null>(null);
  const [remotePass, setRemotePass] = useState('');
  const [tgToken, setTgToken] = useState('');
  const [tgChatId, setTgChatId] = useState('');

  const loadHardwareExtras = async () => {
    setLoadingDisks(true);
    try {
      const [dm, irst, bl] = await Promise.all([
        window.winkit.autoinstall.getDiskMap(),
        window.winkit.autoinstall.checkIrst(),
        window.winkit.driver.listBitLocker(),
      ]);
      setDiskMap(dm);
      setIrstInfo(irst);
      setInjectIrst(irst.needed);
      const cBl = bl.find((b) => b.mountPoint.toUpperCase() === 'C:');
      if (cBl && (cBl.encryptionPercentage > 0 || cBl.protectionStatus.toLowerCase() === 'on')) {
        setBitlockerStatus(`Đang bật (${cBl.encryptionPercentage}%)`);
      } else {
        setBitlockerStatus('Chưa mã hóa');
      }
    } finally {
      setLoadingDisks(false);
    }
  };

  useEffect(() => {
    loadHardwareExtras();
  }, []);

  useEffect(() => {
    if (topTab === 'remote' && !remoteIds) {
      window.winkit.autoinstall.getRemoteIds().then(setRemoteIds);
    }
  }, [topTab]);

  const cVol = sysInfo?.volumes?.find((v) => v.driveLetter.toUpperCase() === 'C:');

  const allSelectablePartitions = useMemo(() => {
    return diskMap.flatMap((d) =>
      d.partitions
        .filter((p) => p.driveLetter && p.type !== 'efi' && p.type !== 'recovery')
        .map((p) => ({ ...p, diskName: d.friendlyName }))
    );
  }, [diskMap]);

  const selectedPartitionInfo = useMemo(
    () => allSelectablePartitions.find((p) => p.driveLetter === targetDrive),
    [allSelectablePartitions, targetDrive]
  );

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return POST_APPS.filter((a) => {
      if (appCat === 'selected' && !selectedApps.has(a.wingetId)) return false;
      if (appCat !== 'all' && appCat !== 'selected' && a.cat !== appCat) return false;
      return !q || a.name.toLowerCase().includes(q) || a.wingetId.toLowerCase().includes(q);
    });
  }, [appSearch, appCat, selectedApps]);

  const filteredTweaks = useMemo(() => {
    const q = rightSearch.trim().toLowerCase();
    return POST_TWEAKS.filter((t) => !q || t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q));
  }, [rightSearch]);

  const filteredBloat = useMemo(() => {
    const q = rightSearch.trim().toLowerCase();
    return BLOATWARE_LIST.filter((b) => !q || b.name.toLowerCase().includes(q) || b.desc.toLowerCase().includes(q));
  }, [rightSearch]);

  const handleScanIso = async () => {
    const file = await window.winkit.dialog.pickIso();
    if (!file) return;
    setIsoPath(file);
    onOpenLog();
    const res = await window.winkit.install.inspectIso(file);
    setEditions(res.editions);
    if (res.editions.length > 0) setEditionIndex(res.editions[0].index);
    setToast(res.message);
  };

  const handleStartAutoInstall = async () => {
    let exportDir: string | undefined;
    if (deployMode === 'export-usb-oem') {
      const picked = await window.winkit.dialog.pickFolder(
        'Chọn thư mục gốc USB cài Windows để xuất autounattend.xml & $OEM$'
      );
      if (!picked) return;
      exportDir = picked;
    }
    if (deployMode === 'deploy-partition') {
      if (!isoPath) {
        setToast('Vui lòng bấm "Quét ISO" ở cột phải để chọn file ISO Windows nguồn trước.');
        return;
      }
      if (
        !window.confirm(
          `Bung cài Windows (Index #${editionIndex}) sang ổ ${targetDrive} kèm tự động cài ${selectedApps.size} phần mềm & ${enabledTweaks.size} tinh chỉnh?`
        )
      ) {
        return;
      }
    }

    setRunning(true);
    onOpenLog();
    try {
      const res = await window.winkit.autoinstall.run({
        mode: deployMode,
        isoPath: isoPath || undefined,
        editionIndex,
        targetDrive,
        exportDir,
        irstDriverDir: injectIrst && irstDir ? irstDir : undefined,
        customXmlPath: customXmlPath || undefined,
        installOfficeOdt,
        wingetIds: Array.from(selectedApps),
        enableDotNet35,
        customInstallers,
        removeBloatware: Array.from(removeBloat),
        postTweaks: Array.from(enabledTweaks),
        username: 'Admin',
        computerName: 'ICTC-PC',
      });
      setToast(res.message);
    } finally {
      setRunning(false);
    }
  };

  const remoteSummaryText = remoteIds
    ? [
        `[ICTC WinKit — Thông tin hỗ trợ từ xa]`,
        `Máy tính: ${remoteIds.hostname} (IP: ${remoteIds.ip})`,
        remoteIds.ultraviewerId ? `UltraViewer ID: ${remoteIds.ultraviewerId}` : '',
        remoteIds.anydeskId ? `AnyDesk ID: ${remoteIds.anydeskId}` : '',
        remoteIds.rustdeskId ? `RustDesk ID: ${remoteIds.rustdeskId}` : '',
        remoteIds.teamviewerId ? `TeamViewer ID: ${remoteIds.teamviewerId}` : '',
        remotePass ? `Mật khẩu kết nối: ${remotePass}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <div className="space-y-3.5 pb-2">
      {/* TOP STATUS BAR (BitLocker / Disk C / Intel RST / Boot Mode) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#0052CC] dark:text-blue-300 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" /> AUTO INSTALL WINDOWS
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" /> BitLocker: {bitlockerStatus}
          </span>
          {cVol && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
              <HardDrive className="w-3.5 h-3.5 text-sky-600" /> Ổ C: Trống {cVol.freeGB} GB ({cVol.usedPercent}%)
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold border ${
              irstInfo?.needed
                ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {irstInfo?.needed ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
            IRST/VMD: {irstInfo ? (irstInfo.needed ? 'Cần nạp Driver' : 'Không cần') : '...'}
          </span>
        </div>

        <div className="flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl">
          {[
            { id: 'install', label: 'Cài Windows', icon: <Disc className="w-3.5 h-3.5" /> },
            { id: 'backup', label: 'Sao lưu trước khi cài', icon: <Archive className="w-3.5 h-3.5" /> },
            { id: 'remote', label: 'Gửi ID/Pass từ xa', icon: <Send className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTopTab(t.id as typeof topTab)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                topTab === t.id
                  ? 'bg-[#0052CC] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 HARDWARE TELEMETRY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase text-slate-400">Vi xử lý (CPU)</div>
            <div className="text-xs font-bold truncate">{sysInfo?.cpuName || 'Đang quét...'}</div>
            <div className="text-[11px] text-slate-500">
              {sysInfo ? `${sysInfo.cpuCores}C/${sysInfo.cpuThreads}T · Tải ${sysInfo.cpuLoadPercent}%` : '...'}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center shrink-0">
            <Monitor className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase text-slate-400">Đồ họa (GPU)</div>
            <div className="text-xs font-bold truncate">{sysInfo?.gpuName || 'Đang quét...'}</div>
            <div className="text-[11px] text-slate-500 truncate">
              VRAM {sysInfo?.gpuVramGB ?? 0} GB · {sysInfo?.gpuDriverVersion || 'Driver OK'}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#0052CC] flex items-center justify-center shrink-0">
            <CircuitBoard className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase text-slate-400">Bo mạch chủ</div>
            <div className="text-xs font-bold truncate">{sysInfo?.boardProduct || 'Đang quét...'}</div>
            <div className="text-[11px] text-slate-500 truncate">
              BIOS {sysInfo?.biosVersion || '—'} · Build {sysInfo?.osBuild || '—'}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center shrink-0">
            <MemoryStick className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase text-slate-400">Bộ nhớ RAM</div>
            <div className="text-xs font-bold truncate">
              Trống {sysInfo?.ramFreeGB ?? 0} / {sysInfo?.ramTotalGB ?? 0} GB
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {sysInfo?.ramType || 'RAM'} {sysInfo?.ramSpeedMHz ? `· ${sysInfo.ramSpeedMHz} MT/s` : ''} · Dùng {sysInfo?.ramUsedPercent ?? 0}%
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 flex items-center justify-between">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-[11px] font-bold ml-3">
            Đóng
          </button>
        </div>
      )}

      {/* TAB 1: 3-COLUMN AUTO INSTALL STUDIO */}
      {topTab === 'install' && (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
            {/* LEFT COLUMN: IRST/VMD, XML & VISUAL DISK MAP */}
            <div className="xl:col-span-4 space-y-3">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 font-bold">
                    <input
                      type="checkbox"
                      checked={injectIrst}
                      onChange={(e) => setInjectIrst(e.target.checked)}
                    />
                    Tự nạp IRST/VMD
                  </label>
                  <button
                    onClick={async () => {
                      const d = await window.winkit.dialog.pickFolder('Chọn thư mục Driver Intel RST/VMD');
                      if (d) {
                        setIrstDir(d);
                        setInjectIrst(true);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
                  >
                    Chọn driver IRST...
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 truncate font-mono">
                  {irstDir || irstInfo?.reason || 'Không cần (AHCI / NVMe chuẩn)'}
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold">
                    <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Kịch bản XML:</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px]">
                      {customXmlPath ? 'XML ngoài' : 'NHÚNG SẴN'}
                    </span>
                  </div>
                  <button
                    onClick={async () => {
                      const f = await window.winkit.dialog.pickXml();
                      if (f) setCustomXmlPath(f);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
                  >
                    Chọn XML ngoài
                  </button>
                </div>
              </div>

              {/* VISUAL DISK MAP */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-xs">Phân vùng cài đặt (Visual Disk Map)</div>
                    <div className="text-[11px] text-slate-500">Click chọn trực tiếp phân vùng đích trên sơ đồ</div>
                  </div>
                  <button
                    onClick={loadHardwareExtras}
                    disabled={loadingDisks}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingDisks ? 'animate-spin' : ''}`} /> Quét lại ổ
                  </button>
                </div>

                <select
                  value={targetDrive}
                  onChange={(e) => setTargetDrive(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-semibold"
                >
                  {allSelectablePartitions.map((p) => (
                    <option key={`${p.diskName}-${p.driveLetter}`} value={p.driveLetter}>
                      {p.driveLetter} [{p.label}] — {p.sizeGB} GB {p.fileSystem} · Trống {p.freeGB} GB
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-3 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> EFI</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-600" /> Windows (Đích)</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400" /> Dữ Liệu</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> USB</span>
                </div>

                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-0.5">
                  {diskMap.map((disk) => (
                    <div
                      key={disk.diskNumber}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold truncate">
                          Disk {disk.diskNumber}: {disk.friendlyName}
                        </span>
                        <span className="text-slate-500 font-mono shrink-0 ml-2">
                          {disk.sizeGB} GB · {disk.partitionStyle} · {disk.busType}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {disk.partitions.map((p) => {
                          const selected = p.driveLetter && p.driveLetter === targetDrive;
                          const clickable = Boolean(p.driveLetter && p.type !== 'efi' && p.type !== 'recovery');
                          const badgeColor =
                            p.type === 'efi'
                              ? 'border-emerald-300 dark:border-emerald-800'
                              : p.type === 'usb'
                              ? 'border-amber-300 dark:border-amber-800'
                              : selected
                              ? 'border-[#0052CC] bg-blue-50 dark:bg-blue-950/60 ring-1 ring-[#0052CC]'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900';
                          return (
                            <button
                              key={p.partitionNumber}
                              disabled={!clickable}
                              onClick={() => clickable && setTargetDrive(p.driveLetter)}
                              className={`flex-1 min-w-[88px] p-2 rounded-lg border text-left transition-all ${badgeColor} ${
                                clickable ? 'cursor-pointer hover:border-[#0052CC]' : 'opacity-70 cursor-default'
                              }`}
                            >
                              <div className="text-[11px] font-bold truncate">
                                {p.label} {p.driveLetter ? `(${p.driveLetter})` : ''}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                {p.sizeGB} GB · {p.fileSystem}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* MIDDLE COLUMN: POST-INSTALL APPS + OFFICE ODT + CUSTOM .EXE/.MSI */}
            <div className="xl:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="font-bold text-xs">
                  Phần mềm sau cài đặt{' '}
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-[#0052CC] dark:text-blue-300">
                    {selectedApps.size + (installOfficeOdt ? 1 : 0) + (enableDotNet35 ? 1 : 0) + customInstallers.length}
                  </span>
                </div>
                <button
                  onClick={async () => {
                    const files = await window.winkit.dialog.pickInstallers();
                    if (files.length > 0) setCustomInstallers((prev) => Array.from(new Set([...prev, ...files])));
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
                >
                  <Plus className="w-3 h-3" /> Tệp .exe/.msi
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  value={appSearch}
                  onChange={(e) => setAppSearch(e.target.value)}
                  placeholder="Tìm phần mềm (Chrome, Zalo, WinRAR, UltraViewer)..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-1 text-[11px]">
                {(
                  [
                    ['all', 'Tất cả'],
                    ['selected', 'Đã chọn'],
                    ['office', 'Văn phòng'],
                    ['browser', 'Web & Chat'],
                    ['remote', 'Remote'],
                    ['util', 'Tiện ích'],
                    ['media', 'Media & Dev'],
                  ] as const
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    onClick={() => setAppCat(id)}
                    className={`px-2 py-0.5 rounded-md font-semibold ${
                      appCat === id
                        ? 'bg-[#0052CC] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {/* Microsoft Office ODT Featured Card */}
              <label className="p-2.5 rounded-xl border border-orange-200 dark:border-orange-900 bg-orange-50/50 dark:bg-orange-950/20 flex items-center justify-between gap-2 cursor-pointer text-xs">
                <div>
                  <div className="font-bold text-orange-800 dark:text-orange-300">
                    Microsoft Office LTSC 2024 (ODT)
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Tự động tải & cài ngầm chính chủ từ Microsoft CDN
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={installOfficeOdt}
                  onChange={(e) => setInstallOfficeOdt(e.target.checked)}
                />
              </label>

              {/* Apps Grid */}
              <div className="grid grid-cols-2 gap-1.5 max-h-[290px] overflow-y-auto pr-0.5">
                <label className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <span className="truncate">.NET Framework 3.5</span>
                  <input
                    type="checkbox"
                    checked={enableDotNet35}
                    onChange={(e) => setEnableDotNet35(e.target.checked)}
                  />
                </label>
                {filteredApps.map((app) => {
                  const on = selectedApps.has(app.wingetId);
                  return (
                    <label
                      key={app.id}
                      className={`p-2 rounded-lg border flex items-center justify-between gap-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                        on
                          ? 'border-blue-300 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <span className="truncate">{app.name}</span>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() =>
                          setSelectedApps((prev) => {
                            const next = new Set(prev);
                            if (next.has(app.wingetId)) next.delete(app.wingetId);
                            else next.add(app.wingetId);
                            return next;
                          })
                        }
                      />
                    </label>
                  );
                })}
              </div>

              {customInstallers.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400">
                    TỆP CÀI RIÊNG ({customInstallers.length}):
                  </div>
                  {customInstallers.map((f) => (
                    <div key={f} className="flex items-center justify-between text-[11px] font-mono">
                      <span className="truncate">{f.split('\\').pop()}</span>
                      <button
                        onClick={() => setCustomInstallers((prev) => prev.filter((x) => x !== f))}
                        className="text-rose-500 p-0.5"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: BLOATWARE & POST-INSTALL WINDOWS TWEAKS */}
            <div className="xl:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-xs">Bloatware & Tùy chỉnh Windows</div>
                <button
                  onClick={handleScanIso}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0052CC] text-white text-[11px] font-semibold"
                >
                  <FolderOpen className="w-3 h-3" /> Quét ISO
                </button>
              </div>

              {isoPath && (
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-[11px] space-y-1">
                  <div className="font-mono truncate text-blue-600 dark:text-blue-400">{isoPath}</div>
                  {editions.length > 0 && (
                    <select
                      value={editionIndex}
                      onChange={(e) => setEditionIndex(Number(e.target.value))}
                      className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px]"
                    >
                      {editions.map((ed) => (
                        <option key={ed.index} value={ed.index}>
                          #{ed.index} {ed.name} ({ed.sizeGB} GB)
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs font-semibold">
                <button
                  onClick={() => setRightTab('bloat')}
                  className={`py-1 rounded-md ${
                    rightTab === 'bloat'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Bloatware ({removeBloat.size}/{BLOATWARE_LIST.length})
                </button>
                <button
                  onClick={() => setRightTab('tweaks')}
                  className={`py-1 rounded-md ${
                    rightTab === 'tweaks'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Tùy chỉnh Win ({enabledTweaks.size}/{POST_TWEAKS.length})
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  value={rightSearch}
                  onChange={(e) => setRightSearch(e.target.value)}
                  placeholder="Tìm nhanh..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                />
                {rightTab === 'bloat' && (
                  <>
                    <button
                      onClick={() => setRemoveBloat(new Set(BLOATWARE_LIST.map((b) => b.id)))}
                      className="px-2 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-semibold"
                    >
                      Gỡ hết
                    </button>
                    <button
                      onClick={() => setRemoveBloat(new Set())}
                      className="px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
                    >
                      Giữ hết
                    </button>
                  </>
                )}
              </div>

              <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-0.5">
                {rightTab === 'tweaks'
                  ? filteredTweaks.map((t) => {
                      const on = enabledTweaks.has(t.id);
                      return (
                        <div
                          key={t.id}
                          onClick={() =>
                            setEnabledTweaks((prev) => {
                              const next = new Set(prev);
                              if (next.has(t.id)) next.delete(t.id);
                              else next.add(t.id);
                              return next;
                            })
                          }
                          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{t.name}</div>
                            <div className="text-[10px] text-slate-500 truncate">{t.desc}</div>
                          </div>
                          <span
                            className={`w-8 h-4 rounded-full p-0.5 shrink-0 transition-colors ${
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
                    })
                  : filteredBloat.map((b) => {
                      const willRemove = removeBloat.has(b.id);
                      return (
                        <div
                          key={b.id}
                          onClick={() =>
                            setRemoveBloat((prev) => {
                              const next = new Set(prev);
                              if (next.has(b.id)) next.delete(b.id);
                              else next.add(b.id);
                              return next;
                            })
                          }
                          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold flex items-center gap-1.5">
                              <span className="truncate">{b.name}</span>
                              <span
                                className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                  willRemove
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {willRemove ? 'Tự gỡ' : 'Giữ lại'}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">{b.desc}</div>
                          </div>
                          <span
                            className={`w-8 h-4 rounded-full p-0.5 shrink-0 transition-colors ${
                              !willRemove ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          >
                            <span
                              className={`block w-3 h-3 rounded-full bg-white transition-transform ${
                                !willRemove ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </span>
                        </div>
                      );
                    })}
              </div>
            </div>
          </div>

          {/* BOTTOM ACTION BAR */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">Phân vùng đích đã chọn</div>
                <div className="font-bold text-emerald-600">
                  ✓ {selectedPartitionInfo ? `${selectedPartitionInfo.freeGB} GB trống (Ổ ${targetDrive})` : `Ổ ${targetDrive}`}
                </div>
              </div>
              <select
                value={deployMode}
                onChange={(e) => setDeployMode(e.target.value as typeof deployMode)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="apply-current-pc">Chế độ 1: Áp dụng ngay Phần mềm + Debloat + Tùy chỉnh lên máy này</option>
                <option value="export-usb-oem">Chế độ 2: Xuất bộ Auto-Install (autounattend.xml + $OEM$) ra USB</option>
                <option value="deploy-partition">Chế độ 3: Bung cài Windows mới từ ISO sang phân vùng đích (khác C:)</option>
              </select>
            </div>

            <button
              onClick={handleStartAutoInstall}
              disabled={running}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0052CC] to-indigo-600 hover:from-[#0043A8] hover:to-indigo-700 text-white text-xs font-extrabold shadow-md disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              {running ? 'ĐANG THỰC THI...' : 'BẮT ĐẦU CÀI ĐẶT WINDOWS →'}
            </button>
          </div>
        </>
      )}

      {/* TAB 2: PRE-INSTALL BACKUP */}
      {topTab === 'backup' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-2xl">
          <div className="font-bold text-sm">Sao Lưu Dữ Liệu Quan Trọng Trước Khi Cài Lại Windows (1-Click)</div>
          <p className="text-xs text-slate-500">
            Tự động sao chép toàn bộ thư mục người dùng, mật khẩu Wi-Fi đã lưu và bộ Driver sang ổ D:/E: hoặc USB để không bị mất dữ liệu khi format ổ C.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {(
              [
                ['desktop', 'Thư mục Desktop'],
                ['documents', 'Thư mục Documents'],
                ['downloads', 'Thư mục Downloads'],
                ['pictures', 'Thư mục Pictures'],
                ['drivers', 'Toàn bộ Driver gốc'],
                ['wifi', 'Mật khẩu Wi-Fi đã lưu'],
              ] as const
            ).map(([k, lbl]) => (
              <label key={k} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={bkOpts[k]}
                  onChange={(e) => setBkOpts({ ...bkOpts, [k]: e.target.checked })}
                />
                {lbl}
              </label>
            ))}
          </div>
          <button
            onClick={async () => {
              const dir = await window.winkit.dialog.pickFolder('Chọn ổ D:/E: hoặc USB lưu bản sao lưu trước khi cài');
              if (!dir) return;
              onOpenLog();
              const res = await window.winkit.autoinstall.runPreBackup(dir, bkOpts);
              setToast(res.message);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-bold"
          >
            <Archive className="w-4 h-4" /> Chọn ổ đích & Bắt đầu sao lưu ngay
          </button>
        </div>
      )}

      {/* TAB 3: REMOTE HANDOFF (AUTO ID / PASSWORD) */}
      {topTab === 'remote' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm">Liên Kết Gửi ID & Mật Khẩu Điều Khiển Từ Xa Tự Động</div>
            <button
              onClick={() => window.winkit.autoinstall.getRemoteIds().then(setRemoteIds)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Quét lại ID
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <div className="text-slate-400">AnyDesk ID</div>
              <div className="font-mono font-bold text-sm mt-0.5">{remoteIds?.anydeskId || 'Chưa cài'}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <div className="text-slate-400">UltraViewer ID</div>
              <div className="font-mono font-bold text-sm mt-0.5">{remoteIds?.ultraviewerId || 'Chưa cài'}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <div className="text-slate-400">RustDesk ID</div>
              <div className="font-mono font-bold text-sm mt-0.5">{remoteIds?.rustdeskId || 'Chưa cài'}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <div className="text-slate-400">TeamViewer ID</div>
              <div className="font-mono font-bold text-sm mt-0.5">{remoteIds?.teamviewerId || 'Chưa cài'}</div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <input
              value={remotePass}
              onChange={(e) => setRemotePass(e.target.value)}
              placeholder="Nhập mật khẩu UltraViewer / AnyDesk (tùy chọn)..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={tgToken}
                onChange={(e) => setTgToken(e.target.value)}
                placeholder="Telegram Bot Token (tùy chọn gửi tự động)"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-mono"
              />
              <input
                value={tgChatId}
                onChange={(e) => setTgChatId(e.target.value)}
                placeholder="Telegram Chat ID của KTV"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={async () => {
                  await window.winkit.system.copyText(remoteSummaryText);
                  setToast('Đã sao chép toàn bộ ID/Pass vào Clipboard để gửi Zalo/Telegram!');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-semibold"
              >
                <Copy className="w-3.5 h-3.5" /> Sao chép ID/Pass
              </button>
              <button
                onClick={async () => {
                  onOpenLog();
                  const res = await window.winkit.autoinstall.sendTelegram(tgToken, tgChatId, remoteSummaryText);
                  setToast(res.message);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0052CC] text-white font-semibold"
              >
                <Send className="w-3.5 h-3.5" /> Gửi tự động qua Telegram Bot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
