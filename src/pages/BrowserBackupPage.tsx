import React, { useEffect, useState } from 'react';
import {
  Globe,
  Archive,
  Upload,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { BrowserProfileStatus, CrackScanItem } from '../types';

interface Props {
  onOpenLog: () => void;
}

export const BrowserBackupPage: React.FC<Props> = ({ onOpenLog }) => {
  const [browsers, setBrowsers] = useState<BrowserProfileStatus[]>([]);
  const [selectedIds, setSelectedIds] = useState<BrowserProfileStatus['id'][]>([]);
  const [bkBookmarks, setBkBookmarks] = useState(true);
  const [bkHistory, setBkHistory] = useState(true);
  const [bkPasswords, setBkPasswords] = useState(true);

  const [productKey, setProductKey] = useState('');
  const [crackItems, setCrackItems] = useState<CrackScanItem[]>([]);
  const [scanningCrack, setScanningCrack] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadBrowsers = async () => {
    const list = await window.winkit.backup.listBrowsers();
    setBrowsers(list);
    setSelectedIds(list.filter((b) => b.installed).map((b) => b.id));
  };

  useEffect(() => {
    loadBrowsers();
  }, []);

  const toggleBrowser = (id: BrowserProfileStatus['id']) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBackupBrowsers = async () => {
    const folder = await window.winkit.dialog.pickFolder('Chọn thư mục lưu file ZIP sao lưu trình duyệt');
    if (!folder) return;
    onOpenLog();
    const res = await window.winkit.backup.backupBrowsers(
      selectedIds,
      { bookmarks: bkBookmarks, history: bkHistory, passwords: bkPasswords },
      folder
    );
    setToast(res.message);
  };

  const handleRestoreBrowsers = async () => {
    const zip = await window.winkit.dialog.pickZip();
    if (!zip) return;
    onOpenLog();
    const res = await window.winkit.backup.restoreBrowsers(zip);
    setToast(res.message);
  };

  const handleScanCrack = async () => {
    setScanningCrack(true);
    try {
      const items = await window.winkit.backup.scanCrack();
      setCrackItems(items);
      setToast(
        items.length === 0
          ? 'Hệ thống sạch! Không phát hiện công cụ crack KMSPico / KMSAuto / AutoKMS.'
          : `Phát hiện ${items.length} dấu vết công cụ crack KMS không an toàn.`
      );
    } finally {
      setScanningCrack(false);
    }
  };

  const handleRemoveCrack = async () => {
    onOpenLog();
    const res = await window.winkit.backup.removeCrack();
    setToast(res.message);
    handleScanCrack();
  };

  const handleActivateKey = async () => {
    if (!productKey.trim()) return;
    onOpenLog();
    const res = await window.winkit.backup.activateKey(productKey);
    setToast(res.message);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Sao Lưu Trình Duyệt & Bản Quyền / Gỡ Mã Độc Crack
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Đóng gói sao lưu Bookmarks, History, Passwords của Chrome, Edge, Cốc Cốc, Brave, Firefox ra file .ZIP; kích hoạt bản quyền hợp pháp và quét sạch crack KMSPico/KMSAuto.
        </p>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 flex items-center justify-between">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-[11px] font-bold">
            Đóng
          </button>
        </div>
      )}

      {/* Browser Backup & Restore */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-blue-600" /> Browser Backup & Restore
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleBackupBrowsers}
              disabled={selectedIds.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-semibold"
            >
              <Archive className="w-3.5 h-3.5" /> Sao lưu ra .ZIP
            </button>
            <button
              onClick={handleRestoreBrowsers}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <Upload className="w-3.5 h-3.5" /> Phục hồi từ .ZIP
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {browsers.map((b) => (
            <label
              key={b.id}
              className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                !b.installed
                  ? 'opacity-50 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                  : selectedIds.includes(b.id)
                  ? 'border-[#0052CC] bg-blue-50/40 dark:bg-blue-950/30'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  disabled={!b.installed}
                  checked={selectedIds.includes(b.id)}
                  onChange={() => toggleBrowser(b.id)}
                />
                {b.name}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {b.installed ? 'Đã cài đặt' : 'Chưa phát hiện'}
              </div>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
          <span className="font-semibold text-slate-600 dark:text-slate-400">Dữ liệu sao lưu:</span>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={bkBookmarks} onChange={(e) => setBkBookmarks(e.target.checked)} />
            Dấu trang (Bookmarks)
          </label>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={bkHistory} onChange={(e) => setBkHistory(e.target.checked)} />
            Lịch sử duyệt web (History)
          </label>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={bkPasswords} onChange={(e) => setBkPasswords(e.target.checked)} />
            Mật khẩu đã lưu (Passwords)
          </label>
        </div>
      </div>

      {/* License Activation & Crack Malware Cleaner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-emerald-600" /> Kích Hoạt Bản Quyền Windows Hợp Pháp
          </div>
          <p className="text-xs text-slate-500">
            Nhập Product Key bản quyền hợp lệ (Digital License / Retail / Volume) để nạp và kích hoạt qua slmgr.vbs.
          </p>
          <div className="flex gap-2">
            <input
              value={productKey}
              onChange={(e) => setProductKey(e.target.value)}
              placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono uppercase"
            />
            <button
              onClick={handleActivateKey}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              Kích hoạt
            </button>
          </div>
          <button
            onClick={async () => {
              onOpenLog();
              const res = await window.winkit.office.checkLicense();
              setToast(res.message);
            }}
            className="text-xs font-semibold text-[#0052CC] hover:underline"
          >
            Kiểm tra trạng thái bản quyền Windows & Office hiện tại →
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" /> Quét & Gỡ Mã Độc Crack (KMSPico / KMSAuto)
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={handleScanCrack}
                disabled={scanningCrack}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanningCrack ? 'animate-spin' : ''}`} /> Quét ngay
              </button>
              <button
                onClick={handleRemoveCrack}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" /> Gỡ sạch Crack
              </button>
            </div>
          </div>

          {crackItems.length === 0 ? (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Bấm "Quét ngay" để kiểm tra Scheduled Task, Service và tệp tin KMSPico / KMSAuto / AutoKMS.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {crackItems.map((c, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-xs">
                  <div className="font-bold text-rose-700 dark:text-rose-300">
                    [{c.category}] {c.name}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">{c.location}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
