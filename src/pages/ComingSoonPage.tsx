import React from 'react';
import { Clock, CheckCircle2 } from 'lucide-react';

interface RoadmapItem {
  title: string;
  phase: 'Phase 2' | 'Phase 3';
  description: string;
  features: string[];
}

export const ROADMAP_MODULES: Record<string, RoadmapItem> = {
  office: {
    title: 'Office, Chuẩn NĐ30 & Chuyển Mã Font VN',
    phase: 'Phase 2',
    description: 'Bộ công cụ chuyên biệt cho dân văn phòng & hành chính Việt Nam.',
    features: [
      'Tải & cài Office 2016–365 sạch qua Microsoft ODT (configuration.xml)',
      'Chuyển mã Font Tiếng Việt TCVN3 ↔ VNI ↔ Unicode offline cho Clipboard & file .docx',
      'Sửa lỗi trắng khung đăng nhập Office & quản lý bản quyền chính hãng (ospp.vbs)',
      'Bộ mẫu chuẩn hành chính Nghị định 30/2020/NĐ-CP cho Word',
    ],
  },
  driver: {
    title: 'Driver, Phân Vùng & BitLocker',
    phase: 'Phase 2',
    description: 'Sao lưu/khôi phục Driver gốc bằng DISM/Export-WindowsDriver và quản lý BitLocker.',
    features: [
      'Sao lưu toàn bộ Driver hiện tại ra thư mục chỉ với 1 click',
      'Khôi phục Driver hàng loạt qua pnputil',
      'Kiểm tra trạng thái & tắt/giải mã BitLocker 1-Click',
      'Kiểm tra sức khỏe S.M.A.R.T SSD/HDD & Test màn hình / phím / loa / mic / webcam',
    ],
  },
  install: {
    title: 'Cài Win 1-Click, Custom ISO & USB Boot',
    phase: 'Phase 3',
    description: 'Tạo file trả lời tự động autounattend.xml, Bypass TPM Win 11 & tích hợp Ventoy/Rufus.',
    features: [
      'Trình tạo autounattend.xml (Bypass TPM/Secure Boot, tạo Local Account, tự cài tiếng Việt)',
      'Nạp driver Intel RST VMD vào bộ cài Windows qua DISM',
      'Tạo USB Boot đa năng UEFI/Legacy tích hợp Ventoy',
      'Liên kết điện thoại Android 60 FPS (Scrcpy) & Chia sẻ file QR qua mạng LAN',
    ],
  },
};

export const ComingSoonPage: React.FC<{ moduleKey: string }> = ({ moduleKey }) => {
  const info = ROADMAP_MODULES[moduleKey] ?? ROADMAP_MODULES.office;
  return (
    <div className="max-w-2xl mx-auto mt-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
        <Clock className="w-3.5 h-3.5" /> Lộ trình {info.phase}
      </div>
      <div>
        <h2 className="text-xl font-bold text-slate-900">{info.title}</h2>
        <p className="text-sm text-slate-500 mt-1">{info.description}</p>
      </div>
      <div className="space-y-2 pt-2">
        {info.features.map((f) => (
          <div key={f} className="flex items-start gap-2.5 text-sm text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>{f}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
