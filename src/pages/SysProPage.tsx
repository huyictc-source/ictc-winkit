import React, { useEffect, useState } from 'react';
import {
  Wifi,
  Globe,
  PackageX,
  Rocket,
  Copy,
  Check,
  Eye,
  EyeOff,
  Download,
  RefreshCw,
  Trash2,
  CheckSquare,
  Square,
  Shield,
} from 'lucide-react';
import { AppxItem, DnsPresetId, StartupItem, WifiProfileInfo } from '../types';

interface SysProPageProps {
  onOpenLog: () => void;
}

const DNS_CARDS: { id: DnsPresetId; title: string; ips: string; desc: string }[] = [
  { id: 'cloudflare', title: 'Cloudflare DNS', ips: '1.1.1.1 · 1.0.0.1', desc: 'Tốc độ phân giải nhanh nhất thế giới, ổn định cho văn phòng.' },
  { id: 'google', title: 'Google Public DNS', ips: '8.8.8.8 · 8.8.4.4', desc: 'Phổ biến, tin cậy cao, tương thích mọi nhà mạng Việt Nam.' },
  { id: 'adguard', title: 'AdGuard DNS', ips: '94.140.14.14 · 94.140.15.15', desc: 'Chặn quảng cáo & trang độc hại ngay ở tầng DNS.' },
  { id: 'quad9', title: 'Quad9 Security', ips: '9.9.9.9 · 149.112.112.112', desc: 'Tự động chặn tên miền lừa đảo, mã độc (phishing/malware).' },
  { id: 'dhcp', title: 'Mặc định (DHCP)', ips: 'Tự động theo Router/ISP', desc: 'Khôi phục DNS tự động từ modem nhà mạng.' },
];

export const SysProPage: React.FC<SysProPageProps> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<'wifi' | 'dns' | 'debloat' | 'startup'>('wifi');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Wi-Fi
  const [wifis, setWifis] = useState<WifiProfileInfo[]>([]);
  const [showPass, setShowPass] = useState(false);
  const [copiedSsid, setCopiedSsid] = useState('');

  // DNS
  const [currentDns, setCurrentDns] = useState<{ adapter: string; servers: string[] }>({
    adapter: 'Đang kiểm tra...',
    servers: [],
  });

  // Bloatware
  const [bloatList, setBloatList] = useState<AppxItem[]>([]);
  const [selectedBloat, setSelectedBloat] = useState<Set<string>>(new Set());

  // Startup
  const [startups, setStartups] = useState<StartupItem[]>([]);

  const loadWifi = async () => {
    setBusy(true);
    try {
      setWifis(await window.winkit.syspro.getWifiProfiles());
    } finally {
      setBusy(false);
    }
  };

  const loadDns = async () => {
    setCurrentDns(await window.winkit.syspro.getCurrentDns());
  };

  const loadBloat = async () => {
    setBusy(true);
    try {
      setBloatList(await window.winkit.syspro.listBloatware());
    } finally {
      setBusy(false);
    }
  };

  const loadStartup = async () => {
    setBusy(true);
    try {
      setStartups(await window.winkit.syspro.listStartup());
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    loadWifi();
    loadDns();
  }, []);

  const handleTabChange = (t: typeof subTab) => {
    setSubTab(t);
    setStatusMsg('');
    if (t === 'debloat' && bloatList.length === 0) loadBloat();
    if (t === 'startup' && startups.length === 0) loadStartup();
  };

  const handleCopyPass = async (ssid: string, pass: string) => {
    await window.winkit.system.copyText(pass);
    setCopiedSsid(ssid);
    setTimeout(() => setCopiedSsid(''), 1500);
  };

  const handleExportWifi = () => {
    const lines = wifis.map(
      (w) => `Wi-Fi: ${w.ssid} | Password: ${w.password || '(Không mật khẩu)'} | Auth: ${w.authentication}`
    );
    const blob = new Blob([lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ICTC-Wifi-Backup.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyDns = async (preset: DnsPresetId) => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.syspro.applyDns(preset);
      setStatusMsg(res.message);
      await loadDns();
    } finally {
      setBusy(false);
    }
  };

  const toggleBloat = (name: string) => {
    setSelectedBloat((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const handleRemoveBloat = async () => {
    if (selectedBloat.size === 0) return;
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.syspro.removeBloatware(Array.from(selectedBloat));
      setStatusMsg(res.message);
      setSelectedBloat(new Set());
      await loadBloat();
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveStartup = async (item: StartupItem) => {
    setBusy(true);
    onOpenLog();
    try {
      const res = await window.winkit.sysadmin.removeStartupAny(
        item.name,
        item.scope,
        item.command
      );
      setStatusMsg(res.message);
      await loadStartup();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Tiện Ích Mở Rộng KTV (Open-Source Suite)</h2>
          <p className="text-xs text-slate-500">
            Sao lưu mật khẩu Wi-Fi, đổi DNS 1-Click, gỡ Bloatware Windows (AppX) và quản lý khởi động cùng Windows.
          </p>
        </div>

        <div className="flex bg-slate-100 border border-slate-200 p-1 rounded-lg">
          {[
            { id: 'wifi', label: 'Wi-Fi Backup', icon: <Wifi className="w-3.5 h-3.5" /> },
            { id: 'dns', label: 'Đổi DNS 1-Click', icon: <Globe className="w-3.5 h-3.5" /> },
            { id: 'debloat', label: 'Gỡ Bloatware', icon: <PackageX className="w-3.5 h-3.5" /> },
            { id: 'startup', label: 'Khởi Động Win', icon: <Rocket className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => handleTabChange(t.id as typeof subTab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                subTab === t.id
                  ? 'bg-white text-[#0052CC] border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-[#0052CC] text-xs font-medium">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: WIFI PASSWORDS */}
      {subTab === 'wifi' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-700">
              Danh sách mạng Wi-Fi đã lưu trên máy ({wifis.length} mạng)
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPass((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-medium"
              >
                {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              </button>
              <button
                onClick={handleExportWifi}
                disabled={wifis.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-semibold disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" /> Xuất file .TXT
              </button>
              <button
                onClick={loadWifi}
                disabled={busy}
                className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100"
                title="Quét lại"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {wifis.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Không tìm thấy profile Wi-Fi nào đã lưu trên máy.
              </div>
            ) : (
              wifis.map((w) => (
                <div
                  key={w.ssid}
                  className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">{w.ssid}</div>
                    <div className="text-[11px] text-slate-500">{w.authentication}</div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono text-xs px-2.5 py-1 rounded bg-slate-100 border border-slate-200 text-slate-800 select-text">
                      {w.password ? (showPass ? w.password : '••••••••••') : '(Mở / Không MK)'}
                    </span>
                    {w.password && (
                      <button
                        onClick={() => handleCopyPass(w.ssid, w.password)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium"
                      >
                        {copiedSsid === w.ssid ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Copy
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DNS SWITCHER */}
      {subTab === 'dns' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <div className="text-slate-500">Card mạng đang hoạt động: <strong className="text-slate-900">{currentDns.adapter}</strong></div>
              <div className="mt-1 font-mono text-sm font-bold text-[#0052CC]">
                DNS hiện tại: {currentDns.servers.length > 0 ? currentDns.servers.join(' · ') : 'DHCP (Tự động)'}
              </div>
            </div>
            <button
              onClick={loadDns}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Kiểm tra lại
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {DNS_CARDS.map((card) => (
              <div
                key={card.id}
                className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3 hover:border-[#0052CC] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{card.title}</span>
                    <Shield className="w-4 h-4 text-[#0052CC]" />
                  </div>
                  <div className="font-mono text-xs text-[#0052CC] font-semibold mt-1">{card.ips}</div>
                  <p className="text-xs text-slate-500 mt-1.5">{card.desc}</p>
                </div>
                <button
                  onClick={() => handleApplyDns(card.id)}
                  disabled={busy}
                  className="w-full py-2 rounded-lg bg-slate-900 hover:bg-[#0052CC] text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  Áp dụng DNS này
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BLOATWARE APPX DEBLOATER */}
      {subTab === 'debloat' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-700">
              Ứng dụng Bloatware cài sẵn phát hiện được ({bloatList.length} app)
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedBloat(new Set(bloatList.map((b) => b.name)))}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-medium"
              >
                Chọn tất cả
              </button>
              <button
                onClick={handleRemoveBloat}
                disabled={busy || selectedBloat.size === 0}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" /> Gỡ {selectedBloat.size} ứng dụng
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {bloatList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Máy rất sạch! Không phát hiện ứng dụng Bloatware phổ biến nào trong danh sách.
              </div>
            ) : (
              bloatList.map((item) => {
                const checked = selectedBloat.has(item.name);
                return (
                  <div
                    key={item.name}
                    onClick={() => toggleBloat(item.name)}
                    className={`px-4 py-3 flex items-center justify-between cursor-pointer text-xs ${
                      checked ? 'bg-rose-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-rose-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                      <div>
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">v{item.version}</div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 4: STARTUP MANAGER */}
      {subTab === 'startup' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="text-xs font-semibold text-slate-700">
              Ứng dụng khởi động cùng Windows ({startups.length} mục)
            </div>
            <button
              onClick={loadStartup}
              disabled={busy}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Làm mới
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {startups.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">Không có mục khởi động nào.</div>
            ) : (
              startups.map((s) => (
                <div
                  key={`${s.scope}-${s.name}`}
                  className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{s.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          s.scope === 'Machine'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {s.scope}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5" title={s.command}>
                      {s.command}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveStartup(s)}
                    disabled={busy}
                    className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Tắt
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
