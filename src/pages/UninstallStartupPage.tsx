import React, { useEffect, useMemo, useState } from 'react';
import {
  Rocket,
  Trash2,
  Plus,
  Play,
  RefreshCw,
  Search,
  PackageX,
  Zap,
  FolderOpen,
} from 'lucide-react';
import { InstalledProgram, StartupItem } from '../types';

interface Props {
  onOpenLog: () => void;
}

export const UninstallStartupPage: React.FC<Props> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<'startup' | 'uninstall'>('startup');

  // Startup state
  const [startups, setStartups] = useState<StartupItem[]>([]);
  const [loadingStartup, setLoadingStartup] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCmd, setNewCmd] = useState('');
  const [newScope, setNewScope] = useState<'User' | 'Machine'>('User');

  // Uninstall state
  const [programs, setPrograms] = useState<InstalledProgram[]>([]);
  const [loadingProg, setLoadingProg] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'date'>('name');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadStartup = async () => {
    setLoadingStartup(true);
    try {
      setStartups(await window.winkit.sysadmin.listAllStartup());
    } finally {
      setLoadingStartup(false);
    }
  };

  const loadPrograms = async () => {
    setLoadingProg(true);
    try {
      setPrograms(await window.winkit.sysadmin.listPrograms());
    } finally {
      setLoadingProg(false);
    }
  };

  useEffect(() => {
    loadStartup();
    loadPrograms();
  }, []);

  const handleAddStartup = async () => {
    if (!newName.trim() || !newCmd.trim()) return;
    onOpenLog();
    const res = await window.winkit.sysadmin.addStartup(newName, newCmd, newScope);
    setToast(res.message);
    if (res.ok) {
      setNewName('');
      setNewCmd('');
      loadStartup();
    }
  };

  const handlePickExe = async () => {
    const file = await window.winkit.dialog.pickAnyFile();
    if (file) setNewCmd(`"${file}"`);
  };

  const handleRemoveStartup = async (item: StartupItem) => {
    onOpenLog();
    const res = await window.winkit.sysadmin.removeStartupAny(item.name, item.scope, item.command);
    setToast(res.message);
    if (res.ok) loadStartup();
  };

  const handleRunStartup = async (item: StartupItem) => {
    onOpenLog();
    const res = await window.winkit.sysadmin.runStartupNow(item.command);
    setToast(res.message);
  };

  const handleUninstall = async (p: InstalledProgram, silent: boolean) => {
    setBusyId(p.id);
    onOpenLog();
    try {
      const res = await window.winkit.sysadmin.uninstallProgram(p, silent);
      setToast(res.message);
      if (res.ok) loadPrograms();
    } finally {
      setBusyId(null);
    }
  };

  const filteredPrograms = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = programs.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.publisher.toLowerCase().includes(q) ||
        p.version.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      if (sortBy === 'size') return b.sizeMB - a.sizeMB;
      if (sortBy === 'date') return (b.installDate || '').localeCompare(a.installDate || '');
      return a.name.localeCompare(b.name);
    });
  }, [programs, search, sortBy]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Startup Manager (5 Vị Trí) & Gỡ Cài Đặt Nhanh
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Quản lý toàn bộ mục khởi động cùng Windows (Registry Run, RunOnce, Startup Folder) và gỡ phần mềm 32/64-bit chế độ Silent.
          </p>
        </div>

        <div className="flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setSubTab('startup')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'startup'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" /> Startup ({startups.length})
          </button>
          <button
            onClick={() => setSubTab('uninstall')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'uninstall'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <PackageX className="w-3.5 h-3.5" /> Gỡ Phần Mềm ({programs.length})
          </button>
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

      {subTab === 'startup' && (
        <div className="space-y-4">
          {/* Add New Startup */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-blue-600" /> Thêm mục khởi động cùng Windows
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Tên mục (vd: Unikey)"
                className="md:col-span-3 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              />
              <div className="md:col-span-5 flex gap-1.5">
                <input
                  value={newCmd}
                  onChange={(e) => setNewCmd(e.target.value)}
                  placeholder='Đường dẫn .exe (vd: "C:\Tools\UniKeyNT.exe")'
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
                />
                <button
                  onClick={handlePickExe}
                  className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                  title="Chọn tệp thực thi"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                </button>
              </div>
              <select
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as 'User' | 'Machine')}
                className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              >
                <option value="User">HKCU (User)</option>
                <option value="Machine">HKLM (Toàn máy)</option>
              </select>
              <button
                onClick={handleAddStartup}
                className="md:col-span-2 px-3 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-semibold"
              >
                Thêm mới
              </button>
            </div>
          </div>

          {/* Startup Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Danh sách mục khởi động đa vị trí ({startups.length})
              </span>
              <button
                onClick={loadStartup}
                disabled={loadingStartup}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingStartup ? 'animate-spin' : ''}`} /> Làm mới
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Tên</th>
                    <th className="px-4 py-2.5 font-semibold">Vị trí</th>
                    <th className="px-4 py-2.5 font-semibold">Lệnh / Đường dẫn</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {startups.map((item, idx) => (
                    <tr key={`${item.scope}-${item.name}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">
                        {item.name}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium">
                          {item.locationLabel || item.scope}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-400 max-w-md truncate">
                        {item.command}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => handleRunStartup(item)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-semibold"
                        >
                          <Play className="w-3 h-3" /> Chạy
                        </button>
                        <button
                          onClick={() => handleRemoveStartup(item)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-semibold"
                        >
                          <Trash2 className="w-3 h-3" /> Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                  {startups.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        {loadingStartup ? 'Đang quét 5 vị trí khởi động...' : 'Không có mục khởi động nào.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'uninstall' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2.5 justify-between">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm phần mềm theo tên, nhà phát hành, phiên bản..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'name' | 'size' | 'date')}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              >
                <option value="name">Sắp xếp: Tên A-Z</option>
                <option value="size">Sắp xếp: Dung lượng lớn nhất</option>
                <option value="date">Sắp xếp: Ngày cài mới nhất</option>
              </select>
              <button
                onClick={loadPrograms}
                disabled={loadingProg}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingProg ? 'animate-spin' : ''}`} /> Quét lại
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 sticky top-0">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Phần mềm</th>
                  <th className="px-4 py-2.5 font-semibold">Nhà phát hành</th>
                  <th className="px-4 py-2.5 font-semibold">Phiên bản</th>
                  <th className="px-4 py-2.5 font-semibold">Dung lượng</th>
                  <th className="px-4 py-2.5 font-semibold">Kiến trúc</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Gỡ cài đặt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPrograms.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100 max-w-xs truncate">
                      {p.name}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400 max-w-[180px] truncate">
                      {p.publisher || '—'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                      {p.version || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                      {p.sizeMB > 0 ? `${p.sizeMB} MB` : '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold">
                        {p.arch}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        disabled={busyId === p.id}
                        onClick={() => handleUninstall(p, false)}
                        className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[11px] font-semibold"
                      >
                        Gỡ chuẩn
                      </button>
                      <button
                        disabled={busyId === p.id}
                        onClick={() => handleUninstall(p, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                        title="Gỡ âm thầm tự động bỏ qua hộp thoại xác nhận"
                      >
                        <Zap className="w-3 h-3" /> Silent
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredPrograms.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      {loadingProg ? 'Đang quét Registry phần mềm 32-bit & 64-bit...' : 'Không tìm thấy phần mềm phù hợp.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
