import React, { useEffect, useState } from 'react';
import {
  HardDrive,
  Download,
  Upload,
  LockOpen,
  ShieldAlert,
  RefreshCw,
  Bug,
  Thermometer,
  Activity,
} from 'lucide-react';
import { BitLockerVolumeInfo, DiskVolume, SmartDiskInfo } from '../types';

interface DriverDiskPageProps {
  volumes: DiskVolume[];
  onOpenLog: () => void;
}

export const DriverDiskPage: React.FC<DriverDiskPageProps> = ({ volumes, onOpenLog }) => {
  const [bitlocker, setBitlocker] = useState<BitLockerVolumeInfo[]>([]);
  const [smartDisks, setSmartDisks] = useState<SmartDiskInfo[]>([]);
  const [selectedDrive, setSelectedDrive] = useState('');
  const [essentialOnly, setEssentialOnly] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const loadDiskStates = async () => {
    setLoadingData(true);
    try {
      const [bl, sm] = await Promise.all([
        window.winkit.driver.listBitLocker(),
        window.winkit.driver.getSmartHealth(),
      ]);
      setBitlocker(bl);
      setSmartDisks(sm);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadDiskStates();
    const nonC = volumes.find((v) => v.driveLetter.toUpperCase() !== 'C:');
    if (nonC) setSelectedDrive(nonC.driveLetter);
  }, [volumes]);

  const handleBackupDrivers = async () => {
    const folder = await window.winkit.dialog.pickFolder('Chọn thư mục để sao lưu Driver');
    if (!folder) return;
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.driver.backup(folder, essentialOnly);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreDrivers = async () => {
    const folder = await window.winkit.dialog.pickFolder('Chọn thư mục chứa bộ Driver đã sao lưu');
    if (!folder) return;
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.driver.restore(folder);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDisableBitLocker = async (mountPoint: string) => {
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.driver.disableBitLocker(mountPoint);
      setStatusMsg(res.message);
      await loadDiskStates();
    } finally {
      setBusy(false);
    }
  };

  const handleCleanShortcut = async () => {
    if (!selectedDrive) {
      setStatusMsg('Hãy nhập hoặc chọn ký tự ổ đĩa USB / dữ liệu (ví dụ: D: hoặc E:).');
      return;
    }
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.driver.cleanShortcut(selectedDrive);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDecryptEfs = async () => {
    const folder = await window.winkit.dialog.pickFolder('Chọn thư mục cần giải mã EFS');
    if (!folder) return;
    setBusy(true);
    setStatusMsg('');
    onOpenLog();
    try {
      const res = await window.winkit.driver.decryptEfs(folder);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Driver, BitLocker, S.M.A.R.T & Diệt Virus Shortcut</h2>
          <p className="text-xs text-slate-500">
            Sao lưu/khôi phục Driver gốc bằng DISM/PnPUtil, tắt BitLocker 1-Click, đọc sức khỏe SSD/HDD và diệt virus ẩn file USB.
          </p>
        </div>
        <button
          onClick={loadDiskStates}
          disabled={loadingData}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
          Quét lại ổ cứng
        </button>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
          {statusMsg}
        </div>
      )}

      {/* Row 1: Driver Backup/Restore & Shortcut Virus */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="font-bold text-sm text-slate-900">Sao lưu & Khôi phục Driver (WHQL / Gốc)</div>
          <p className="text-xs text-slate-500">
            Xuất toàn bộ Driver đang hoạt động tốt trên máy trước khi cài lại Windows và nạp lại hàng loạt qua `pnputil`.
          </p>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={essentialOnly}
              onChange={(e) => setEssentialOnly(e.target.checked)}
            />
            Chỉ lưu Driver thiết yếu (LAN, Wi-Fi, Chipset, NVMe, USB — bỏ qua VGA/Audio nặng)
          </label>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              onClick={handleBackupDrivers}
              disabled={busy}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Sao lưu Driver ra thư mục
            </button>
            <button
              onClick={handleRestoreDrivers}
              disabled={busy}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              Khôi phục Driver từ thư mục
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Bug className="w-4 h-4 text-rose-600" /> Diệt Virus Shortcut & Hiện File Ẩn USB
          </div>
          <p className="text-xs text-slate-500">
            Xóa `autorun.inf`, file `.lnk` độc hại trỏ tới `cmd/wscript` và khôi phục toàn bộ thư mục bị virus ẩn trên USB/ổ dữ liệu.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={selectedDrive}
              onChange={(e) => setSelectedDrive(e.target.value)}
              placeholder="Ví dụ: E:"
              className="w-28 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-semibold uppercase"
            />
            <button
              onClick={handleCleanShortcut}
              disabled={busy || !selectedDrive.trim()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Quét & Hiện file ẩn
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: S.M.A.R.T Disk Health */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Activity className="w-4 h-4 text-emerald-600" /> Sức khỏe ổ cứng S.M.A.R.T (SSD / NVMe / HDD)
        </div>
        {smartDisks.length === 0 ? (
          <div className="text-xs text-slate-400 italic py-2">
            Chưa đọc được thông số S.M.A.R.T (một số cảm biến yêu cầu chạy bằng quyền Administrator).
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {smartDisks.map((d, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-sm text-slate-900 truncate flex items-center gap-1.5">
                    <HardDrive className="w-4 h-4 text-blue-600 shrink-0" />
                    {d.friendlyName}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      d.healthStatus === 'Healthy'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {d.healthStatus}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                    <div className="text-slate-400">Loại / Chuẩn</div>
                    <div className="font-semibold text-slate-800">{d.mediaType} · {d.busType}</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                    <div className="text-slate-400">Dung lượng</div>
                    <div className="font-semibold text-slate-800">{d.sizeGB} GB</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                    <div className="text-slate-400 flex items-center gap-0.5">
                      <Thermometer className="w-3 h-3" /> Nhiệt độ
                    </div>
                    <div className="font-semibold text-slate-800">
                      {d.temperatureC !== null ? `${d.temperatureC} °C` : 'N/A'}
                    </div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                    <div className="text-slate-400">Độ mòn / Giờ chạy</div>
                    <div className="font-semibold text-slate-800">
                      {d.wearPercent !== null ? `${100 - d.wearPercent}% tốt` : '--'}
                      {d.powerOnHours !== null ? ` · ${d.powerOnHours}h` : ''}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Row 3: BitLocker & EFS Management */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <LockOpen className="w-4 h-4 text-amber-600" /> Quản lý mã hóa BitLocker & EFS (Tắt 1-Click)
          </div>
          <button
            onClick={handleDecryptEfs}
            disabled={busy}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            Giải mã thư mục EFS (cipher /d)
          </button>
        </div>
        {bitlocker.length === 0 ? (
          <div className="text-xs text-slate-400 italic py-2">
            Không đọc được trạng thái BitLocker (yêu cầu quyền Administrator hoặc Windows bản Home không có BitLocker).
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {bitlocker.map((b) => {
              const isEncrypted =
                b.encryptionPercentage > 0 || b.protectionStatus.toLowerCase() === 'on';
              return (
                <div
                  key={b.mountPoint}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">Ổ {b.mountPoint}</div>
                    <div className="text-xs text-slate-500">
                      {b.volumeStatus} ({b.encryptionPercentage}%)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Bảo vệ: <strong>{b.protectionStatus}</strong>
                    </div>
                  </div>
                  {isEncrypted ? (
                    <div className="flex flex-col gap-1.5">
                      <button
                        onClick={async () => {
                          onOpenLog();
                          const r = await window.winkit.driver.getBitLockerKey(b.mountPoint);
                          setStatusMsg(r.message);
                          if (r.ok && r.recoveryKey) {
                            await window.winkit.app.saveTextFile(
                              `BitLocker_Key_${b.mountPoint.replace(':', '')}.txt`,
                              `BitLocker Recovery Key (${b.mountPoint})\r\nKey: ${r.recoveryKey}\r\nDate: ${new Date().toLocaleString('vi-VN')}\r\n`
                            );
                          }
                        }}
                        disabled={busy}
                        className="px-3 py-1 rounded-lg bg-[#0052CC] hover:bg-[#0043A8] text-white text-[11px] font-semibold"
                      >
                        Lưu Recovery Key
                      </button>
                      <button
                        onClick={() => handleDisableBitLocker(b.mountPoint)}
                        disabled={busy}
                        className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold"
                      >
                        Tắt BitLocker
                      </button>
                    </div>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 text-[11px] font-semibold">
                      Đã tắt
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
