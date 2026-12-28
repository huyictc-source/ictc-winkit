import React, { useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  PauseCircle,
  PlayCircle,
  Trash2,
  CloudOff,
  BotOff,
  Globe,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { WindowsUpdateStatus } from '../types';

interface Props {
  onOpenLog: () => void;
}

export const WindowsUpdateRemovalPage: React.FC<Props> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<'update' | 'removal'>('update');
  const [status, setStatus] = useState<WindowsUpdateStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [kbSearch, setKbSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const loadStatus = async () => {
    setLoading(true);
    try {
      setStatus(await window.winkit.winupd.getStatus());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const runAction = async (fn: () => Promise<{ ok: boolean; message: string }>) => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await fn();
      setToast(res.message);
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  const filteredKbs = useMemo(() => {
    const q = kbSearch.trim().toLowerCase();
    return (status?.hotfixes || []).filter(
      (k) =>
        !q ||
        k.hotFixId.toLowerCase().includes(q) ||
        k.description.toLowerCase().includes(q) ||
        k.installedOn.toLowerCase().includes(q)
    );
  }, [status, kbSearch]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Quản Lý Windows Update, Gỡ Bản Vá KB & Gỡ Sâu Thành Phần (NLH Style)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tạm dừng Windows Update tới 10 năm (không hỏng Microsoft Store), xóa cache, gỡ bản vá KB lỗi máy in/BSOD, gỡ sạch OneDrive, Copilot/Recall & Edge chạy nền.
          </p>
        </div>

        <div className="flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setSubTab('update')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'update'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <PauseCircle className="w-3.5 h-3.5" /> Windows Update & KB
          </button>
          <button
            onClick={() => setSubTab('removal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'removal'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" /> Gỡ Sâu (OneDrive · Copilot · Edge)
          </button>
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

      {subTab === 'update' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                Dịch vụ `wuauserv`:{' '}
                <strong className="text-[#0052CC] dark:text-blue-400">
                  {status?.serviceStatus || '...'} ({status?.startType || '...'})
                </strong>
                {status?.pausedUntil && (
                  <span className="ml-2 px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-semibold">
                    Đang tạm dừng đến: {status.pausedUntil.slice(0, 10)}
                  </span>
                )}
              </div>
              <button
                onClick={loadStatus}
                disabled={loading}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.winupd.pause(30))}
                className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-semibold"
              >
                Tạm dừng 30 ngày
              </button>
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.winupd.pause(365))}
                className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold"
              >
                Tạm dừng 1 năm
              </button>
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.winupd.pause(3650))}
                className="px-3 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white font-bold"
              >
                Tạm dừng 10 năm (An toàn Microsoft Store)
              </button>
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.winupd.pause(0))}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                <PlayCircle className="w-3.5 h-3.5" /> Tiếp tục Update
              </button>
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.tweaks.apply(['disable-windows-update'], 'apply'))}
                className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                Tắt dịch vụ triệt để
              </button>
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.repair.runTask('reset-windows-update'))}
                className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-semibold"
              >
                Xóa Cache Update (SoftwareDistribution)
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-xs flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Lịch Sử Bản Vá Windows KB ({filteredKbs.length}) — Gỡ nhanh bản vá gây lỗi máy in / BSOD
              </div>
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  value={kbSearch}
                  onChange={(e) => setKbSearch(e.target.value)}
                  placeholder="Tìm mã KB (vd: KB5005565)..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 sticky top-0">
                  <tr>
                    <th className="px-4 py-2">Mã bản vá (HotFixID)</th>
                    <th className="px-4 py-2">Loại cập nhật</th>
                    <th className="px-4 py-2">Ngày cài đặt</th>
                    <th className="px-4 py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredKbs.map((kb) => (
                    <tr key={kb.hotFixId}>
                      <td className="px-4 py-2 font-mono font-bold text-[#0052CC] dark:text-blue-400">
                        {kb.hotFixId}
                      </td>
                      <td className="px-4 py-2">{kb.description || 'Update'}</td>
                      <td className="px-4 py-2 text-slate-500">{kb.installedOn || '—'}</td>
                      <td className="px-4 py-2 text-right">
                        <button
                          disabled={busy}
                          onClick={() => {
                            if (!window.confirm(`Gỡ bỏ bản vá ${kb.hotFixId}?`)) return;
                            runAction(() => window.winkit.winupd.uninstallKb(kb.hotFixId));
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-semibold"
                        >
                          Gỡ KB này
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'removal' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950 text-sky-600 flex items-center justify-center mb-3">
                <CloudOff className="w-5 h-5" />
              </div>
              <div className="font-bold text-sm">Gỡ Sạch Microsoft OneDrive</div>
              <p className="text-xs text-slate-500 mt-1">
                Chạy `OneDriveSetup.exe /uninstall`, tắt chính sách tự đồng bộ (`DisableFileSyncNGSC`) và ẩn biểu tượng OneDrive khỏi File Explorer.
              </p>
            </div>
            <button
              disabled={busy}
              onClick={() => {
                if (!window.confirm('Gỡ cài đặt hoàn toàn Microsoft OneDrive khỏi máy?')) return;
                runAction(() => window.winkit.winupd.removeOneDrive());
              }}
              className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              Gỡ sạch OneDrive 1-Click
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-950 text-violet-600 flex items-center justify-center mb-3">
                <BotOff className="w-5 h-5" />
              </div>
              <div className="font-bold text-sm">Tắt & Gỡ Windows Copilot / Recall AI</div>
              <p className="text-xs text-slate-500 mt-1">
                Tắt `TurnOffWindowsCopilot`, tắt chụp màn hình nền `DisableAIDataAnalysis` (Recall) và gỡ gói `Microsoft.Copilot` giúp máy nhẹ & riêng tư hơn.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.winupd.toggleCopilot(true))}
                className="flex-1 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-bold"
              >
                Tắt & Gỡ
              </button>
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.winupd.toggleCopilot(false))}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                Bật lại
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mb-3">
                <Globe className="w-5 h-5" />
              </div>
              <div className="font-bold text-sm">Tối Ưu & Tắt Chạy Ngầm Microsoft Edge</div>
              <p className="text-xs text-slate-500 mt-1">
                Tắt Startup Boost, tắt Background Mode ăn RAM ngầm, tắt thanh Sidebar và Shopping Assistant qua Policy chính thức.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.winupd.debloatEdge(true))}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Tối ưu Edge
              </button>
              <button
                disabled={busy}
                onClick={() => runAction(() => window.winkit.winupd.debloatEdge(false))}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                Khôi phục
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
