import React, { useEffect, useState } from 'react';
import {
  Shield,
  Wrench,
  Menu,
  Laptop,
  FileJson,
  RefreshCw,
  ExternalLink,
  Download,
  Upload,
  Play,
  Globe,
} from 'lucide-react';
import { LaptopPowerConfig, SecurityExpertStatus, TechProfileConfig } from '../types';

interface Props {
  onOpenLog: () => void;
}

const ADMIN_TOOLS = [
  { key: 'gpedit', label: 'Group Policy (gpedit)' },
  { key: 'regedit', label: 'Registry Editor' },
  { key: 'eventvwr', label: 'Event Viewer' },
  { key: 'resmon', label: 'Resource Monitor' },
  { key: 'perfmon', label: 'Performance Monitor' },
  { key: 'taskmgr', label: 'Task Manager' },
  { key: 'devmgmt', label: 'Device Manager' },
  { key: 'diskmgmt', label: 'Disk Management' },
  { key: 'services', label: 'Services (services.msc)' },
  { key: 'ncpa', label: 'Network Connections' },
  { key: 'appwiz', label: 'Programs & Features' },
  { key: 'cmd', label: 'Command Prompt' },
];

const CONTEXT_ITEMS = [
  { id: 'share', label: 'Modern Share (Chia sẻ Win 10/11)' },
  { id: 'give-access', label: 'Give access to (Chia sẻ nhanh)' },
  { id: 'cast-device', label: 'Cast to Device (Truyền lên TV/Thiết bị)' },
  { id: 'include-library', label: 'Include in library (Thêm vào thư viện)' },
  { id: 'restore-prev', label: 'Restore previous versions' },
  { id: 'pin-start', label: 'Pin to Start (Ghim vào Start)' },
];

export const SecurityExpertPage: React.FC<Props> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<'security' | 'expert' | 'context' | 'laptop' | 'profile'>('security');
  const [status, setStatus] = useState<SecurityExpertStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Laptop Power
  const [powerCfg, setPowerCfg] = useState<LaptopPowerConfig>({
    screenAcMin: 15,
    screenDcMin: 5,
    sleepAcMin: 30,
    sleepDcMin: 15,
    batterySaverPct: 20,
    fastStartup: false,
  });

  // Tech Profile (.json)
  const [profileName, setProfileName] = useState('Chuan_Van_Phong_ICTC');
  const [profileSec, setProfileSec] = useState({
    disableSmbv1: true,
    blockWsh: false,
    blockPublicPorts: true,
    hardenEdge: true,
    hardenChrome: true,
    hardenFirefox: false,
  });
  const [profileExp, setProfileExp] = useState({
    disableSysMain: true,
    disableWSearch: false,
    disableFastStartup: true,
  });
  const [loadedProfile, setLoadedProfile] = useState<TechProfileConfig | null>(null);
  const [applyingProfile, setApplyingProfile] = useState(false);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const st = await window.winkit.sec.getStatus();
      setStatus(st);
      setPowerCfg((prev) => ({ ...prev, fastStartup: st.fastStartupEnabled }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const runAndRefresh = async (fn: () => Promise<{ ok: boolean; message: string }>) => {
    onOpenLog();
    const res = await fn();
    setToast(res.message);
    await loadStatus();
  };

  const handleExportProfile = async () => {
    const profile: TechProfileConfig = {
      name: profileName || 'WinKit_Profile',
      createdAt: new Date().toISOString(),
      tweakIds: [
        'disable-telemetry',
        'disable-bing-search',
        'show-file-extensions',
        'classic-context-menu',
        'disable-consumer-tips',
        'disable-delivery-optimization-p2p',
      ],
      security: profileSec,
      expert: profileExp,
    };
    const res = await window.winkit.sec.exportProfileJson(profile);
    setToast(res.message);
  };

  const handleImportProfile = async () => {
    const p = await window.winkit.sec.importProfileJson();
    if (!p) return;
    setLoadedProfile(p);
    setProfileName(p.name);
    if (p.security) setProfileSec(p.security);
    if (p.expert) setProfileExp(p.expert);
    setToast(`Đã nạp hồ sơ "${p.name}". Bấm "Áp dụng toàn bộ hồ sơ ngay" để thực thi.`);
  };

  const handleApplyProfileNow = async () => {
    setApplyingProfile(true);
    onOpenLog();
    try {
      const tweaksToApply = loadedProfile?.tweakIds?.length
        ? loadedProfile.tweakIds
        : [
            'disable-telemetry',
            'disable-bing-search',
            'show-file-extensions',
            'classic-context-menu',
            'disable-consumer-tips',
            'disable-delivery-optimization-p2p',
          ];
      await window.winkit.tweaks.apply(tweaksToApply, 'apply');
      if (profileSec.disableSmbv1) await window.winkit.sec.setSmbv1Disabled(true);
      if (profileSec.blockWsh) await window.winkit.sec.setBlockWsh(true);
      if (profileSec.blockPublicPorts) await window.winkit.sec.setBlockPublicPorts(true);
      if (profileSec.hardenEdge) await window.winkit.sec.hardenBrowser('edge', true);
      if (profileSec.hardenChrome) await window.winkit.sec.hardenBrowser('chrome', true);
      if (profileSec.hardenFirefox) await window.winkit.sec.hardenBrowser('firefox', true);
      if (profileExp.disableSysMain) await window.winkit.sec.setExpertToggle('sysmain', false);
      if (profileExp.disableWSearch) await window.winkit.sec.setExpertToggle('wsearch', false);
      if (profileExp.disableFastStartup) {
        await window.winkit.tweaks.apply(['disable-fast-startup'], 'apply');
      }
      setToast(`✓ Đã áp dụng toàn bộ hồ sơ "${profileName}" thành công!`);
      await loadStatus();
    } finally {
      setApplyingProfile(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Bảo Mật Hardening, Chuyên Gia KTV, Context Menu & Hồ Sơ Preset
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chống Ransomware SMBv1/WSH, Browser Hardening, Fix 100% Disk (SysMain/WSearch), Driver Test Mode, tùy biến Menu chuột phải, Pin Laptop & Xuất/Nhập Profile .JSON.
          </p>
        </div>

        <button
          onClick={loadStatus}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-slate-200/80 dark:bg-slate-800 p-1.5 rounded-xl">
        {[
          { id: 'security', label: 'Bảo mật & Hardening', icon: <Shield className="w-3.5 h-3.5" /> },
          { id: 'expert', label: 'Chuyên gia KTV', icon: <Wrench className="w-3.5 h-3.5" /> },
          { id: 'context', label: 'Menu Chuột Phải', icon: <Menu className="w-3.5 h-3.5" /> },
          { id: 'laptop', label: 'Laptop & Pin', icon: <Laptop className="w-3.5 h-3.5" /> },
          { id: 'profile', label: 'Hồ Sơ Preset (.JSON)', icon: <FileJson className="w-3.5 h-3.5" /> },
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

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 flex items-center justify-between">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-[11px] font-bold">
            Đóng
          </button>
        </div>
      )}

      {/* 1. SECURITY HARDENING */}
      {subTab === 'security' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="font-bold text-sm">Chống Ransomware (Tắt SMBv1)</div>
                <p className="text-xs text-slate-500 mt-1">
                  Vô hiệu hóa giao thức SMBv1 cũ (lỗ hổng WannaCry / EternalBlue) trong LAN.
                </p>
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${status?.smbv1Disabled ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {status?.smbv1Disabled ? 'Đã tắt SMBv1 (An toàn)' : 'Chưa tắt'}
                </span>
                <button
                  onClick={() => runAndRefresh(() => window.winkit.sec.setSmbv1Disabled(!status?.smbv1Disabled))}
                  className="px-3 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-semibold"
                >
                  {status?.smbv1Disabled ? 'Bật lại' : 'Tắt SMBv1'}
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="font-bold text-sm">Chặn Script Độc Hại (WSH)</div>
                <p className="text-xs text-slate-500 mt-1">
                  Vô hiệu hóa Windows Script Host (`.vbs`, `.js`, `.wsh`) ngăn virus USB/email tự chạy.
                </p>
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${status?.wshBlocked ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {status?.wshBlocked ? 'Đang chặn WSH' : 'Đang cho phép'}
                </span>
                <button
                  onClick={() => runAndRefresh(() => window.winkit.sec.setBlockWsh(!status?.wshBlocked))}
                  className="px-3 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-semibold"
                >
                  {status?.wshBlocked ? 'Mở lại' : 'Chặn WSH'}
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="font-bold text-sm">Chặn Port Nguy Hiểm (Public)</div>
                <p className="text-xs text-slate-500 mt-1">
                  Chặn inbound TCP 135, 139, 445 khi kết nối Wi-Fi công cộng (không ảnh hưởng LAN nội bộ Private).
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => runAndRefresh(() => window.winkit.sec.setBlockPublicPorts(true))}
                  className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Bật chặn
                </button>
                <button
                  onClick={() => runAndRefresh(() => window.winkit.sec.setBlockPublicPorts(false))}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  Gỡ rule
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="font-bold text-xs flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-blue-600" /> Browser Hardening Policy (Chặn Telemetry, Rò Rỉ WebRTC & Tracking)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(
                [
                  ['edge', 'Microsoft Edge'],
                  ['chrome', 'Google Chrome'],
                  ['firefox', 'Mozilla Firefox'],
                ] as const
              ).map(([id, label]) => (
                <div key={id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <span className="text-xs font-bold">{label}</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => runAndRefresh(() => window.winkit.sec.hardenBrowser(id, true))}
                      className="px-2.5 py-1 rounded-lg bg-[#0052CC] text-white text-[11px] font-semibold"
                    >
                      Bảo vệ
                    </button>
                    <button
                      onClick={() => runAndRefresh(() => window.winkit.sec.hardenBrowser(id, false))}
                      className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-[11px] font-semibold"
                    >
                      Gỡ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. EXPERT KTV TOOLS */}
      {subTab === 'expert' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              {
                id: 'sysmain' as const,
                title: 'SysMain (SuperFetch)',
                desc: 'Tắt để khắc phục lỗi 100% Disk trên máy HDD / SSD đời cũ.',
                active: !!status?.sysMainRunning,
              },
              {
                id: 'wsearch' as const,
                title: 'Windows Search Indexing',
                desc: 'Tắt lập chỉ mục nền để giảm tải CPU/Ổ cứng.',
                active: !!status?.wSearchRunning,
              },
              {
                id: 'uac' as const,
                title: 'User Account Control (UAC)',
                desc: 'Bật/Tắt hộp thoại hỏi quyền xác nhận khi cài phần mềm.',
                active: !!status?.uacEnabled,
              },
              {
                id: 'smartscreen' as const,
                title: 'Windows SmartScreen',
                desc: 'Bật/Tắt bộ lọc cảnh báo file .exe tải từ Internet.',
                active: !!status?.smartScreenEnabled,
              },
              {
                id: 'devmode' as const,
                title: 'Windows Developer Mode',
                desc: 'Mở khóa chế độ nhà phát triển (Sideload app, Symlink).',
                active: !!status?.devModeEnabled,
              },
              {
                id: 'testsigning' as const,
                title: 'Driver Signature Test Mode',
                desc: 'Cho phép cài driver máy in/thiết bị cũ không có chữ ký số WHQL.',
                active: !!status?.testSigningEnabled,
              },
            ].map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-sm">{item.title}</div>
                  <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${item.active ? 'text-emerald-600' : 'text-slate-500'}`}>
                    {item.active ? 'Đang BẬT' : 'Đang TẮT'}
                  </span>
                  <button
                    onClick={() => runAndRefresh(() => window.winkit.sec.setExpertToggle(item.id, !item.active))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white ${
                      item.active ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {item.active ? 'Tắt' : 'Bật'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="font-bold text-xs">Mở Nhanh 12 Công Cụ Quản Trị Windows</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {ADMIN_TOOLS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => window.winkit.sec.launchTool(t.key)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center justify-between"
                >
                  <span className="truncate">{t.label}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. CONTEXT MENU MANAGER */}
      {subTab === 'context' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm">Quản Lý Menu Chuột Phải Explorer (Shell Extensions)</div>
              <div className="text-xs text-slate-500">
                Ẩn bớt các mục thừa giúp menu chuột phải gọn gàng và phản hồi tức thì.
              </div>
            </div>
            <button
              onClick={() => runAndRefresh(() => window.winkit.repair.runTask('restart-explorer'))}
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
            >
              Khởi động lại Explorer
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {CONTEXT_ITEMS.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium">{c.label}</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => runAndRefresh(() => window.winkit.sec.setContextMenuHidden(c.id, true))}
                    className="px-3 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold"
                  >
                    Ẩn mục này
                  </button>
                  <button
                    onClick={() => runAndRefresh(() => window.winkit.sec.setContextMenuHidden(c.id, false))}
                    className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold"
                  >
                    Hiện lại
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. LAPTOP & POWER */}
      {subTab === 'laptop' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-2xl">
          <div className="font-bold text-sm">Tối Ưu Nguồn Điện & Pin Laptop (PowerCfg)</div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-slate-500">Tắt màn hình khi cắm sạc AC (phút, 0 = không tắt)</label>
              <input
                type="number"
                min={0}
                value={powerCfg.screenAcMin}
                onChange={(e) => setPowerCfg({ ...powerCfg, screenAcMin: Number(e.target.value) })}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-slate-500">Tắt màn hình khi dùng Pin (phút)</label>
              <input
                type="number"
                min={0}
                value={powerCfg.screenDcMin}
                onChange={(e) => setPowerCfg({ ...powerCfg, screenDcMin: Number(e.target.value) })}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-slate-500">Sleep khi cắm sạc AC (phút, 0 = không ngủ)</label>
              <input
                type="number"
                min={0}
                value={powerCfg.sleepAcMin}
                onChange={(e) => setPowerCfg({ ...powerCfg, sleepAcMin: Number(e.target.value) })}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-slate-500">Sleep khi dùng Pin (phút)</label>
              <input
                type="number"
                min={0}
                value={powerCfg.sleepDcMin}
                onChange={(e) => setPowerCfg({ ...powerCfg, sleepDcMin: Number(e.target.value) })}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-slate-500">Tự bật Battery Saver khi Pin dưới (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={powerCfg.batterySaverPct}
                onChange={(e) => setPowerCfg({ ...powerCfg, batterySaverPct: Number(e.target.value) })}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={powerCfg.fastStartup}
                  onChange={(e) => setPowerCfg({ ...powerCfg, fastStartup: e.target.checked })}
                />
                Bật Fast Startup (Hiberboot)
              </label>
            </div>
          </div>
          <button
            onClick={() => runAndRefresh(() => window.winkit.sec.applyLaptopPower(powerCfg))}
            className="px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-semibold"
          >
            Áp dụng cấu hình Pin & Nguồn ngay
          </button>
        </div>
      )}

      {/* 5. TECH PROFILE JSON EXPORT / IMPORT */}
      {subTab === 'profile' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-sm">Hồ Sơ Cấu Hình Kỹ Thuật Viên (Preset Profile `.JSON`)</div>
              <div className="text-xs text-slate-500">
                Xuất bộ thiết lập chuẩn ra file `.json` mang theo USB, cắm sang máy mới nạp vào và áp dụng 1-Click.
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleExportProfile}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Xuất .JSON
              </button>
              <button
                onClick={handleImportProfile}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                <Upload className="w-3.5 h-3.5" /> Nạp .JSON
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <div className="font-bold">Tên hồ sơ & Bảo mật</div>
              <input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-900"
              />
              {(
                [
                  ['disableSmbv1', 'Tắt SMBv1 (Chống Ransomware)'],
                  ['blockWsh', 'Chặn Script WSH (.vbs/.js)'],
                  ['blockPublicPorts', 'Chặn Port 135/139/445 trên Public Wi-Fi'],
                  ['hardenEdge', 'Hardening Microsoft Edge'],
                  ['hardenChrome', 'Hardening Google Chrome'],
                  ['hardenFirefox', 'Hardening Mozilla Firefox'],
                ] as const
              ).map(([k, lbl]) => (
                <label key={k} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={profileSec[k]}
                    onChange={(e) => setProfileSec({ ...profileSec, [k]: e.target.checked })}
                  />
                  {lbl}
                </label>
              ))}
            </div>

            <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <div className="font-bold">Tối ưu Chuyên gia KTV (Kèm 6 Tweaks cơ bản)</div>
              {(
                [
                  ['disableSysMain', 'Tắt SysMain / SuperFetch (Chống 100% Disk)'],
                  ['disableWSearch', 'Tắt Windows Search Indexing'],
                  ['disableFastStartup', 'Tắt Fast Startup (Tránh lỗi driver/máy in)'],
                ] as const
              ).map(([k, lbl]) => (
                <label key={k} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={profileExp[k]}
                    onChange={(e) => setProfileExp({ ...profileExp, [k]: e.target.checked })}
                  />
                  {lbl}
                </label>
              ))}
              <div className="pt-3">
                <button
                  onClick={handleApplyProfileNow}
                  disabled={applyingProfile}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-bold disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  {applyingProfile ? 'Đang áp dụng hồ sơ...' : 'Áp dụng toàn bộ hồ sơ ngay 1-Click'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
