import React, { useState } from 'react';
import {
  FileText,
  Languages,
  ClipboardCopy,
  FileUp,
  Download,
  Wrench,
  KeyRound,
  FileCheck2,
  ArrowRightLeft,
  RefreshCw,
} from 'lucide-react';
import { OdtConfigOptions, VnCharset } from '../types';

interface OfficePageProps {
  onOpenLog: () => void;
}

const OFFICE_APPS = [
  { id: 'Word', label: 'Word' },
  { id: 'Excel', label: 'Excel' },
  { id: 'PowerPoint', label: 'PowerPoint' },
  { id: 'Outlook', label: 'Outlook' },
  { id: 'Access', label: 'Access' },
  { id: 'Publisher', label: 'Publisher' },
  { id: 'OneNote', label: 'OneNote' },
];

export const OfficePage: React.FC<OfficePageProps> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<'font' | 'odt' | 'tools'>('font');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Font converter state
  const [fromCharset, setFromCharset] = useState<VnCharset>('tcvn3');
  const [toCharset, setToCharset] = useState<VnCharset>('unicode');
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');

  // ODT state
  const [productId, setProductId] =
    useState<OdtConfigOptions['productId']>('ProPlus2024Volume');
  const [arch, setArch] = useState<'64' | '32'>('64');
  const [language, setLanguage] = useState<'vi-VN' | 'en-US'>('vi-VN');
  const [detachedInstall, setDetachedInstall] = useState(false);
  const [selectedApps, setSelectedApps] = useState<string[]>([
    'Word',
    'Excel',
    'PowerPoint',
  ]);

  const handleConvertText = async () => {
    const res = await window.winkit.office.convertText(inputText, fromCharset, toCharset);
    setOutputText(res);
  };

  const handleConvertClipboard = async () => {
    setBusy(true);
    try {
      const res = await window.winkit.office.convertClipboard(fromCharset, toCharset);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConvertDocx = async () => {
    const file = await window.winkit.dialog.pickDocx();
    if (!file) return;
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.office.convertDocx(file, fromCharset, toCharset);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleOfficeApp = (id: string) => {
    setSelectedApps((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const handleRunOdt = async (mode: 'install' | 'download') => {
    if (selectedApps.length === 0) {
      setStatusMsg('Vui lòng chọn ít nhất 1 ứng dụng Office.');
      return;
    }
    let targetDir: string | undefined;
    if (mode === 'download') {
      const picked = await window.winkit.dialog.pickFolder('Chọn thư mục lưu bộ cài Office Offline');
      if (!picked) return;
      targetDir = picked;
    }
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.office.runOdt({
        productId,
        arch,
        language,
        apps: selectedApps,
        mode,
        detached: detachedInstall,
        targetDir,
      });
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateNd30 = async () => {
    const folder = await window.winkit.dialog.pickFolder('Chọn thư mục lưu file mẫu chuẩn NĐ30');
    if (!folder) return;
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.office.createNd30(folder);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleFixSignIn = async () => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.office.fixSignIn();
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCheckLicense = async () => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.office.checkLicense();
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Office, Chuẩn NĐ30 & Chuyển Mã Font VN</h2>
          <p className="text-xs text-slate-500">
            Chuyển mã TCVN3 / VNI / Unicode offline (Clipboard & .docx), cài Office sạch qua Microsoft ODT & mẫu chuẩn NĐ30.
          </p>
        </div>

        <div className="flex bg-slate-200/80 p-1 rounded-xl">
          <button
            onClick={() => setSubTab('font')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'font' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Languages className="w-3.5 h-3.5" /> Chuyển Mã Font
          </button>
          <button
            onClick={() => setSubTab('odt')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'odt' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> Cài Office ODT
          </button>
          <button
            onClick={() => setSubTab('tools')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'tools' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" /> NĐ30 & Sửa Lỗi
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: FONT CONVERTER */}
      {subTab === 'font' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-600">Nguồn:</span>
              <select
                value={fromCharset}
                onChange={(e) => setFromCharset(e.target.value as VnCharset)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-800"
              >
                <option value="tcvn3">TCVN3 (ABC / .VnTime)</option>
                <option value="vni">VNI-Windows</option>
                <option value="unicode">Unicode (Times New Roman)</option>
              </select>

              <button
                onClick={() => {
                  const tmp = fromCharset;
                  setFromCharset(toCharset);
                  setToCharset(tmp);
                }}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                title="Đảo chiều"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
              </button>

              <span className="font-semibold text-slate-600">Đích:</span>
              <select
                value={toCharset}
                onChange={(e) => setToCharset(e.target.value as VnCharset)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-800"
              >
                <option value="unicode">Unicode (Times New Roman)</option>
                <option value="tcvn3">TCVN3 (ABC / .VnTime)</option>
                <option value="vni">VNI-Windows</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleConvertClipboard}
                disabled={busy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <ClipboardCopy className="w-3.5 h-3.5" />
                Chuyển mã Clipboard 1-Click
              </button>
              <button
                onClick={handleConvertDocx}
                disabled={busy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <FileUp className="w-3.5 h-3.5" />
                Chuyển mã file .DOCX
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Văn bản đầu vào</label>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                rows={7}
                placeholder="Dán văn bản bị lỗi font TCVN3 (.VnTime) hoặc VNI vào đây..."
                className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 select-text"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Kết quả sau chuyển mã</label>
                {outputText && (
                  <button
                    onClick={() => window.winkit.system.copyText(outputText)}
                    className="text-xs text-blue-600 hover:underline font-medium"
                  >
                    Sao chép kết quả
                  </button>
                )}
              </div>
              <textarea
                value={outputText}
                readOnly
                rows={7}
                placeholder="Kết quả sẽ hiển thị tại đây..."
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm select-text"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleConvertText}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              Chuyển mã văn bản
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: OFFICE ODT */}
      {subTab === 'odt' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Phiên bản Microsoft Office</label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value as OdtConfigOptions['productId'])}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                <option value="O365ProPlusRetail">Microsoft 365 Apps for Enterprise</option>
                <option value="ProPlus2024Volume">Office LTSC 2024 Professional Plus</option>
                <option value="ProPlus2021Volume">Office LTSC 2021 Professional Plus</option>
                <option value="ProPlus2019Volume">Office 2019 Professional Plus</option>
                <option value="ProPlus2016Volume">Office 2016 Professional Plus</option>
                <option value="VisioPro2021Volume">Microsoft Visio Professional 2021</option>
                <option value="ProjectPro2021Volume">Microsoft Project Professional 2021</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Kiến trúc</label>
              <select
                value={arch}
                onChange={(e) => setArch(e.target.value as '64' | '32')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                <option value="64">64-bit (Khuyên dùng)</option>
                <option value="32">32-bit (Tương thích Add-in cũ)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Ngôn ngữ giao diện</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'vi-VN' | 'en-US')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                <option value="vi-VN">Tiếng Việt (vi-VN)</option>
                <option value="en-US">English (en-US)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">Chọn thành phần muốn cài đặt:</div>
            <div className="flex flex-wrap gap-2">
              {OFFICE_APPS.map((app) => {
                const active = selectedApps.includes(app.id);
                return (
                  <button
                    key={app.id}
                    onClick={() => toggleOfficeApp(app.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {app.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
            <input
              type="checkbox"
              checked={detachedInstall}
              onChange={(e) => setDetachedInstall(e.target.checked)}
            />
            Chạy ngầm độc lập (Silent Background — có thể tắt ICTC WinKit mà Office vẫn tự tải & cài xong)
          </label>

          <div className="pt-2 flex flex-wrap items-center gap-3 border-t border-slate-100">
            <button
              onClick={() => handleRunOdt('install')}
              disabled={busy}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Cài đặt trực tiếp từ Microsoft CDN
            </button>
            <button
              onClick={() => handleRunOdt('download')}
              disabled={busy}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              Tải bộ cài Offline về ổ cứng
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: ND30 & FIX OFFICE */}
      {subTab === 'tools' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-4">
            <div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div className="font-bold text-sm text-slate-900">Tạo mẫu Word chuẩn NĐ30/2020</div>
              <p className="text-xs text-slate-500 mt-1">
                Khổ A4, lề chuẩn hành chính (Trên 2cm · Dưới 2cm · Trái 3cm · Phải 1.5cm), Times New Roman 14pt, Quốc hiệu & Tiêu ngữ.
              </p>
            </div>
            <button
              onClick={handleCreateNd30}
              disabled={busy}
              className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Tạo & Mở file mẫu .DOCX
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-4">
            <div>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                <Wrench className="w-5 h-5" />
              </div>
              <div className="font-bold text-sm text-slate-900">Sửa lỗi đăng nhập & 0xC004F011</div>
              <p className="text-xs text-slate-500 mt-1">
                Khắc phục lỗi trắng khung đăng nhập tài khoản Microsoft 365, treo xác thực WAM/ADAL và xóa cache lỗi bản quyền.
              </p>
            </div>
            <button
              onClick={handleFixSignIn}
              disabled={busy}
              className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
            >
              Sửa lỗi Office 1-Click
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-4">
            <div>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="font-bold text-sm text-slate-900">Kiểm tra bản quyền Win & Office</div>
              <p className="text-xs text-slate-500 mt-1">
                Xem trạng thái kích hoạt chính hãng của Windows (`slmgr /xpr`) và Office (`ospp.vbs /dstatus`) ngay trong cửa sổ Log.
              </p>
            </div>
            <button
              onClick={handleCheckLicense}
              disabled={busy}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              Kiểm tra bản quyền
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
