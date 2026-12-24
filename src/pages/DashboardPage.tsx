import React, { useState } from 'react';
import {
  Cpu,
  MemoryStick,
  Monitor,
  HardDrive,
  Network,
  Copy,
  Check,
  RefreshCw,
  Wrench,
  Package,
  Sliders,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Printer,
} from 'lucide-react';
import { SystemInfo } from '../types';
import { IctcLogo } from '../components/IctcLogo';

interface DashboardPageProps {
  sysInfo: SystemInfo | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (tab: string) => void;
  onQuickFixLan: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  sysInfo,
  loading,
  onRefresh,
  onNavigate,
  onQuickFixLan,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopySerial = async () => {
    if (!sysInfo?.boardSerial) return;
    await window.winkit.system.copyText(sysInfo.boardSerial);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const buildAuditReport = () => {
    if (!sysInfo) return '';
    return [
      '=== BÁO CÁO CẤU HÌNH MÁY TÍNH (ICTC WinKit) ===',
      `Ngày kiểm tra: ${new Date().toLocaleString('vi-VN')}`,
      `Tên máy: ${sysInfo.computerName} (User: ${sysInfo.userName})`,
      `Hãng / Model: ${sysInfo.manufacturer ?? 'N/A'} ${sysInfo.model ?? ''}`,
      `Hệ điều hành: ${sysInfo.osName} ${sysInfo.osVersion} (Build ${sysInfo.osBuild}) ${sysInfo.architecture}`,
      `Ngày cài OS: ${sysInfo.installDate ?? 'N/A'} | Uptime: ${sysInfo.uptimeText ?? 'N/A'}`,
      `CPU: ${sysInfo.cpuName} (${sysInfo.cpuCores} nhân / ${sysInfo.cpuThreads} luồng)`,
      `RAM: ${sysInfo.ramTotalGB} GB ${sysInfo.ramType ?? ''} ${sysInfo.ramSpeedMHz ? `${sysInfo.ramSpeedMHz} MHz` : ''} (${sysInfo.ramSlotsUsed ?? '?'}/${sysInfo.ramSlotsTotal ?? '?'} khe)`,
      `Mainboard: ${sysInfo.boardManufacturer} ${sysInfo.boardProduct} | Serial: ${sysInfo.boardSerial}`,
      `BIOS: ${sysInfo.biosVersion} (${sysInfo.biosDate ?? 'N/A'}) | Boot: ${sysInfo.bootMode} / ${sysInfo.partitionStyle}`,
      `GPU: ${sysInfo.gpuName} (${sysInfo.gpuVramGB ?? 0} GB VRAM | Driver: ${sysInfo.gpuDriverVersion ?? 'N/A'})`,
      `Mạng: ${sysInfo.networkAdapter} | IP: ${sysInfo.ipAddress} | MAC: ${sysInfo.macAddress} | GW: ${sysInfo.gateway ?? 'N/A'}`,
      'Ổ đĩa:',
      ...sysInfo.volumes.map(
        (v) => `  - ${v.driveLetter} (${v.label}, ${v.fileSystem}): Dùng ${v.usedGB}/${v.totalGB} GB (Trống ${v.freeGB} GB)`
      ),
    ].join('\r\n');
  };

  const handleExportReport = async () => {
    if (!sysInfo) return;
    await window.winkit.app.saveTextFile(`CauHinh_${sysInfo.computerName}.txt`, buildAuditReport());
  };

  return (
    <div className="space-y-5">
      {/* Flat Modern Hero Header (ICTC Brand) */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <IctcLogo size={48} className="shrink-0" />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#EFF6FF] border border-blue-200 text-[#0052CC] text-[11px] font-bold">
                ICTC TECH SUITE v1.3.1
              </span>
              <span className="text-xs text-slate-500 font-medium">
                {sysInfo ? `${sysInfo.bootMode} · ${sysInfo.partitionStyle}` : 'Đang quét phần cứng...'}
              </span>
            </div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
              Bộ Công Cụ Kỹ Thuật Viên Windows All-in-One
            </h1>
            <p className="text-xs text-slate-500 max-w-2xl">
              Cài Win ISO/Unattend · Kho 55+ Phần mềm OSS · Tối ưu Preset · Wi-Fi/DNS/Debloat · Sửa lỗi Share LAN & Máy in · Office NĐ30 & Font VN.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportReport}
            disabled={!sysInfo}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Copy className="w-3.5 h-3.5" />
            Xuất báo cáo .TXT
          </button>
          <button
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Quét lại phần cứng
          </button>
        </div>
      </div>

      {/* Hardware Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* CPU */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-blue-600" /> Vi xử lý (CPU)
            </span>
            <span className="text-xs font-bold text-blue-600">
              {sysInfo ? `${sysInfo.cpuLoadPercent}%` : '--'}
            </span>
          </div>
          <div className="font-semibold text-sm text-slate-900 truncate" title={sysInfo?.cpuName}>
            {sysInfo?.cpuName ?? 'Đang đọc thông tin CPU...'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {sysInfo ? `${sysInfo.cpuCores} nhân / ${sysInfo.cpuThreads} luồng · ${sysInfo.osName}` : '...'}
          </div>
        </div>

        {/* RAM & TPM */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <MemoryStick className="w-4 h-4 text-emerald-600" /> Bộ nhớ RAM & TPM
            </span>
            <span className="text-xs font-bold text-emerald-600">
              {sysInfo ? `${sysInfo.ramUsedPercent}% (${sysInfo.ramUsedGB}/${sysInfo.ramTotalGB} GB)` : '--'}
            </span>
          </div>
          <div className="font-semibold text-sm text-slate-900">
            {sysInfo ? `${sysInfo.ramTotalGB} GB RAM · ${sysInfo.tpmStatus}` : 'Đang kiểm tra...'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Secure Boot: {sysInfo?.secureBootStatus ?? '...'}
          </div>
        </div>

        {/* GPU & Boot */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Monitor className="w-4 h-4 text-violet-600" /> Đồ họa GPU & Boot
            </span>
            <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 text-[11px] font-semibold">
              {sysInfo ? `${sysInfo.bootMode} (${sysInfo.partitionStyle})` : '--'}
            </span>
          </div>
          <div className="font-semibold text-sm text-slate-900 truncate" title={sysInfo?.gpuName}>
            {sysInfo?.gpuName ?? 'Đang đọc thông tin GPU...'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Build: {sysInfo ? `${sysInfo.osVersion} (Build ${sysInfo.osBuild})` : '...'}
          </div>
        </div>
      </div>

      {/* Motherboard & Network Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Thông tin Bo mạch & Máy tính
            </div>
            <div className="text-sm font-semibold text-slate-900 truncate">
              {sysInfo ? `${sysInfo.computerName} · ${sysInfo.boardProduct}` : '...'}
            </div>
            <div className="text-xs text-slate-600 mt-0.5 truncate">
              Hãng: {sysInfo?.boardManufacturer ?? '...'} · BIOS: {sysInfo?.biosVersion ?? '...'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 font-mono">
              Serial: {sysInfo?.boardSerial ?? '...'}
            </div>
          </div>
          <button
            onClick={handleCopySerial}
            className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Đã sao chép' : 'Copy Serial'}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              <Network className="w-4 h-4 text-sky-600" /> Mạng LAN / Internet
            </div>
            <div className="text-sm font-semibold text-slate-900 truncate">
              {sysInfo?.networkAdapter ?? '...'}
            </div>
            <div className="text-xs text-slate-600 mt-0.5 font-mono">
              IP: {sysInfo?.ipAddress ?? '...'} · MAC: {sysInfo?.macAddress ?? '...'}
            </div>
          </div>
          <button
            onClick={onQuickFixLan}
            className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Fix Share LAN 1-Click
          </button>
        </div>
      </div>

      {/* Disk Volumes */}
      {sysInfo && sysInfo.volumes.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
            <HardDrive className="w-4 h-4 text-slate-600" /> Phân vùng ổ đĩa hiện tại
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sysInfo.volumes.map((v) => (
              <div key={v.driveLetter} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-1.5">
                  <span>
                    {v.driveLetter} ({v.label})
                  </span>
                  <span className="text-slate-500">{v.fileSystem}</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      v.usedPercent >= 90
                        ? 'bg-rose-500'
                        : v.usedPercent >= 75
                        ? 'bg-amber-500'
                        : 'bg-blue-600'
                    }`}
                    style={{ width: `${Math.min(v.usedPercent, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 mt-1.5">
                  <span>Đã dùng {v.usedGB} GB / {v.totalGB} GB</span>
                  <span className="font-medium text-slate-700">Trống {v.freeGB} GB</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions Grid */}
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
          Lối tắt tác vụ nhanh (All-in-One KTV)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            onClick={() => onNavigate('apps')}
            className="text-left p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all group"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Package className="w-5 h-5" />
            </div>
            <div className="font-semibold text-sm text-slate-900">Kho 45+ Phần Mềm</div>
            <div className="text-xs text-slate-500 mt-1">
              Cài đặt im lặng 1-Click & nâng cấp hàng loạt qua Winget
            </div>
          </button>

          <button
            onClick={() => onNavigate('tweaks')}
            className="text-left p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-md transition-all group"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Sliders className="w-5 h-5" />
            </div>
            <div className="font-semibold text-sm text-slate-900">Preset Tối Ưu Win</div>
            <div className="text-xs text-slate-500 mt-1">
              Cơ bản · Văn phòng · Gaming — an toàn, hoàn tác được
            </div>
          </button>

          <button
            onClick={() => onNavigate('repair')}
            className="text-left p-4 rounded-2xl bg-white border border-slate-200 hover:border-amber-400 hover:shadow-md transition-all group"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="font-semibold text-sm text-slate-900">Sửa Lỗi & Máy In LAN</div>
            <div className="text-xs text-slate-500 mt-1">
              Fix 0x11b/0x709/0x7c, Quét 254 IP LAN, DISM/SFC, Reset mạng
            </div>
          </button>

          <button
            onClick={() => onNavigate('cleaner')}
            className="text-left p-4 rounded-2xl bg-white border border-slate-200 hover:border-rose-400 hover:shadow-md transition-all group"
          >
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3 group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="font-semibold text-sm text-slate-900">Dọn Rác & TreeSize Mini</div>
            <div className="text-xs text-slate-500 mt-1">
              Dọn rác hệ thống sâu & soi thư mục chiếm dung lượng ổ đĩa
            </div>
          </button>
        </div>
      </div>

      {/* Admin Notice */}
      {sysInfo && (
        <div
          className={`rounded-xl px-4 py-3 text-xs flex items-center gap-2.5 border ${
            sysInfo.isAdmin
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          {sysInfo.isAdmin ? (
            <>
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>Ứng dụng đang chạy với quyền <strong>Administrator</strong> — toàn bộ tác vụ hệ thống đều sẵn sàng.</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                Đang chạy ở quyền người dùng thường. Một số tác vụ sâu (DISM/SFC, Fix Share LAN, tắt dịch vụ) yêu cầu chạy ứng dụng bằng <strong>Run as Administrator</strong>.
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
