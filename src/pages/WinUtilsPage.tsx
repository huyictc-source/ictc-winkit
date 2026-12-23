import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Power,
  FileCode2,
  Send,
  Clock,
  HardDrive,
  Cog,
  PenTool,
  Coins,
  RefreshCw,
  FileSpreadsheet,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  Camera,
  Timer,
  Play,
  Square,
  Search,
} from 'lucide-react';
import {
  BcdEntry,
  DesktopIconsState,
  HostsEntry,
  PowerEventLogEntry,
  SendToItem,
  WindowsServiceInfo,
} from '../types';

interface Props {
  onOpenLog: () => void;
}

const FALLBACK_RATES_USD: Record<string, number> = {
  USD: 1,
  VND: 25450,
  EUR: 0.92,
  JPY: 154,
  GBP: 0.79,
  CNY: 7.24,
  KRW: 1390,
  SGD: 1.34,
  AUD: 1.54,
  CAD: 1.4,
  THB: 34.5,
};

const CURRENCIES = Object.keys(FALLBACK_RATES_USD);

export const WinUtilsPage: React.FC<Props> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<
    'shutdown' | 'hosts' | 'shell' | 'time' | 'boot' | 'services' | 'present' | 'currency'
  >('shutdown');
  const [toast, setToast] = useState<string | null>(null);

  // Auto Shutdown & Event Log
  const [powerAction, setPowerAction] = useState<'shutdown' | 'restart' | 'sleep' | 'hibernate'>('shutdown');
  const [delayMin, setDelayMin] = useState(30);
  const [targetTime, setTargetTime] = useState('18:00');
  const [powerLogs, setPowerLogs] = useState<PowerEventLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Hosts
  const [hosts, setHosts] = useState<HostsEntry[]>([]);
  const [hostIp, setHostIp] = useState('127.0.0.1');
  const [hostDomain, setHostDomain] = useState('');
  const [hostComment, setHostComment] = useState('');

  // Shell (SendTo + Desktop Icons)
  const [sendToItems, setSendToItems] = useState<SendToItem[]>([]);
  const [sendToName, setSendToName] = useState('');
  const [sendToPath, setSendToPath] = useState('');
  const [desktopIcons, setDesktopIcons] = useState<DesktopIconsState>({
    thisPc: false,
    userFiles: false,
    network: false,
    recycleBin: true,
    controlPanel: false,
  });

  // Time / NTP
  const [ntpServer, setNtpServer] = useState('time.windows.com');
  const [setVnTz, setSetVnTz] = useState(true);

  // Boot BCD
  const [bcdTimeout, setBcdTimeout] = useState(30);
  const [bcdEntries, setBcdEntries] = useState<BcdEntry[]>([]);

  // Services
  const [services, setServices] = useState<WindowsServiceInfo[]>([]);
  const [svcSearch, setSvcSearch] = useState('');
  const [loadingSvc, setLoadingSvc] = useState(false);

  // Present (Whiteboard / Break Timer / Snip)
  const [boardBg, setBoardBg] = useState<'#ffffff' | '#0f172a'>('#ffffff');
  const [penColor, setPenColor] = useState('#ef4444');
  const [penSize, setPenSize] = useState(3);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [breakMin, setBreakMin] = useState(10);
  const [breakSecLeft, setBreakSecLeft] = useState<number | null>(null);
  const [snipPreview, setSnipPreview] = useState<string | null>(null);

  // Currency
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES_USD);
  const [rateSource, setRateSource] = useState<'live' | 'fallback'>('fallback');
  const [amount, setAmount] = useState('100');
  const [fromCur, setFromCur] = useState('USD');
  const [toCur, setToCur] = useState('VND');

  const loadPowerLogs = async () => {
    setLoadingLogs(true);
    try {
      setPowerLogs(await window.winkit.utils.getPowerEventLogs());
    } finally {
      setLoadingLogs(false);
    }
  };

  const loadHosts = async () => setHosts(await window.winkit.utils.readHosts());
  const loadShell = async () => {
    const [st, di] = await Promise.all([
      window.winkit.utils.listSendTo(),
      window.winkit.utils.getDesktopIcons(),
    ]);
    setSendToItems(st);
    setDesktopIcons(di);
  };
  const loadBcd = async () => {
    const b = await window.winkit.utils.listBcd();
    setBcdTimeout(b.timeout);
    setBcdEntries(b.entries);
  };
  const loadServices = async () => {
    setLoadingSvc(true);
    try {
      setServices(await window.winkit.utils.listServices());
    } finally {
      setLoadingSvc(false);
    }
  };

  useEffect(() => {
    loadPowerLogs();
    fetch('https://open.er-api.com/v6/latest/USD')
      .then((r) => r.json())
      .then((d) => {
        if (d && d.rates) {
          setRates(d.rates);
          setRateSource('live');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (subTab === 'hosts' && hosts.length === 0) loadHosts();
    if (subTab === 'shell') loadShell();
    if (subTab === 'boot') loadBcd();
    if (subTab === 'services' && services.length === 0) loadServices();
  }, [subTab]);

  // Break timer countdown
  useEffect(() => {
    if (breakSecLeft === null || breakSecLeft <= 0) return;
    const t = setInterval(() => {
      setBreakSecLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [breakSecLeft]);

  const kpi = useMemo(() => {
    const normal = powerLogs.filter((e) => e.eventId === 1074).length;
    const unexpected = powerLogs.filter((e) => e.eventId === 6008).length;
    const crash = powerLogs.filter((e) => e.eventId === 41).length;
    return { total: powerLogs.length, normal, unexpected, crash };
  }, [powerLogs]);

  const filteredServices = useMemo(() => {
    const q = svcSearch.trim().toLowerCase();
    return services
      .filter((s) => !q || s.name.toLowerCase().includes(q) || s.displayName.toLowerCase().includes(q))
      .slice(0, 120);
  }, [services, svcSearch]);

  const convertedAmount = useMemo(() => {
    const num = parseFloat(amount) || 0;
    const fromRate = rates[fromCur] || 1;
    const toRate = rates[toCur] || 1;
    return (num / fromRate) * toRate;
  }, [amount, fromCur, toCur, rates]);

  // Canvas drawing handlers
  const getCanvasPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const handleCanvasDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    drawingRef.current = true;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pos = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
    ctx.lineCap = 'round';
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pos = getCanvasPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const clearCanvas = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
  };

  const handleScheduleClock = async () => {
    const [hh, mm] = targetTime.split(':').map(Number);
    const now = new Date();
    const target = new Date();
    target.setHours(hh || 0, mm || 0, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    const diffSec = Math.round((target.getTime() - now.getTime()) / 1000);
    onOpenLog();
    const res = await window.winkit.utils.schedulePower(powerAction, diffSec);
    setToast(res.message);
  };

  const handleExportExcel = async () => {
    const folder = await window.winkit.dialog.pickFolder('Chọn thư mục lưu báo cáo Excel Event Log');
    if (!folder) return;
    onOpenLog();
    const res = await window.winkit.utils.exportPowerExcel(powerLogs, folder, 'ICTC Technician');
    setToast(res.message);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Tiện Ích Windows Chuyên Sâu
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Auto Shutdown & Event Log Excel, Hosts Editor, SendTo, Desktop Icons, NTP Time, Boot BCD, Services, Bảng vẽ/Snip & Quy đổi tiền tệ.
          </p>
        </div>
      </div>

      {/* Sub-navigation pills */}
      <div className="flex flex-wrap gap-1.5 bg-slate-200/80 dark:bg-slate-800 p-1.5 rounded-xl">
        {[
          { id: 'shutdown', label: 'Auto Shutdown & Log', icon: <Power className="w-3.5 h-3.5" /> },
          { id: 'hosts', label: 'Hosts Editor', icon: <FileCode2 className="w-3.5 h-3.5" /> },
          { id: 'shell', label: 'SendTo & Desktop', icon: <Send className="w-3.5 h-3.5" /> },
          { id: 'time', label: 'Ngày Giờ NTP', icon: <Clock className="w-3.5 h-3.5" /> },
          { id: 'boot', label: 'Boot BCD', icon: <HardDrive className="w-3.5 h-3.5" /> },
          { id: 'services', label: 'Services', icon: <Cog className="w-3.5 h-3.5" /> },
          { id: 'present', label: 'Vẽ / Timer / Snip', icon: <PenTool className="w-3.5 h-3.5" /> },
          { id: 'currency', label: 'Ngoại Tệ', icon: <Coins className="w-3.5 h-3.5" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              subTab === t.id
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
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

      {/* 1. AUTO SHUTDOWN & EVENT LOG */}
      {subTab === 'shutdown' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                Hẹn giờ Tắt máy / Khởi động lại / Ngủ
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    ['shutdown', 'Tắt máy'],
                    ['restart', 'Khởi động lại'],
                    ['sleep', 'Ngủ (Sleep)'],
                    ['hibernate', 'Ngủ đông'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setPowerAction(id)}
                    className={`py-2 rounded-lg text-xs font-semibold border ${
                      powerAction === id
                        ? 'bg-[#0052CC] text-white border-[#0052CC]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={delayMin}
                  onChange={(e) => setDelayMin(Number(e.target.value))}
                  className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                />
                <span className="text-xs text-slate-500">phút</span>
                <button
                  onClick={async () => {
                    onOpenLog();
                    const res = await window.winkit.utils.schedulePower(powerAction, delayMin * 60);
                    setToast(res.message);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-semibold"
                >
                  Đặt hẹn đếm ngược
                </button>
                <button
                  onClick={async () => {
                    onOpenLog();
                    const res = await window.winkit.utils.cancelShutdown();
                    setToast(res.message);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                >
                  Hủy hẹn giờ
                </button>
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs text-slate-500">Hoặc theo mốc giờ cố định:</span>
                <input
                  type="time"
                  value={targetTime}
                  onChange={(e) => setTargetTime(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                />
                <button
                  onClick={handleScheduleClock}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
                >
                  Đặt theo giờ
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-[11px] text-slate-500">Tổng sự kiện Power Log</div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{kpi.total}</div>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-4">
                <div className="text-[11px] text-emerald-700 dark:text-emerald-300">Tắt bình thường (1074)</div>
                <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">{kpi.normal}</div>
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800 p-4">
                <div className="text-[11px] text-amber-700 dark:text-amber-300">Mất điện / Đột ngột (6008)</div>
                <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-300 mt-1">{kpi.unexpected}</div>
              </div>
              <div className="bg-rose-50 dark:bg-rose-950/40 rounded-2xl border border-rose-200 dark:border-rose-800 p-4">
                <div className="text-[11px] text-rose-700 dark:text-rose-300">Kernel-Power Crash (41)</div>
                <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-300 mt-1">{kpi.crash}</div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Nhật ký Windows Event Log (1074 · 6008 · 41)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={handleExportExcel}
                  disabled={powerLogs.length === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel (.xls)
                </button>
                <button
                  onClick={loadPowerLogs}
                  disabled={loadingLogs}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} /> Tải lại
                </button>
              </div>
            </div>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Thời gian</th>
                    <th className="px-3 py-2">Event ID</th>
                    <th className="px-3 py-2">Tài khoản</th>
                    <th className="px-3 py-2">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {powerLogs.map((e, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 font-mono whitespace-nowrap">{e.time}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                            e.type === 'normal'
                              ? 'bg-emerald-50 text-emerald-700'
                              : e.type === 'unexpected'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {e.eventId}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{e.user}</td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. HOSTS FILE EDITOR */}
      {subTab === 'hosts' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
              C:\Windows\System32\drivers\etc\hosts ({hosts.length} bản ghi)
            </div>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  onOpenLog();
                  const res = await window.winkit.utils.saveHosts(hosts);
                  setToast(res.message);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" /> Lưu File Hosts
              </button>
              <button
                onClick={async () => {
                  onOpenLog();
                  const res = await window.winkit.utils.resetHosts();
                  setToast(res.message);
                  loadHosts();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Khôi phục gốc
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              {
                label: '+ Chặn Quảng Cáo (Ads)',
                items: [
                  { ip: '0.0.0.0', domain: 'doubleclick.net', comment: 'WinKit Ads' },
                  { ip: '0.0.0.0', domain: 'pagead2.googlesyndication.com', comment: 'WinKit Ads' },
                  { ip: '0.0.0.0', domain: 'adservice.google.com', comment: 'WinKit Ads' },
                  { ip: '0.0.0.0', domain: 'ads.facebook.com', comment: 'WinKit Ads' },
                ],
              },
              {
                label: '+ Chặn Mạng Xã Hội (Văn phòng)',
                items: [
                  { ip: '0.0.0.0', domain: 'www.facebook.com', comment: 'WinKit Social' },
                  { ip: '0.0.0.0', domain: 'www.tiktok.com', comment: 'WinKit Social' },
                  { ip: '0.0.0.0', domain: 'www.instagram.com', comment: 'WinKit Social' },
                ],
              },
              {
                label: '+ Chặn Telemetry / Tracking',
                items: [
                  { ip: '0.0.0.0', domain: 'vortex.data.microsoft.com', comment: 'WinKit Telemetry' },
                  { ip: '0.0.0.0', domain: 'telemetry.microsoft.com', comment: 'WinKit Telemetry' },
                  { ip: '0.0.0.0', domain: 'watson.telemetry.microsoft.com', comment: 'WinKit Telemetry' },
                ],
              },
            ].map((preset) => (
              <button
                key={preset.label}
                onClick={() => {
                  setHosts((prev) => {
                    const existing = new Set(prev.map((x) => x.domain.toLowerCase()));
                    const toAdd = preset.items
                      .filter((x) => !existing.has(x.domain.toLowerCase()))
                      .map((x, idx) => ({ ...x, id: `${Date.now()}-${idx}`, enabled: true }));
                    return [...prev, ...toAdd];
                  });
                  setToast(`Đã thêm bộ lọc "${preset.label}". Bấm "Lưu File Hosts" để áp dụng.`);
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
            <input
              value={hostIp}
              onChange={(e) => setHostIp(e.target.value)}
              placeholder="IP (vd: 127.0.0.1)"
              className="md:col-span-3 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
            />
            <input
              value={hostDomain}
              onChange={(e) => setHostDomain(e.target.value)}
              placeholder="Tên miền (vd: ads.example.com)"
              className="md:col-span-4 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
            />
            <input
              value={hostComment}
              onChange={(e) => setHostComment(e.target.value)}
              placeholder="Ghi chú (tùy chọn)"
              className="md:col-span-3 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
            />
            <button
              onClick={() => {
                if (!hostIp.trim() || !hostDomain.trim()) return;
                setHosts((prev) => [
                  ...prev,
                  {
                    id: `${Date.now()}`,
                    ip: hostIp.trim(),
                    domain: hostDomain.trim(),
                    comment: hostComment.trim(),
                    enabled: true,
                  },
                ]);
                setHostDomain('');
                setHostComment('');
              }}
              className="md:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm dòng
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
            {hosts.map((h) => (
              <div key={h.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={h.enabled}
                    onChange={(e) =>
                      setHosts((prev) =>
                        prev.map((x) => (x.id === h.id ? { ...x, enabled: e.target.checked } : x))
                      )
                    }
                  />
                  <span className={`font-mono font-semibold ${!h.enabled ? 'line-through text-slate-400' : ''}`}>
                    {h.ip}
                  </span>
                  <span className={`font-mono ${!h.enabled ? 'line-through text-slate-400' : 'text-blue-600 dark:text-blue-400'}`}>
                    {h.domain}
                  </span>
                  {h.comment && <span className="text-slate-400 truncate"># {h.comment}</span>}
                </div>
                <button
                  onClick={() => setHosts((prev) => prev.filter((x) => x.id !== h.id))}
                  className="text-rose-500 hover:text-rose-700 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. SENDTO & DESKTOP ICONS & CLASSIC WIN10 MENU */}
      {subTab === 'shell' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
              Bật / Tắt Biểu Tượng Hệ Thống Trên Desktop
            </div>
            {(
              [
                ['thisPc', 'This PC (Computer)'],
                ['userFiles', "Thư mục người dùng (User's Files)"],
                ['network', 'Mạng (Network)'],
                ['recycleBin', 'Thùng rác (Recycle Bin)'],
                ['controlPanel', 'Control Panel'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0"
              >
                <span className="text-xs font-medium">{label}</span>
                <button
                  onClick={async () => {
                    const next = !desktopIcons[key];
                    setDesktopIcons((prev) => ({ ...prev, [key]: next }));
                    const res = await window.winkit.utils.setDesktopIcon(key, next);
                    setToast(res.message);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                    desktopIcons[key] ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {desktopIcons[key] ? 'Đang HIỆN' : 'Đang ẨN'}
                </button>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold">Classic Win10 Context Menu (Win 11)</div>
                <div className="text-[11px] text-slate-500">Bật/tắt menu chuột phải cổ điển 1-click</div>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={async () => {
                    onOpenLog();
                    const res = await window.winkit.tweaks.apply(['classic-context-menu'], 'apply');
                    setToast(res.message);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0052CC] text-white text-[11px] font-semibold"
                >
                  Bật Win10 Menu
                </button>
                <button
                  onClick={async () => {
                    onOpenLog();
                    const res = await window.winkit.tweaks.apply(['classic-context-menu'], 'revert');
                    setToast(res.message);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
                >
                  Mặc định Win11
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
              SendTo Editor (Menu Chuột Phải → Send to)
            </div>
            <div className="flex gap-1.5">
              <input
                value={sendToName}
                onChange={(e) => setSendToName(e.target.value)}
                placeholder="Tên hiển thị (vd: Ổ D)"
                className="w-32 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              />
              <input
                value={sendToPath}
                onChange={(e) => setSendToPath(e.target.value)}
                placeholder="Đường dẫn thư mục..."
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
              />
              <button
                onClick={async () => {
                  const dir = await window.winkit.dialog.pickFolder('Chọn thư mục thêm vào Send To');
                  if (dir) {
                    setSendToPath(dir);
                    if (!sendToName) setSendToName(dir.split('\\').pop() || dir);
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs"
              >
                Chọn
              </button>
              <button
                onClick={async () => {
                  onOpenLog();
                  const res = await window.winkit.utils.addSendTo(sendToName, sendToPath);
                  setToast(res.message);
                  if (res.ok) {
                    setSendToName('');
                    setSendToPath('');
                    loadShell();
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-semibold"
              >
                Thêm
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
              {sendToItems.map((it) => (
                <div key={it.filePath} className="py-2 flex items-center justify-between text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold">{it.name}</div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">{it.targetPath}</div>
                  </div>
                  <button
                    onClick={async () => {
                      const res = await window.winkit.utils.removeSendTo(it.filePath);
                      setToast(res.message);
                      loadShell();
                    }}
                    className="text-rose-500 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. DATE TIME & NTP SYNC */}
      {subTab === 'time' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-2xl">
          <div className="font-bold text-sm text-slate-900 dark:text-slate-100">
            Đồng Bộ Giờ Chuẩn Quốc Tế (NTP) & Múi Giờ Việt Nam
          </div>
          <div className="space-y-2">
            <label className="text-xs text-slate-500">Chọn máy chủ NTP uy tín:</label>
            <div className="flex flex-wrap gap-2">
              {['time.windows.com', 'time.google.com', 'pool.ntp.org', 'vn.pool.ntp.org'].map((s) => (
                <button
                  key={s}
                  onClick={() => setNtpServer(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border ${
                    ntpServer === s
                      ? 'bg-[#0052CC] text-white border-[#0052CC]'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={setVnTz} onChange={(e) => setSetVnTz(e.target.checked)} />
            Tự động đặt múi giờ chuẩn Việt Nam: <strong>(UTC+07:00) Bangkok, Hanoi, Jakarta</strong>
          </label>
          <button
            onClick={async () => {
              onOpenLog();
              const res = await window.winkit.utils.syncNtp(ntpServer, setVnTz);
              setToast(res.message);
            }}
            className="px-4 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-semibold"
          >
            Đồng bộ ngày giờ ngay lập tức
          </button>
        </div>
      )}

      {/* 5. BOOT MANAGER (BCD) */}
      {subTab === 'boot' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Quản Lý Khởi Động Windows (BCD Boot Manager)
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={async () => {
                  onOpenLog();
                  setToast((await window.winkit.utils.toggleSafeBoot(true)).message);
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold"
              >
                Bật Safe Mode
              </button>
              <button
                onClick={async () => {
                  onOpenLog();
                  setToast((await window.winkit.utils.toggleSafeBoot(false)).message);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
              >
                Tắt Safe Mode
              </button>
              <button
                onClick={() => window.winkit.utils.openMsConfig()}
                className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
              >
                Mở MSConfig
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Boot Timeout (giây):</span>
            <input
              type="number"
              min={0}
              max={300}
              value={bcdTimeout}
              onChange={(e) => setBcdTimeout(Number(e.target.value))}
              className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
            />
            <button
              onClick={async () => {
                onOpenLog();
                setToast((await window.winkit.utils.setBcdTimeout(bcdTimeout)).message);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-semibold"
            >
              Lưu Timeout
            </button>
          </div>

          <div className="space-y-2">
            {bcdEntries.map((b) => (
              <div
                key={b.identifier}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold">
                    {b.description}{' '}
                    {b.isDefault && (
                      <span className="ml-1.5 px-2 py-0.5 rounded bg-blue-50 text-[#0052CC] text-[10px]">
                        Mặc định
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {b.identifier} · {b.device}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. SERVICES MANAGER */}
      {subTab === 'services' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={svcSearch}
                onChange={(e) => setSvcSearch(e.target.value)}
                placeholder="Tìm dịch vụ Windows (vd: Spooler, wuauserv, TermService)..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              />
            </div>
            <button
              onClick={loadServices}
              disabled={loadingSvc}
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSvc ? 'animate-spin' : ''}`} /> Làm mới
            </button>
          </div>
          <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 sticky top-0">
                <tr>
                  <th className="px-3 py-2">Tên hiển thị</th>
                  <th className="px-3 py-2">Tên nội bộ</th>
                  <th className="px-3 py-2">Trạng thái</th>
                  <th className="px-3 py-2">Khởi động</th>
                  <th className="px-3 py-2 text-right">Điều khiển</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredServices.map((s) => (
                  <tr key={s.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 font-semibold max-w-xs truncate">{s.displayName}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-500">{s.name}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          s.status === 'Running' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-[11px]">{s.startType}</td>
                    <td className="px-3 py-2 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={async () => {
                          onOpenLog();
                          setToast((await window.winkit.utils.controlService(s.name, 'start')).message);
                          loadServices();
                        }}
                        className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold"
                      >
                        Start
                      </button>
                      <button
                        onClick={async () => {
                          onOpenLog();
                          setToast((await window.winkit.utils.controlService(s.name, 'stop')).message);
                          loadServices();
                        }}
                        className="px-2 py-1 rounded bg-rose-50 text-rose-700 text-[11px] font-semibold"
                      >
                        Stop
                      </button>
                      <button
                        onClick={async () => {
                          onOpenLog();
                          setToast((await window.winkit.utils.controlService(s.name, 'restart')).message);
                          loadServices();
                        }}
                        className="px-2 py-1 rounded bg-blue-50 text-[#0052CC] text-[11px] font-semibold"
                      >
                        Restart
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. LIVEDRAW / BREAK TIMER / SCREEN SNIP */}
      {subTab === 'present' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="font-bold text-xs flex items-center gap-1.5">
                <Timer className="w-4 h-4 text-blue-600" /> Đồng Hồ Giải Lao (Break Timer)
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={breakMin}
                  onChange={(e) => setBreakMin(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                />
                <span className="text-xs text-slate-500">phút</span>
                <button
                  onClick={() => setBreakSecLeft(breakMin * 60)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5" /> Bắt đầu
                </button>
                <button
                  onClick={() => setBreakSecLeft(null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  <Square className="w-3.5 h-3.5" /> Dừng
                </button>
              </div>
              {breakSecLeft !== null && (
                <div className="p-4 rounded-xl bg-slate-900 text-white text-center">
                  <div className="text-4xl font-mono font-extrabold">
                    {String(Math.floor(breakSecLeft / 60)).padStart(2, '0')}:
                    {String(breakSecLeft % 60).padStart(2, '0')}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {breakSecLeft === 0 ? 'Đã hết giờ giải lao!' : 'Đang đếm ngược...'}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="font-bold text-xs flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-600" /> Chụp Màn Hình Nhanh (Screen Snip → Clipboard)
              </div>
              <button
                onClick={async () => {
                  const dataUrl = await window.winkit.app.captureScreen();
                  if (dataUrl) {
                    setSnipPreview(dataUrl);
                    setToast('Đã chụp màn hình và sao chép ảnh vào Clipboard! Bấm Ctrl+V để dán.');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Chụp toàn màn hình ngay
              </button>
              {snipPreview && (
                <img
                  src={snipPreview}
                  alt="Snip preview"
                  className="w-full max-h-36 object-contain rounded-lg border border-slate-200"
                />
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-xs">Bảng Vẽ Trình Chiếu (Whiteboard / Blackboard)</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {['#ef4444', '#22c55e', '#3b82f6', '#eab308', '#f97316', '#ec4899'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setPenColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-5 h-5 rounded-full border-2 ${penColor === c ? 'border-slate-900 scale-110' : 'border-transparent'}`}
                  />
                ))}
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={penSize}
                  onChange={(e) => setPenSize(Number(e.target.value))}
                  className="w-20"
                />
                <button
                  onClick={() => setBoardBg(boardBg === '#ffffff' ? '#0f172a' : '#ffffff')}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
                >
                  {boardBg === '#ffffff' ? 'Bảng đen (K)' : 'Bảng trắng (W)'}
                </button>
                <button
                  onClick={clearCanvas}
                  className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-semibold"
                >
                  Xóa bảng (E)
                </button>
              </div>
            </div>
            <canvas
              ref={canvasRef}
              width={960}
              height={320}
              onMouseDown={handleCanvasDown}
              onMouseMove={handleCanvasMove}
              onMouseUp={() => (drawingRef.current = false)}
              onMouseLeave={() => (drawingRef.current = false)}
              style={{ backgroundColor: boardBg }}
              className="w-full h-64 rounded-xl border border-slate-300 dark:border-slate-700 cursor-crosshair"
            />
          </div>
        </div>
      )}

      {/* 8. CURRENCY CONVERTER */}
      {subTab === 'currency' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-xl">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Quy Đổi Ngoại Tệ Trực Tuyến
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                rateSource === 'live' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}
            >
              {rateSource === 'live' ? 'Tỷ giá Live' : 'Tỷ giá tham khảo Offline'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-mono"
            />
            <select
              value={fromCur}
              onChange={(e) => setFromCur(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-semibold"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={toCur}
              onChange={(e) => setToCur(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-semibold"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500">
              {Number(amount || 0).toLocaleString('vi-VN')} {fromCur} =
            </div>
            <div className="text-2xl font-extrabold font-mono text-[#0052CC] dark:text-blue-400 mt-1">
              {convertedAmount.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} {toCur}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
