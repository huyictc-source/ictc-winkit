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
import { LogDrawer } from './components/LogDrawer';
import { IctcLogo } from './components/IctcLogo';

type TabId =
  | 'dashboard'
  | 'apps'
  | 'tweaks'
  | 'syspro'
  | 'repair'
  | 'cleaner'
  | 'office'
  | 'driver'
  | 'hwtest'
  | 'install'
  | 'phone';

interface NavItem {
  id: TabId;
  label: string;
  icon: React.ReactNode;
}

const MAIN_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Tổng Quan Hệ Thống', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'install', label: 'Cài Win · ISO · USB', icon: <Disc className="w-4 h-4" /> },
  { id: 'apps', label: 'Kho 55+ Phần Mềm', icon: <Package className="w-4 h-4" /> },
  { id: 'tweaks', label: 'Tối Ưu & Preset', icon: <Sliders className="w-4 h-4" /> },
  { id: 'syspro', label: 'Wi-Fi · DNS · Debloat', icon: <Sparkles className="w-4 h-4" /> },
];

const REPAIR_NAV: NavItem[] = [
  { id: 'repair', label: 'Sửa Lỗi & Máy In LAN', icon: <Wrench className="w-4 h-4" /> },
  { id: 'office', label: 'Office & Font VN', icon: <FileText className="w-4 h-4" /> },
  { id: 'driver', label: 'Driver · SMART · BitLocker', icon: <HardDrive className="w-4 h-4" /> },
  { id: 'cleaner', label: 'Dọn Rác & Ổ Đĩa', icon: <Trash2 className="w-4 h-4" /> },
  { id: 'hwtest', label: 'Test Phần Cứng', icon: <MonitorCheck className="w-4 h-4" /> },
  { id: 'phone', label: 'Liên Kết Điện Thoại', icon: <Smartphone className="w-4 h-4" /> },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null);
  const [loadingSys, setLoadingSys] = useState(true);
  const [logs, setLogs] = useState<LogMessage[]>([]);
  const [logOpen, setLogOpen] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateState, setUpdateState] = useState<{
    status: string;
    currentVersion: string;
    latestVersion: string;
    percent: number;
    message: string;
  } | null>(null);

  const updateReady = updateState?.status === 'downloaded';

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
      <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
        {title}
      </div>
      {items.map((item) => {
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              active
                ? 'bg-[#EFF6FF] text-[#0052CC] font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {active && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#0052CC]" />
            )}
            <span className={active ? 'text-[#0052CC]' : 'text-slate-400'}>{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="h-screen w-screen flex bg-[#F8FAFC] overflow-hidden">
      {/* Flat Modern Sidebar (UI/UX Pro Max) */}
      <aside className="w-60 bg-white flex flex-col shrink-0 border-r border-slate-200">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-3">
          <IctcLogo size={36} className="shrink-0" />
          <div className="min-w-0">
            <div className="font-extrabold text-sm tracking-tight text-slate-900 leading-tight">
              ICTC WinKit
            </div>
            <div className="text-[11px] text-slate-500 truncate">Technician Suite v1.1</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {renderNavGroup('Điều khiển chính', MAIN_NAV)}
          {renderNavGroup('Công cụ KTV Pro', REPAIR_NAV)}
        </nav>

        <div className="px-4 py-2.5 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between bg-slate-50">
          <span className="font-medium">ICTC Open Source</span>
          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
            MIT Free
          </span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Flat Crisp Topbar */}
        <header className="h-12 bg-white border-b border-slate-200 px-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 text-xs text-slate-600 min-w-0">
            <span className="font-bold text-slate-900">
              {sysInfo ? sysInfo.computerName : 'ICTC WinKit'}
            </span>
            {sysInfo && (
              <>
                <span className="text-slate-300">/</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[11px]">
                  {sysInfo.bootMode} · {sysInfo.partitionStyle}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[11px]">
                  {sysInfo.ramTotalGB} GB RAM
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {sysInfo && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                  sysInfo.isAdmin
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {sysInfo.isAdmin ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" /> Administrator
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" /> Standard User
                  </>
                )}
              </span>
            )}
            <button
              onClick={handleCheckUpdate}
              disabled={checkingUpdate}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                updateReady
                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
              title="Kiểm tra & cập nhật phiên bản mới"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
              {updateReady ? 'Cài bản mới ngay' : 'Cập nhật'}
            </button>
            <button
              onClick={() => setLogOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                logOpen
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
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
            <div className="bg-[#EFF6FF] border-b border-blue-200 px-5 py-2 flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-[#0052CC] font-medium flex items-center gap-2">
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
          {activeTab === 'apps' && <AppsPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'tweaks' && <TweaksPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'syspro' && <SysProPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'repair' && <RepairPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'office' && <OfficePage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'driver' && (
            <DriverDiskPage volumes={sysInfo?.volumes ?? []} onOpenLog={() => setLogOpen(true)} />
          )}
          {activeTab === 'cleaner' && (
            <CleanerPage volumes={sysInfo?.volumes ?? []} onOpenLog={() => setLogOpen(true)} />
          )}
          {activeTab === 'hwtest' && <HardwareTestPage />}
          {activeTab === 'install' && <InstallBootPage onOpenLog={() => setLogOpen(true)} />}
          {activeTab === 'phone' && <PhoneLinkPage onOpenLog={() => setLogOpen(true)} />}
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
