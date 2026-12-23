import React, { useEffect, useState } from 'react';
import {
  Trash2,
  HardDrive,
  Folder,
  File,
  RefreshCw,
  ArrowUp,
  ExternalLink,
  CheckSquare,
  Square,
  Sparkles,
} from 'lucide-react';
import { CleanupCategory, DiskAnalyzerItem, DiskVolume, formatBytes } from '../types';

interface CleanerPageProps {
  volumes: DiskVolume[];
  onOpenLog: () => void;
}

export const CleanerPage: React.FC<CleanerPageProps> = ({ volumes, onOpenLog }) => {
  const [subTab, setSubTab] = useState<'clean' | 'treesize'>('clean');

  // Deep Clean state
  const [categories, setCategories] = useState<CleanupCategory[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set(['user-temp', 'browser-cache']));
  const [scanningClean, setScanningClean] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [cleanMsg, setCleanMsg] = useState('');

  // TreeSize Mini state
  const [currentPath, setCurrentPath] = useState('C:\\');
  const [diskItems, setDiskItems] = useState<DiskAnalyzerItem[]>([]);
  const [analyzing, setAnalyzing] = useState(false);

  const scanJunk = async () => {
    setScanningClean(true);
    try {
      const list = await window.winkit.cleaner.scan();
      setCategories(list);
    } finally {
      setScanningClean(false);
    }
  };

  useEffect(() => {
    scanJunk();
  }, []);

  const toggleCat = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleClean = async () => {
    if (selected.size === 0) return;
    setCleaning(true);
    setCleanMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.cleaner.run(Array.from(selected));
      setCleanMsg(res.message);
      await scanJunk();
    } finally {
      setCleaning(false);
    }
  };

  const analyzePath = async (targetPath: string) => {
    setCurrentPath(targetPath);
    setAnalyzing(true);
    try {
      const items = await window.winkit.cleaner.analyzeDisk(targetPath);
      setDiskItems(items);
    } finally {
      setAnalyzing(false);
    }
  };

  const goUp = () => {
    const clean = currentPath.replace(/\\+$/, '');
    const idx = clean.lastIndexOf('\\');
    if (idx > 1) {
      const parent = clean.slice(0, idx) + '\\';
      analyzePath(parent);
    }
  };

  const totalSelectedBytes = categories
    .filter((c) => selected.has(c.id))
    .reduce((acc, c) => acc + c.sizeBytes, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Dọn Rác Sâu & Phân Tích Ổ Đĩa</h2>
          <p className="text-xs text-slate-500">
            Giải phóng dung lượng file tạm an toàn và soi nhanh thư mục chiếm dung lượng kiểu TreeSize Mini.
          </p>
        </div>

        <div className="flex bg-slate-200/80 p-1 rounded-xl">
          <button
            onClick={() => setSubTab('clean')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              subTab === 'clean' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" /> Dọn Rác Sâu
          </button>
          <button
            onClick={() => {
              setSubTab('treesize');
              if (diskItems.length === 0) analyzePath(currentPath);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              subTab === 'treesize' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" /> Phân Tích Ổ Đĩa
          </button>
        </div>
      </div>

      {subTab === 'clean' ? (
        <div className="space-y-4">
          {cleanMsg && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              {cleanMsg}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-600">
                Ước tính giải phóng:{' '}
                <strong className="text-slate-900 text-sm">{formatBytes(totalSelectedBytes)}</strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={scanJunk}
                  disabled={scanningClean}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-medium"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${scanningClean ? 'animate-spin' : ''}`} />
                  Quét lại
                </button>
                <button
                  onClick={handleClean}
                  disabled={cleaning || selected.size === 0}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {cleaning ? 'Đang dọn...' : `Dọn ${selected.size} hạng mục`}
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {categories.map((cat) => {
                const isChecked = selected.has(cat.id);
                return (
                  <div
                    key={cat.id}
                    onClick={() => toggleCat(cat.id)}
                    className={`px-4 py-3.5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                      isChecked ? 'bg-rose-50/40' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 text-rose-600 shrink-0">
                        {isChecked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-400" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-slate-900">{cat.name}</span>
                          {cat.requiresAdmin && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-medium">
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
                        <div className="text-[11px] font-mono text-slate-400 truncate">{cat.pathHint}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold text-sm text-slate-800">{formatBytes(cat.sizeBytes)}</div>
                      {cat.fileCount > 0 && (
                        <div className="text-[11px] text-slate-400">{cat.fileCount.toLocaleString()} file</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {(volumes.length > 0 ? volumes.map((v) => `${v.driveLetter}\\`) : ['C:\\']).map((drv) => (
                <button
                  key={drv}
                  onClick={() => analyzePath(drv)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                    currentPath.toUpperCase().startsWith(drv.toUpperCase())
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Ổ {drv}
                </button>
              ))}
              <button
                onClick={goUp}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-medium hover:bg-slate-100"
              >
                <ArrowUp className="w-3.5 h-3.5" /> Lên 1 cấp
              </button>
              <span className="text-xs font-mono text-slate-600 px-2">{currentPath}</span>
            </div>

            <button
              onClick={() => analyzePath(currentPath)}
              disabled={analyzing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />
              {analyzing ? 'Đang quét...' : 'Phân tích'}
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {analyzing ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Đang tính toán dung lượng thư mục trong {currentPath}...
              </div>
            ) : diskItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Không có dữ liệu hoặc thư mục trống.
              </div>
            ) : (
              diskItems.map((item) => (
                <div
                  key={item.fullPath}
                  className="px-4 py-2.5 flex items-center justify-between gap-4 hover:bg-slate-50 text-xs"
                >
                  <div
                    onClick={() => item.isDirectory && analyzePath(item.fullPath)}
                    className={`flex items-center gap-2.5 min-w-0 flex-1 ${
                      item.isDirectory ? 'cursor-pointer hover:text-blue-600' : ''
                    }`}
                  >
                    {item.isDirectory ? (
                      <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                    ) : (
                      <File className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className="font-medium text-slate-800 truncate">{item.name}</span>
                  </div>

                  <div className="w-36 hidden sm:block">
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${Math.min(item.percent, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="w-24 text-right font-mono font-semibold text-slate-700 shrink-0">
                    {formatBytes(item.sizeBytes)}
                  </div>

                  <button
                    onClick={() => window.winkit.cleaner.openPath(item.fullPath)}
                    className="p-1 rounded hover:bg-slate-200 text-slate-500"
                    title="Mở trong Explorer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
