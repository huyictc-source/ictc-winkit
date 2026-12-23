import React, { useEffect, useState } from 'react';
import {
  Disc,
  Usb,
  FileCode2,
  Download,
  ExternalLink,
  RefreshCw,
  Play,
  FolderOpen,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { UnattendOptions, UsbDriveInfo, WimEditionInfo } from '../types';

interface InstallBootPageProps {
  onOpenLog: () => void;
}

const OFFICIAL_ISO_LINKS = [
  {
    name: 'Windows 11 ISO Chính Chủ (Microsoft)',
    desc: 'Tải trực tiếp bản Windows 11 mới nhất từ máy chủ Microsoft.',
    url: 'https://www.microsoft.com/software-download/windows11',
  },
  {
    name: 'Windows 10 ISO Chính Chủ (Microsoft)',
    desc: 'Tải công cụ Media Creation Tool / ISO gốc Windows 10.',
    url: 'https://www.microsoft.com/software-download/windows10',
  },
  {
    name: 'Windows 11 Enterprise / LTSC Evaluation',
    desc: 'Trang Microsoft Evaluation Center dành cho kỹ thuật viên & doanh nghiệp.',
    url: 'https://www.microsoft.com/en-us/evalcenter/evaluate-windows-11-enterprise',
  },
];

export const InstallBootPage: React.FC<InstallBootPageProps> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<'iso' | 'unattend' | 'usb'>('iso');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // ISO state
  const [isoPath, setIsoPath] = useState('');
  const [mountedDrive, setMountedDrive] = useState('');
  const [editions, setEditions] = useState<WimEditionInfo[]>([]);
  const [bypassTpmSetup, setBypassTpmSetup] = useState(true);

  // Unattend state
  const [unattend, setUnattend] = useState<UnattendOptions>({
    username: 'KTV',
    password: '',
    computerName: 'PC-WINDOWS',
    timeZone: 'SE Asia Standard Time',
    vietnameseLocale: true,
    bypassWin11Checks: true,
    bypassNro: true,
    disableBitLockerAuto: true,
  });
  const [xmlPreview, setXmlPreview] = useState('');

  // USB state
  const [usbDrives, setUsbDrives] = useState<UsbDriveInfo[]>([]);

  const loadUsb = async () => {
    const list = await window.winkit.install.listUsb();
    setUsbDrives(list);
  };

  useEffect(() => {
    loadUsb();
  }, []);

  const handlePickAndInspectIso = async () => {
    const file = await window.winkit.dialog.pickIso();
    if (!file) return;
    setIsoPath(file);
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.install.inspectIso(file);
      setStatusMsg(res.message);
      setMountedDrive(res.driveLetter || '');
      setEditions(res.editions);
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchSetup = async () => {
    if (!mountedDrive) return;
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.install.launchSetup(mountedDrive, bypassTpmSetup);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewXml = async () => {
    const xml = await window.winkit.install.previewUnattend(unattend);
    setXmlPreview(xml);
  };

  const handleSaveXml = async () => {
    const folder = await window.winkit.dialog.pickFolder('Chọn thư mục gốc USB cài Win hoặc thư mục lưu autounattend.xml');
    if (!folder) return;
    onOpenLog();
    const res = await window.winkit.install.saveUnattend(folder, unattend);
    setStatusMsg(res.message);
  };

  const handleInstallUsbTool = async (wingetId: string) => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.apps.install([wingetId]);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Cài Win 1-Click, Custom Unattend & USB Boot</h2>
          <p className="text-xs text-slate-500">
            Mount ISO cài Win không cần USB (Bypass TPM Win 11), tạo file trả lời tự động autounattend.xml & quản lý USB Boot.
          </p>
        </div>

        <div className="flex bg-slate-200/80 p-1 rounded-xl">
          {[
            { id: 'iso', label: 'Cài từ ISO & Kho ISO', icon: <Disc className="w-3.5 h-3.5" /> },
            { id: 'unattend', label: 'Tạo autounattend.xml', icon: <FileCode2 className="w-3.5 h-3.5" /> },
            { id: 'usb', label: 'USB Boot (Rufus/Ventoy)', icon: <Usb className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                subTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: ISO INSTALLER & OFFICIAL LINKS */}
      {subTab === 'iso' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm text-slate-900">Cài Windows trực tiếp từ file ISO (Không cần USB)</div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chọn file `.iso` Windows 10/11 để Mount tự động, xem các phiên bản bên trong và chạy Setup (có Bypass TPM 2.0 / CPU Win 11).
                </p>
              </div>
              <button
                onClick={handlePickAndInspectIso}
                disabled={busy}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Disc className="w-4 h-4" />}
                Chọn & Mount file ISO
              </button>
            </div>

            {isoPath && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-mono text-slate-700 truncate">
                  ISO: <strong>{isoPath}</strong> {mountedDrive && `→ Ổ ${mountedDrive}`}
                </div>

                {editions.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {editions.map((ed) => (
                      <div key={ed.index} className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
                        <div className="font-semibold text-slate-800">
                          #{ed.index} {ed.name}
                        </div>
                        <div className="text-[11px] text-slate-500">Dung lượng ảnh: {ed.sizeGB} GB</div>
                      </div>
                    ))}
                  </div>
                )}

                {mountedDrive && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bypassTpmSetup}
                        onChange={(e) => setBypassTpmSetup(e.target.checked)}
                        className="rounded text-blue-600"
                      />
                      Bật Bypass TPM 2.0 / CPU Win 11 (`/product server`)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => window.winkit.install.openIsoFolder(mountedDrive)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold"
                      >
                        <FolderOpen className="w-3.5 h-3.5" /> Mở ổ {mountedDrive}
                      </button>
                      <button
                        onClick={handleLaunchSetup}
                        disabled={busy}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        <Play className="w-3.5 h-3.5" /> Chạy Cài Windows
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Kho Link Tải ISO Windows Gốc Chính Chủ (Microsoft)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {OFFICIAL_ISO_LINKS.map((item) => (
                <button
                  key={item.name}
                  onClick={() => window.winkit.system.openExternal(item.url)}
                  className="text-left p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 transition-colors"
                >
                  <div className="font-semibold text-xs text-slate-900 flex items-center justify-between gap-2">
                    <span>{item.name}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AUTOUNATTEND.XML GENERATOR */}
      {subTab === 'unattend' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Tên tài khoản Local (Admin)</label>
              <input
                type="text"
                value={unattend.username}
                onChange={(e) => setUnattend({ ...unattend, username: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Mật khẩu (để trống nếu không đặt)</label>
              <input
                type="text"
                value={unattend.password}
                onChange={(e) => setUnattend({ ...unattend, password: e.target.value })}
                placeholder="Để trống = đăng nhập tự động"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Tên máy tính (Computer Name)</label>
              <input
                type="text"
                value={unattend.computerName}
                onChange={(e) => setUnattend({ ...unattend, computerName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {[
              { key: 'bypassWin11Checks', label: 'Bypass TPM 2.0, Secure Boot, RAM & CPU Windows 11' },
              { key: 'bypassNro', label: 'Bỏ qua yêu cầu đăng nhập tài khoản Microsoft (BypassNRO)' },
              { key: 'disableBitLockerAuto', label: 'Ngăn Windows tự động mã hóa BitLocker ổ cứng' },
              { key: 'vietnameseLocale', label: 'Thiết lập múi giờ Việt Nam (UTC+7) & định dạng vi-VN' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(unattend[item.key as keyof UnattendOptions])}
                  onChange={(e) =>
                    setUnattend({ ...unattend, [item.key]: e.target.checked })
                  }
                  className="rounded text-blue-600"
                />
                {item.label}
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              onClick={handlePreviewXml}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
            >
              Xem trước XML
            </button>
            <button
              onClick={handleSaveXml}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              <Save className="w-3.5 h-3.5" /> Lưu file autounattend.xml vào USB / Thư mục
            </button>
          </div>

          {xmlPreview && (
            <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-60 select-text">
              {xmlPreview}
            </pre>
          )}
        </div>
      )}

      {/* TAB 3: USB BOOT */}
      {subTab === 'usb' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Usb className="w-4 h-4 text-blue-600" /> USB đang kết nối trên máy
              </div>
              <button
                onClick={loadUsb}
                className="flex items-center gap-1 text-xs text-blue-600 hover:underline font-medium"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Quét lại USB
              </button>
            </div>

            {usbDrives.length === 0 ? (
              <div className="text-xs text-slate-400 italic py-3">
                Chưa phát hiện ổ USB nào đang cắm vào máy tính.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {usbDrives.map((u) => (
                  <div
                    key={u.diskNumber}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        Disk #{u.diskNumber}: {u.friendlyName}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        Dung lượng: <strong>{u.sizeGB} GB</strong> · Chuẩn: {u.partitionStyle} · Ổ: {u.driveLetters || 'Chưa gán'}
                      </div>
                    </div>
                    <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="font-bold text-sm text-slate-900">Ventoy (USB Multi-Boot 2 phân vùng ẩn chống virus)</div>
                <p className="text-xs text-slate-500 mt-1">
                  Chuẩn mã nguồn mở tốt nhất cho KTV: tạo phân vùng boot ẩn, chỉ cần chép nhiều file ISO Win 7/10/11 & WinPE cứu hộ vào USB là boot được cả UEFI và Legacy.
                </p>
              </div>
              <button
                onClick={() => handleInstallUsbTool('Ventoy.Ventoy')}
                disabled={busy}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" /> Cài nhanh Ventoy (Winget)
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="font-bold text-sm text-slate-900">Rufus (Tạo USB cài Windows chuẩn UEFI/Legacy)</div>
                <p className="text-xs text-slate-500 mt-1">
                  Công cụ mã nguồn mở nổi tiếng để ghi 1 file ISO Windows ra USB, tích hợp sẵn tùy chọn Bypass TPM/Secure Boot/tài khoản Microsoft.
                </p>
              </div>
              <button
                onClick={() => handleInstallUsbTool('Rufus.Rufus')}
                disabled={busy}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" /> Cài nhanh Rufus (Winget)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
