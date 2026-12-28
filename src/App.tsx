import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Sliders,
  Wrench,
  Trash2,
  FileText,
  HardDrive,
  Disc,
  MonitorCheck,
  Smartphone,
  ShieldCheck,
  ShieldAlert,
  Terminal,
  Sparkles,
  RefreshCw,
  Rocket,
  Network,
  Cog,
  Globe,
  Sun,
  Moon,
  Power,
} from 'lucide-react';
import { LogMessage, SystemInfo } from './types';
import { DashboardPage } from './pages/DashboardPage';
import { AppsPage } from './pages/AppsPage';
import { TweaksPage } from './pages/TweaksPage';
import { RepairPage } from './pages/RepairPage';
import { CleanerPage } from './pages/CleanerPage';
import { OfficePage } from './pages/OfficePage';
import { DriverDiskPage } from './pages/DriverDiskPage';
import { HardwareTestPage } from './pages/HardwareTestPage';
import { InstallBootPage } from './pages/InstallBootPage';
import { PhoneLinkPage } from './pages/PhoneLinkPage';
import { SysProPage } from './pages/SysProPage';
import { UninstallStartupPage } from './pages/UninstallStartupPage';
import { NetworkManagerPage } from './pages/NetworkManagerPage';
import { WinUtilsPage } from './pages/WinUtilsPage';
import { BrowserBackupPage } from './pages/BrowserBackupPage';
import { SecurityExpertPage } from './pages/SecurityExpertPage';
import { WinPeStudioPage } from './pages/WinPeStudioPage';
import { OsDeployAdminPage } from './pages/OsDeployAdminPage';
import { AutoInstallPage } from './pages/AutoInstallPage';
import { WindowsUpdateRemovalPage } from './pages/WindowsUpdateRemovalPage';
import { LogDrawer } from './components/LogDrawer';
import { IctcLogo } from './components/IctcLogo';

type TabId =
  | 'dashboard'
  | 'autoinstall'
  | 'hwtest'
  | 'winpe'
  | 'install'
  | 'osdeploy'
  | 'startup'
  | 'security'
  | 'driver'
  | 'repair'
  | 'netmgr'
  | 'syspro'
  | 'winutils'
  | 'winupd'
  | 'cleaner'
  | 'tweaks'
  | 'phone'
  | 'office'
  | 'browser'
  | 'apps';

interface NavItem {
  id: TabId;
  label: string;
  icon: React.ReactNode;
}

const SYSTEM_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Check Cấu Hình', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'autoinstall', label: 'Auto Cài Win (WSAP)', icon: <Disc className="w-4 h-4" /> },
  { id: 'hwtest', label: 'Test Phần Cứng (8)', icon: <MonitorCheck className="w-4 h-4" /> },
  { id: 'winpe', label: 'WinPE & USB Studio', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'install', label: 'Cài Win · ISO · USB', icon: <Disc className="w-4 h-4" /> },
  { id: 'osdeploy', label: 'Ghost · OS · Tài Khoản', icon: <HardDrive className="w-4 h-4" /> },
  { id: 'startup', label: 'Startup & Gỡ App', icon: <Rocket className="w-4 h-4" /> },
  { id: 'security', label: 'Bảo Mật & Chuyên Gia', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'driver', label: 'Driver · BitLocker · EFS', icon: <HardDrive className="w-4 h-4" /> },
];

const NETWORK_NAV: NavItem[] = [
  { id: 'repair', label: 'Fix Máy In · IP Scan', icon: <Wrench className="w-4 h-4" /> },
  { id: 'netmgr', label: 'IP · Firewall · Server', icon: <Network className="w-4 h-4" /> },
  { id: 'syspro', label: 'Wi-Fi · DNS · Debloat', icon: <Sparkles className="w-4 h-4" /> },
];

const UTILS_NAV: NavItem[] = [
  { id: 'winutils', label: 'Tiện Ích Win & Log', icon: <Cog className="w-4 h-4" /> },
  { id: 'winupd', label: 'Win Update & Gỡ Sâu', icon: <RefreshCw className="w-4 h-4" /> },
  { id: 'cleaner', label: 'Dọn Rác & Ổ Đĩa', icon: <Trash2 className="w-4 h-4" /> },
  { id: 'tweaks', label: 'Tối Ưu & Preset', icon: <Sliders className="w-4 h-4" /> },
  { id: 'phone', label: 'Liên Kết Điện Thoại', icon: <Smartphone className="w-4 h-4" /> },
];

const SOFTWARE_NAV: NavItem[] = [
  { id: 'office', label: 'Office ODT & Font VN', icon: <FileText className="w-4 h-4" /> },
  { id: 'browser', label: 'Browser & Bản Quyền', icon: <Globe className="w-4 h-4" /> },
  { id: 'apps', label: 'Kho 55+ Phần Mềm', icon: <Package className="w-4 h-4" /> },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null);
  const [loadingSys, setLoadingSys] = useState(true);
  const [logs, setLogs] = useState<LogMessage[]>([]);
  const [logOpen, setLogOpen] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);
  const [autoStart, setAutoStart] = useState(false);
  const [updateState, setUpdateState] = useState<{
    status: string;
    currentVersion: string;
    latestVersion: string;
    percent: number;
    message: string;
  } | null>(null);

  const updateReady = updateState?.status === 'downloaded';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const handleZoomChange = async (pct: number) => {
    setZoomPct(pct);
    await window.winkit.app.setZoom(pct / 100);
  };

  const handleToggleAutoStart = async () => {
    const next = await window.winkit.app.setAutoStart(!autoStart);
    setAutoStart(next);
  };

  const handleCheckUpdate = async () => {
    if (updateReady) {
      await window.winkit.updater.installNow();
      return;
    }
    setCheckingUpdate(true);
    setLogOpen(true);
    try {
      await window.winkit.updater.check();
    } finally {
      setCheckingUpdate(false);
    }
  };

  const loadSystemInfo = async () => {
    setLoadingSys(true);
    try {
      const info = await window.winkit.system.getInfo();
      setSysInfo(info);
    } catch (err) {
      console.error('Failed to load system info:', err);
    } finally {
      setLoadingSys(false);
    }
  };

  useEffect(() => {
    loadSystemInfo();
    window.winkit.app.getAutoStart().then(setAutoStart).catch(() => {});
    const unsubLog = window.winkit.onLog((entry) => {
      setLogs((prev) => [...prev.slice(-400), entry]);
    });
    const unsubUpd = window.winkit.updater.onState((st) => {
      setUpdateState(st);
    });
    return () => {
      unsubLog();
      unsubUpd();
    };
  }, []);

  const handleQuickFixLan = async () => {
    setLogOpen(true);
    await window.winkit.repair.runTask('fix-lan-share-printer');
  };

  const renderNavGroup = (title: string, items: NavItem[]) => (
    <div className="space-y-0.5">
      <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
        {title}
      </div>
      {items.map((item) => {
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`relative w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              active
                ? 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#0052CC] dark:text-blue-400 font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {active && (
              <span className="absolute left-0 top-1 bottom-1 w-[3px] rounded-r bg-[#0052CC]" />
            )}
            <span className={active ? 'text-[#0052CC] dark:text-blue-400' : 'text-slate-400'}>
              {item.icon}
            </span>
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="h-screen w-screen flex bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 bg-white dark:bg-slate-900 flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <IctcLogo size={34} className="shrink-0" />
          <div className="min-w-0">
            <div className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white leading-tight">
              ICTC WinKit
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              IT Toolkit Pro v1.6 · 45+ Modules
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {renderNavGroup('1. Hệ Thống & Cấu Hình', SYSTEM_NAV)}
          {renderNavGroup('2. Mạng & Máy In', NETWORK_NAV)}
          {renderNavGroup('3. Tiện Ích Windows', UTILS_NAV)}
          {renderNavGroup('4. Sao Lưu & Phần Mềm', SOFTWARE_NAV)}
        </nav>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between bg-slate-50 dark:bg-slate-900/80">
          <span className="font-medium">ICTC Open Source</span>
          <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-semibold">
            MIT Free
          </span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-12 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between shrink-0 gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 min-w-0">
            <span className="font-bold text-slate-900 dark:text-white truncate">
              {sysInfo ? sysInfo.computerName : 'ICTC WinKit'}
            </span>
            {sysInfo && (
              <>
                <span className="text-slate-300 dark:text-slate-700">/</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-[11px] hidden md:inline">
                  {sysInfo.bootMode} · {sysInfo.partitionStyle}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-[11px] hidden lg:inline">
                  {sysInfo.ramTotalGB} GB RAM
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Auto-start toggle */}
            <button
              onClick={handleToggleAutoStart}
              title="Bật/Tắt tự khởi động cùng Windows"
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                autoStart
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Power className="w-3 h-3" />
              <span className="hidden xl:inline">Cùng Win</span>
            </button>

            {/* Zoom selector */}
            <select
              value={zoomPct}
              onChange={(e) => handleZoomChange(Number(e.target.value))}
              title="Tỷ lệ hiển thị (Zoom)"
              className="px-1.5 py-1 rounded-md text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              <option value={70}>70%</option>
              <option value={80}>80%</option>
              <option value={90}>90%</option>
              <option value={100}>100%</option>
            </select>

            {/* Light / Dark toggle */}
            <button
              onClick={() => setDarkMode((v) => !v)}
              title={darkMode ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối'}
              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {sysInfo && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border ${
                  sysInfo.isAdmin
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                }`}
              >
                {sysInfo.isAdmin ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" /> Admin
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" /> User
                  </>
                )}
              </span>
            )}

            <button
              onClick={handleCheckUpdate}
              disabled={checkingUpdate}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border transition-colors ${
                updateReady
                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
              title="Kiểm tra & cập nhật phiên bản mới"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{updateReady ? 'Cài mới' : 'Update'}</span>
            </button>

            <button
              onClick={() => setLogOpen((v) => !v)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                logOpen
                  ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              Log ({logs.length})
            </button>
          </div>
        </header>

        {/* Auto-Update Notification Banner */}
        {updateState &&
          (updateState.status === 'available' ||
            updateState.status === 'downloading' ||
            updateState.status === 'downloaded') && (
            <div className="bg-[#EFF6FF] dark:bg-blue-950/60 border-b border-blue-200 dark:border-blue-800 px-5 py-2 flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-[#0052CC] dark:text-blue-300 font-medium flex items-center gap-2">
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    updateState.status === 'downloading' ? 'animate-spin' : ''
                  }`}
                />
                <span>{updateState.message}</span>
              </div>
              {updateState.status === 'downloaded' && (
                <button
                  onClick={() => window.winkit.updater.installNow()}
                  className="px-3 py-1 rounded-md bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-semibold shrink-0"
                >
                  Khởi động lại & Cài v{updateState.latestVersion}
                </button>
              )}
            </div>
          )}

        {/* Active Page */}
        <main className="flex-1 overflow-y-auto p-5">
          {activeTab === 'dashboard' && (
            <DashboardPage
              sysInfo={sysInfo}
              loading={loadingSys}
              onRefresh={loadSystemInfo}
              onNavigate={(tab) => setActiveTab(tab as TabId)}
              onQuickFixLan={handleQuickFixLan}
            />
          )}
          {activeTab === 'autoinstall' && (
            <AutoInstallPage sysInfo={sysInfo} onOpenLog={() => setLogOpen(true)} />
          )}
          {activeTab === 'hwtest' && <HardwareTestPage />}
          {activeTab === 'winpe' && (
            <WinPeStudioPage sysInfo={sysInfo} onOpenLog={() => setLogOpen(true)} />
          )}
          {activeTab === 'install' && <InstallBootPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'osdeploy' && <OsDeployAdminPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'startup' && <UninstallStartupPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'security' && <SecurityExpertPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'driver' && (
            <DriverDiskPage volumes={sysInfo?.volumes ?? []} onOpenLog={() => setLogOpen(true)} />
          )}
          {activeTab === 'repair' && <RepairPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'netmgr' && <NetworkManagerPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'syspro' && <SysProPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'winutils' && <WinUtilsPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'winupd' && <WindowsUpdateRemovalPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'cleaner' && (
            <CleanerPage volumes={sysInfo?.volumes ?? []} onOpenLog={() => setLogOpen(true)} />
          )}
          {activeTab === 'tweaks' && <TweaksPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'phone' && <PhoneLinkPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'office' && <OfficePage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'browser' && <BrowserBackupPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'apps' && <AppsPage onOpenLog={() => setLogOpen(true)} />}
        </main>

        <LogDrawer
          logs={logs}
          open={logOpen}
          onToggle={() => setLogOpen((v) => !v)}
          onClear={() => setLogs([])}
        />
      </div>
    </div>
  );
}
