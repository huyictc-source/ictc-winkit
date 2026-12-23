import React, { useEffect, useState } from 'react';
import {
  Smartphone,
  QrCode,
  Wifi,
  Play,
  Square,
  RefreshCw,
  Plus,
  Trash2,
  FolderOpen,
  Download,
} from 'lucide-react';
import { AdbDeviceInfo, formatBytes, LanShareStatus } from '../types';

interface PhoneLinkPageProps {
  onOpenLog: () => void;
}

export const PhoneLinkPage: React.FC<PhoneLinkPageProps> = ({ onOpenLog }) => {
  const [toolsReady, setToolsReady] = useState<{ scrcpy: boolean; adb: boolean }>({
    scrcpy: false,
    adb: false,
  });
  const [devices, setDevices] = useState<AdbDeviceInfo[]>([]);
  const [turnOffScreen, setTurnOffScreen] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [wifiIp, setWifiIp] = useState('');
  const [lanStatus, setLanStatus] = useState<LanShareStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const refreshPhoneState = async () => {
    const [avail, devs, lan] = await Promise.all([
      window.winkit.phone.checkScrcpy(),
      window.winkit.phone.listAdbDevices(),
      window.winkit.phone.getLanStatus(),
    ]);
    setToolsReady(avail);
    setDevices(devs);
    setLanStatus(lan);
  };

  useEffect(() => {
    refreshPhoneState();
  }, []);

  const handleInstallScrcpy = async () => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.apps.install(['Genymobile.scrcpy']);
      setStatusMsg(res.message);
      await refreshPhoneState();
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchScrcpy = async (serial?: string) => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.phone.launchScrcpy({
        serial,
        turnScreenOff: turnOffScreen,
        alwaysOnTop,
        maxFps: 60,
      });
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConnectWifi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wifiIp.trim()) return;
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.phone.connectWifi(wifiIp);
      setStatusMsg(res.message);
      await refreshPhoneState();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLanShare = async () => {
    setBusy(true);
    onOpenLog();
    try {
      const next = lanStatus?.running
        ? await window.winkit.phone.stopLanShare()
        : await window.winkit.phone.startLanShare();
      setLanStatus(next);
    } finally {
      setBusy(false);
    }
  };

  const handleAddFile = async () => {
    const file = await window.winkit.dialog.pickAnyFile();
    if (!file) return;
    const next = await window.winkit.phone.addSharedFile(file);
    setLanStatus(next);
  };

  const handleRemoveFile = async (id: string) => {
    const next = await window.winkit.phone.removeSharedFile(id);
    setLanStatus(next);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Liên Kết Điện Thoại (Scrcpy 60 FPS & QR Share LAN)</h2>
        <p className="text-xs text-slate-500">
          Chiếu & điều khiển màn hình Android 60 FPS qua USB/Wi-Fi, kèm máy chủ quét mã QR gửi/nhận file & Clipboard 2 chiều cho mọi iPhone/Android không cần cài app.
        </p>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* LEFT: QR SHARE LAN */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-blue-600" /> Quét QR Gửi/Nhận File & Clipboard LAN
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Dùng Camera iPhone/Android quét mã QR (cùng Wi-Fi), không cần cài app.
              </p>
            </div>
            <button
              onClick={handleToggleLanShare}
              disabled={busy}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white ${
                lanStatus?.running
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {lanStatus?.running ? (
                <>
                  <Square className="w-3.5 h-3.5" /> Tắt máy chủ
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Bật QR Share
                </>
              )}
            </button>
          </div>

          {lanStatus?.running ? (
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              {lanStatus.qrDataUrl && (
                <img
                  src={lanStatus.qrDataUrl}
                  alt="QR LAN Share"
                  className="w-44 h-44 rounded-xl border border-slate-200 bg-white p-1.5 shrink-0"
                />
              )}
              <div className="space-y-2 text-xs min-w-0">
                <div className="font-semibold text-emerald-700">Máy chủ LAN đang hoạt động!</div>
                <div className="font-mono text-slate-800 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 break-all select-text">
                  {lanStatus.url}
                </div>
                <div className="text-slate-500">
                  Thư mục lưu file nhận từ điện thoại:
                  <div className="font-mono text-[11px] text-slate-700 truncate">{lanStatus.receiveDir}</div>
                </div>
                <button
                  onClick={() => window.winkit.cleaner.openPath(lanStatus.receiveDir)}
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                >
                  <FolderOpen className="w-3.5 h-3.5" /> Mở thư mục file đã nhận
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
              Bấm <strong>"Bật QR Share"</strong> để khởi tạo mã QR chia sẻ file & Clipboard 2 chiều trong mạng Wi-Fi nội bộ.
            </div>
          )}

          {/* Shared files from PC to Phone */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                File chia sẻ từ PC → Điện thoại ({lanStatus?.sharedFiles.length ?? 0})
              </span>
              <button
                onClick={handleAddFile}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm file
              </button>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {(lanStatus?.sharedFiles ?? []).map((f) => (
                <div
                  key={f.id}
                  className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                >
                  <span className="truncate font-medium text-slate-800">
                    {f.name} <span className="text-slate-400">({formatBytes(f.size)})</span>
                  </span>
                  <button
                    onClick={() => handleRemoveFile(f.id)}
                    className="text-rose-500 hover:text-rose-700 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: SCRCPY ANDROID 60 FPS */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-600" /> Chiếu & Điều Khiển Android (Scrcpy 60 FPS)
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Trạng thái: Scrcpy{' '}
                <strong className={toolsReady.scrcpy ? 'text-emerald-600' : 'text-rose-600'}>
                  {toolsReady.scrcpy ? 'Sẵn sàng' : 'Chưa cài'}
                </strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!toolsReady.scrcpy && (
                <button
                  onClick={handleInstallScrcpy}
                  disabled={busy}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Cài Scrcpy
                </button>
              )}
              <button
                onClick={refreshPhoneState}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                title="Quét lại thiết bị ADB"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-700">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={turnOffScreen}
                onChange={(e) => setTurnOffScreen(e.target.checked)}
                className="rounded text-blue-600"
              />
              Tắt màn hình điện thoại khi chiếu
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={alwaysOnTop}
                onChange={(e) => setAlwaysOnTop(e.target.checked)}
                className="rounded text-blue-600"
              />
              Luôn hiển thị trên cùng
            </label>
          </div>

          {/* ADB Devices List */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600">Thiết bị Android đang kết nối:</div>
            {devices.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                Chưa thấy thiết bị Android. Hãy bật <strong>USB Debugging</strong> trên điện thoại, cắm cáp USB rồi bấm nút làm mới.
              </div>
            ) : (
              devices.map((d) => (
                <div
                  key={d.serial}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{d.model}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {d.serial} · {d.state}
                    </div>
                  </div>
                  <button
                    onClick={() => handleLaunchScrcpy(d.serial)}
                    disabled={busy || !toolsReady.scrcpy}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" /> Chiếu 60 FPS
                  </button>
                </div>
              ))
            )}
          </div>

          {/* ADB Wi-Fi Connect */}
          <form onSubmit={handleConnectWifi} className="pt-2 border-t border-slate-100 space-y-2">
            <div className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-sky-600" /> Kết nối ADB không dây (Wi-Fi)
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={wifiIp}
                onChange={(e) => setWifiIp(e.target.value)}
                placeholder="Nhập IP điện thoại, ví dụ: 192.168.1.50"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
              <button
                type="submit"
                disabled={busy || !wifiIp.trim()}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
              >
                Kết nối Wi-Fi
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
