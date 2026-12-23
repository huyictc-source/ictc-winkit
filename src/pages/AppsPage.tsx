import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  RefreshCw,
  Search,
  CheckCircle2,
  Sparkles,
  ArrowUpCircle,
  CheckSquare,
  Square,
  DownloadCloud,
  Upload,
} from 'lucide-react';
import { AppCatalogItem } from '../types';

interface AppsPageProps {
  onOpenLog: () => void;
}

const CATEGORIES: { id: string; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'browser', label: 'Trình duyệt' },
  { id: 'office', label: 'Văn phòng & Tiếng Việt' },
  { id: 'utility', label: 'Tiện ích' },
  { id: 'media', label: 'Đa phương tiện' },
  { id: 'tech', label: 'KTV & Lập trình' },
  { id: 'runtime', label: 'Runtime' },
  { id: 'comm', label: 'Chat & Họp' },
];

export const AppsPage: React.FC<AppsPageProps> = ({ onOpenLog }) => {
  const [catalog, setCatalog] = useState<AppCatalogItem[]>([]);
  const [installedIds, setInstalledIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [onlyOpenSource, setOnlyOpenSource] = useState(false);
  const [wingetInfo, setWingetInfo] = useState<{ available: boolean; version: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    (async () => {
      const [list, wg] = await Promise.all([
        window.winkit.apps.getCatalog(),
        window.winkit.apps.checkWinget(),
      ]);
      setCatalog(list);
      setWingetInfo(wg);
      if (wg.available) {
        const inst = await window.winkit.apps.getInstalled();
        setInstalledIds(inst);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((app) => {
      if (category !== 'all' && app.category !== category) return false;
      if (onlyOpenSource && !app.openSource) return false;
      if (q && !app.name.toLowerCase().includes(q) && !app.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [catalog, category, search, onlyOpenSource]);

  const toggleSelect = (wingetId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(wingetId)) next.delete(wingetId);
      else next.add(wingetId);
      return next;
    });
  };

  const selectRecommended = () => {
    const rec = catalog.filter((a) => a.recommended).map((a) => a.wingetId);
    setSelected(new Set(rec));
  };

  const handleInstallSelected = async () => {
    if (selected.size === 0) return;
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.apps.install(Array.from(selected));
      setStatusMsg(res.message);
      const inst = await window.winkit.apps.getInstalled();
      setInstalledIds(inst);
    } finally {
      setBusy(false);
    }
  };

  const handleUpgradeAll = async () => {
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.apps.upgradeAll();
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExportProfile = () => {
    const data = JSON.stringify({ apps: Array.from(selected) }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'winkit-apps-profile.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportProfile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.apps)) {
          setSelected(new Set(parsed.apps));
          setStatusMsg(`Đã nạp ${parsed.apps.length} phần mềm từ file profile.`);
        }
      } catch {
        setStatusMsg('File JSON không hợp lệ.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Kho Phần Mềm 1-Click (Winget)</h2>
          <p className="text-xs text-slate-500">
            Cài đặt im lặng hàng loạt phần mềm miễn phí & mã nguồn mở sạch từ nguồn chính chủ Microsoft Winget.
            {wingetInfo && (
              <span className={`ml-2 font-medium ${wingetInfo.available ? 'text-emerald-600' : 'text-rose-600'}`}>
                {wingetInfo.available ? `Winget ${wingetInfo.version} sẵn sàng` : 'Chưa phát hiện Winget'}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={selectRecommended}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Chọn bộ KTV chuẩn
          </button>
          <button
            onClick={handleExportProfile}
            disabled={selected.size === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium disabled:opacity-40"
          >
            <DownloadCloud className="w-3.5 h-3.5" />
            Xuất JSON
          </button>
          <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Nạp JSON
            <input type="file" accept=".json" onChange={handleImportProfile} className="hidden" />
          </label>
          <button
            onClick={handleUpgradeAll}
            disabled={busy || !wingetInfo?.available}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium disabled:opacity-50"
          >
            <ArrowUpCircle className="w-3.5 h-3.5" />
            Nâng cấp tất cả
          </button>
          <button
            onClick={handleInstallSelected}
            disabled={busy || selected.size === 0 || !wingetInfo?.available}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            {busy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Cài {selected.size} ứng dụng
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
          {statusMsg}
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                category === c.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOpenSource}
              onChange={(e) => setOnlyOpenSource(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            Chỉ mã nguồn mở
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm phần mềm..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-500 w-48"
            />
          </div>
        </div>
      </div>

      {/* App Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map((app) => {
          const isChecked = selected.has(app.wingetId);
          const isInstalled = installedIds.includes(app.wingetId);
          return (
            <div
              key={app.id}
              onClick={() => toggleSelect(app.wingetId)}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                isChecked
                  ? 'bg-blue-50/70 border-blue-400 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="mt-0.5 text-blue-600 shrink-0">
                {isChecked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-400" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-sm text-slate-900">{app.name}</span>
                  {app.openSource && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                      OSS
                    </span>
                  )}
                  {isInstalled && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Đã cài
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{app.description}</p>
                <div className="text-[10px] font-mono text-slate-400 mt-1.5">{app.wingetId}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
