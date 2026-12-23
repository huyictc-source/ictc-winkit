import React, { useEffect, useState } from 'react';
import {
  Shield,
  Zap,
  Briefcase,
  Gamepad2,
  RotateCcw,
  CheckSquare,
  Square,
  Play,
  History,
} from 'lucide-react';
import { PresetId, TweakItem } from '../types';

interface TweaksPageProps {
  onOpenLog: () => void;
}

const PRESETS: {
  id: PresetId;
  title: string;
  subtitle: string;
  badge: string;
  color: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'basic',
    title: 'Preset Cơ Bản',
    subtitle: 'Tắt Telemetry, tắt Bing Search, hiện đuôi file, tắt quảng cáo & P2P Update. An toàn tuyệt đối.',
    badge: 'An toàn 100%',
    color: 'border-blue-200 hover:border-blue-400 bg-blue-50/40',
    icon: <Shield className="w-5 h-5 text-blue-600" />,
  },
  {
    id: 'office',
    title: 'Preset Văn Phòng',
    subtitle: 'Gồm gói Cơ bản + Menu chuột phải đầy đủ Win 11, End Task, tắt Fast Startup tránh lỗi máy in/USB.',
    badge: 'Ổn định & Sạch',
    color: 'border-emerald-200 hover:border-emerald-400 bg-emerald-50/40',
    icon: <Briefcase className="w-5 h-5 text-emerald-600" />,
  },
  {
    id: 'gaming',
    title: 'Preset Gaming',
    subtitle: 'Tối ưu nguồn High Performance, tắt Xbox Game DVR, bật Game Mode, tắt gia tốc chuột & app nền.',
    badge: 'Hiệu năng cao',
    color: 'border-violet-200 hover:border-violet-400 bg-violet-50/40',
    icon: <Gamepad2 className="w-5 h-5 text-violet-600" />,
  },
];

const CAT_LABELS: Record<TweakItem['category'], string> = {
  privacy: 'Quyền riêng tư',
  performance: 'Hiệu năng',
  ui: 'Giao diện & UX',
  services: 'Dịch vụ',
  gaming: 'Gaming',
};

export const TweaksPage: React.FC<TweaksPageProps> = ({ onOpenLog }) => {
  const [tweaks, setTweaks] = useState<TweakItem[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    window.winkit.tweaks.list().then(setTweaks);
  }, []);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRestorePoint = async () => {
    setBusy(true);
    setMessage('');
    onOpenLog();
    try {
      const res = await window.winkit.tweaks.createRestorePoint();
      setMessage(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePreset = async (preset: PresetId) => {
    setBusy(true);
    setMessage('');
    onOpenLog();
    try {
      const res = await window.winkit.tweaks.applyPreset(preset);
      setMessage(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApplySelected = async (mode: 'apply' | 'revert') => {
    if (selected.size === 0) return;
    setBusy(true);
    setMessage('');
    onOpenLog();
    try {
      const res = await window.winkit.tweaks.apply(Array.from(selected), mode);
      setMessage(res.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Tối Ưu Windows & 3 Preset An Toàn</h2>
          <p className="text-xs text-slate-500">
            Mọi tinh chỉnh đều minh bạch (kế thừa từ WinUtil / Win11Debloat / Sophia Script) và có thể hoàn tác bất kỳ lúc nào.
          </p>
        </div>

        <button
          onClick={handleRestorePoint}
          disabled={busy}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold transition-colors disabled:opacity-50"
        >
          <History className="w-4 h-4" />
          Tạo System Restore Point
        </button>
      </div>

      {message && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
          {message}
        </div>
      )}

      {/* 3 Presets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PRESETS.map((p) => (
          <div key={p.id} className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${p.color}`}>
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-xl bg-white shadow-sm">{p.icon}</div>
                <span className="px-2 py-0.5 rounded-full bg-white text-slate-700 text-[11px] font-semibold border border-slate-200">
                  {p.badge}
                </span>
              </div>
              <div className="font-bold text-sm text-slate-900">{p.title}</div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{p.subtitle}</p>
            </div>
            <button
              onClick={() => handlePreset(p.id)}
              disabled={busy}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5" />
              Áp dụng {p.title}
            </button>
          </div>
        ))}
      </div>

      {/* Custom Tweaks List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
          <div className="text-sm font-semibold text-slate-800">
            Tinh chỉnh chi tiết ({tweaks.length} mục — đã chọn {selected.size})
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleApplySelected('revert')}
              disabled={busy || selected.size === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-medium disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Hoàn tác đã chọn
            </button>
            <button
              onClick={() => handleApplySelected('apply')}
              disabled={busy || selected.size === 0}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-40"
            >
              <Play className="w-3.5 h-3.5" />
              Áp dụng đã chọn
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {tweaks.map((t) => {
            const isChecked = selected.has(t.id);
            return (
              <div
                key={t.id}
                onClick={() => toggle(t.id)}
                className={`px-4 py-3 flex items-start gap-3 cursor-pointer transition-colors ${
                  isChecked ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="mt-0.5 text-blue-600 shrink-0">
                  {isChecked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-slate-900">{t.name}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                      {CAT_LABELS[t.category]}
                    </span>
                    {t.requiresAdmin && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-medium">
                        Admin
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{t.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
