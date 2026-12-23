import React, { useEffect, useState } from 'react';
import {
  Wrench,
  Printer,
  Wifi,
  Radar,
  Play,
  RefreshCw,
  PlusCircle,
  ShieldAlert,
} from 'lucide-react';
import { LanHost, PrinterInfo, RepairTaskInfo } from '../types';

interface RepairPageProps {
  onOpenLog: () => void;
}

export const RepairPage: React.FC<RepairPageProps> = ({ onOpenLog }) => {
  const [tasks, setTasks] = useState<RepairTaskInfo[]>([]);
  const [printers, setPrinters] = useState<PrinterInfo[]>([]);
  const [lanHosts, setLanHosts] = useState<LanHost[]>([]);
  const [uncInput, setUncInput] = useState('');
  const [credHost, setCredHost] = useState('');
  const [credUser, setCredUser] = useState('');
  const [credPass, setCredPass] = useState('');
  const [pingResult, setPingResult] = useState<Record<string, string>>({});
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [scanningLan, setScanningLan] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const loadPrinters = async () => {
    const list = await window.winkit.repair.listPrinters();
    setPrinters(list);
  };

  useEffect(() => {
    window.winkit.repair.getTasks().then(setTasks);
    loadPrinters();
  }, []);

  const handleRunTask = async (taskId: string) => {
    setBusyTask(taskId);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.repair.runTask(taskId);
      setStatusMsg(res.message);
      if (taskId.includes('print')) await loadPrinters();
    } finally {
      setBusyTask(null);
    }
  };

  const handleScanLan = async () => {
    setScanningLan(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const hosts = await window.winkit.repair.scanLan();
      setLanHosts(hosts);
      setStatusMsg(`Tìm thấy ${hosts.length} thiết bị đang online trong mạng LAN.`);
    } finally {
      setScanningLan(false);
    }
  };

  const handleConnectPrinter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uncInput.trim()) return;
    setBusyTask('connect-printer');
    onOpenLog();
    try {
      const res = await window.winkit.repair.connectPrinter(uncInput);
      setStatusMsg(res.message);
      if (res.ok) {
        setUncInput('');
        await loadPrinters();
      }
    } finally {
      setBusyTask(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Sửa Lỗi Windows, Mạng & Máy In LAN</h2>
        <p className="text-xs text-slate-500">
          Khắc phục nhanh lỗi chia sẻ máy in LAN (0x11b / 0x709 / 0x7c), sửa file hệ thống DISM/SFC, Reset mạng và quét thiết bị LAN 254 IP.
        </p>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: 1-Click Repair Actions */}
        <div className="xl:col-span-7 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Wrench className="w-4 h-4 text-blue-600" /> Tác vụ sửa lỗi 1-Click
          </div>

          <div className="space-y-2.5">
            {/* Canon LBP 2900 / 3300 Specialist Card */}
            <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-amber-900">
                    ★ Chuyên Trị Máy In Canon LBP 2900 / 3300
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
                    ~10 giây
                  </span>
                </div>
                <p className="text-xs text-amber-800/80 mt-1">
                  Reset toàn diện hàng đợi in, xóa cổng ảo CNBJNP / USB Monitor lỗi trong Registry và khởi động lại Print Spooler.
                </p>
              </div>
              <button
                onClick={async () => {
                  setBusyTask('canon-2900');
                  onOpenLog();
                  try {
                    const res = await window.winkit.repair.fixCanon2900();
                    setStatusMsg(res.message);
                    await loadPrinters();
                  } finally {
                    setBusyTask(null);
                  }
                }}
                disabled={busyTask !== null}
                className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" /> Fix Canon 2900
              </button>
            </div>

            {tasks.map((task) => {
              const isRunning = busyTask === task.id;
              return (
                <div
                  key={task.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-900">{task.name}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">
                        {task.estimatedTime}
                      </span>
                      {task.requiresAdmin && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-medium">
                          <ShieldAlert className="w-3 h-3" /> Admin
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{task.description}</p>
                  </div>

                  <button
                    onClick={() => handleRunTask(task.id)}
                    disabled={busyTask !== null}
                    className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {isRunning ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    Chạy ngay
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: LAN Scanner & Printers */}
        <div className="xl:col-span-5 space-y-4">
          {/* Connect LAN Printer */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Printer className="w-4 h-4 text-emerald-600" /> Kết nối máy in mạng LAN
              </span>
              <button
                onClick={loadPrinters}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Làm mới
              </button>
            </div>

            <form onSubmit={handleConnectPrinter} className="flex gap-2">
              <input
                type="text"
                value={uncInput}
                onChange={(e) => setUncInput(e.target.value)}
                placeholder="\\192.168.1.10\Canon2900"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={busyTask !== null || !uncInput.trim()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Kết nối
              </button>
            </form>

            <div className="space-y-1.5 max-h-44 overflow-y-auto pt-1">
              {printers.length === 0 ? (
                <div className="text-xs text-slate-400 italic">Không tìm thấy máy in nào.</div>
              ) : (
                printers.map((p) => (
                  <div
                    key={p.name}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {p.driverName} · Port: {p.portName}
                      </div>
                    </div>
                    {p.shared && (
                      <span className="shrink-0 px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-semibold">
                        Shared
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-[11px] font-semibold text-slate-600">
                Thêm Windows Credential đăng nhập máy chủ in LAN (không bị hỏi lại mật khẩu):
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  value={credHost}
                  onChange={(e) => setCredHost(e.target.value)}
                  placeholder="IP máy chủ (192.168.1.10)"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-mono"
                />
                <input
                  value={credUser}
                  onChange={(e) => setCredUser(e.target.value)}
                  placeholder="Username"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px]"
                />
                <input
                  type="password"
                  value={credPass}
                  onChange={(e) => setCredPass(e.target.value)}
                  placeholder="Password"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px]"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  onOpenLog();
                  const res = await window.winkit.repair.addCredential(credHost, credUser, credPass);
                  setStatusMsg(res.message);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold"
              >
                Lưu Credential LAN
              </button>
            </div>
          </div>

          {/* Scan 254 IP LAN */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Wifi className="w-4 h-4 text-sky-600" /> Quét 254 IP LAN (Share / Máy in)
              </span>
              <button
                onClick={handleScanLan}
                disabled={scanningLan}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
              >
                <Radar className={`w-3.5 h-3.5 ${scanningLan ? 'animate-spin' : ''}`} />
                {scanningLan ? 'Đang quét...' : 'Quét LAN'}
              </button>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {lanHosts.length === 0 ? (
                <div className="text-xs text-slate-400 italic py-4 text-center">
                  Bấm "Quét LAN" để tìm các máy tính chia sẻ thư mục (SMB 445) hoặc máy in mạng (Port 9100).
                </div>
              ) : (
                lanHosts.map((h) => (
                  <div
                    key={h.ip}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-slate-900">
                        {h.ip}{' '}
                        {h.vendor && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-sans">
                            {h.vendor}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {h.hostname || 'Thiết bị mạng'} · {h.mac ? `${h.mac} · ` : ''}
                        {pingResult[h.ip] || `${h.responseMs} ms`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={async () => {
                          const r = await window.winkit.repair.pingHost(h.ip);
                          setPingResult((prev) => ({
                            ...prev,
                            [h.ip]: r.ok ? `Ping ${r.latencyMs} ms` : r.message,
                          }));
                        }}
                        className="px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-800 text-[10px] font-semibold"
                      >
                        Ping
                      </button>
                      {h.smbOpen && (
                        <button
                          onClick={() => setUncInput(`\\\\${h.ip}\\`)}
                          className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-[10px] font-semibold hover:bg-blue-200"
                        >
                          SMB Share
                        </button>
                      )}
                      {h.printerPortOpen && (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-semibold">
                          Máy in 9100
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
