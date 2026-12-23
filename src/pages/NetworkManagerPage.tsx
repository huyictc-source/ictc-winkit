import React, { useEffect, useMemo, useState } from 'react';
import {
  Network,
  Calculator,
  Shield,
  Server,
  RefreshCw,
  CheckCircle2,
  Globe,
  RotateCcw,
  Plus,
} from 'lucide-react';
import {
  DnsPresetId,
  FirewallProfileStatus,
  NetworkAdapterInfo,
  ServerStatusInfo,
} from '../types';

interface Props {
  onOpenLog: () => void;
}

function ipToInt(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    const n = Number(p);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    num = (num << 8) | n;
  }
  return num >>> 0;
}

function intToIp(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join('.');
}

export const NetworkManagerPage: React.FC<Props> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<'ip' | 'subnet' | 'firewall' | 'server'>('ip');
  const [toast, setToast] = useState<string | null>(null);

  // IP Manager
  const [adapters, setAdapters] = useState<NetworkAdapterInfo[]>([]);
  const [selectedAdapter, setSelectedAdapter] = useState('');
  const [staticIp, setStaticIp] = useState('192.168.1.100');
  const [subnetMask, setSubnetMask] = useState('255.255.255.0');
  const [gateway, setGateway] = useState('192.168.1.1');
  const [dns1, setDns1] = useState('8.8.8.8');
  const [dns2, setDns2] = useState('1.1.1.1');

  // Subnet Calculator
  const [calcIp, setCalcIp] = useState('192.168.1.10');
  const [calcCidr, setCalcCidr] = useState(24);

  // Firewall
  const [fwProfiles, setFwProfiles] = useState<FirewallProfileStatus[]>([]);
  const [customPort, setCustomPort] = useState('8080');
  const [customProto, setCustomProto] = useState<'TCP' | 'UDP'>('TCP');

  // Server Tools
  const [serverStatus, setServerStatus] = useState<ServerStatusInfo | null>(null);

  const loadAll = async () => {
    const [ad, fw, srv] = await Promise.all([
      window.winkit.net.listAdapters(),
      window.winkit.net.getFirewallStatus(),
      window.winkit.net.getServerStatus(),
    ]);
    setAdapters(ad);
    if (ad.length > 0 && !selectedAdapter) {
      const up = ad.find((a) => a.status === 'Up') || ad[0];
      setSelectedAdapter(up.name);
      if (up.ip) setStaticIp(up.ip);
      if (up.subnetMask) setSubnetMask(up.subnetMask);
      if (up.gateway) setGateway(up.gateway);
    }
    setFwProfiles(fw);
    setServerStatus(srv);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const subnetResult = useMemo(() => {
    const ipInt = ipToInt(calcIp);
    const cidr = Math.max(0, Math.min(32, calcCidr));
    if (ipInt === null) return null;
    const mask = cidr === 0 ? 0 : (~0 << (32 - cidr)) >>> 0;
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const totalHosts = cidr >= 31 ? 0 : Math.pow(2, 32 - cidr) - 2;
    const firstUsable = cidr >= 31 ? intToIp(network) : intToIp((network + 1) >>> 0);
    const lastUsable = cidr >= 31 ? intToIp(broadcast) : intToIp((broadcast - 1) >>> 0);
    return {
      mask: intToIp(mask),
      network: intToIp(network),
      broadcast: intToIp(broadcast),
      firstUsable,
      lastUsable,
      totalHosts,
    };
  }, [calcIp, calcCidr]);

  const handleSetDhcp = async (name: string) => {
    onOpenLog();
    const res = await window.winkit.net.setDhcp(name);
    setToast(res.message);
    loadAll();
  };

  const handleSetStatic = async () => {
    if (!selectedAdapter) return;
    onOpenLog();
    const res = await window.winkit.net.setStaticIp({
      adapterName: selectedAdapter,
      ip: staticIp,
      subnetMask,
      gateway,
      dns1,
      dns2,
    });
    setToast(res.message);
    loadAll();
  };

  const handleQuickDns = async (preset: DnsPresetId) => {
    onOpenLog();
    const res = await window.winkit.syspro.applyDns(preset);
    setToast(res.message);
    loadAll();
  };

  const handleToggleFw = async (profile: 'Domain' | 'Private' | 'Public', enabled: boolean) => {
    onOpenLog();
    const res = await window.winkit.net.setFirewall(profile, enabled);
    setToast(res.message);
    setFwProfiles(await window.winkit.net.getFirewallStatus());
  };

  const handleOpenPort = async (port: number, proto: 'TCP' | 'UDP', label: string) => {
    onOpenLog();
    const res = await window.winkit.net.openPort(port, proto, label);
    setToast(res.message);
  };

  const handleResetFw = async () => {
    onOpenLog();
    const res = await window.winkit.net.resetFirewall();
    setToast(res.message);
    setFwProfiles(await window.winkit.net.getFirewallStatus());
  };

  const handleToggleRdp = async (rdp: boolean, nla: boolean) => {
    onOpenLog();
    const res = await window.winkit.net.setRdp(rdp, nla);
    setToast(res.message);
    setServerStatus(await window.winkit.net.getServerStatus());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Quản Trị Mạng, Subnet, Firewall & Server Tools
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cấu hình IP tĩnh / DHCP, đổi DNS 1-Click, tính dải Subnet, mở Port tường lửa và quản trị RDP / SMB Share.
          </p>
        </div>

        <div className="flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl flex-wrap">
          {[
            { id: 'ip', label: 'IP & DNS', icon: <Network className="w-3.5 h-3.5" /> },
            { id: 'subnet', label: 'Subnet Calc', icon: <Calculator className="w-3.5 h-3.5" /> },
            { id: 'firewall', label: 'Firewall', icon: <Shield className="w-3.5 h-3.5" /> },
            { id: 'server', label: 'Server Tools', icon: <Server className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                subTab === t.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 flex items-center justify-between">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-[11px] font-bold">
            Đóng
          </button>
        </div>
      )}

      {subTab === 'ip' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {adapters.map((a) => (
              <div
                key={a.name}
                onClick={() => {
                  setSelectedAdapter(a.name);
                  if (a.ip) setStaticIp(a.ip);
                  if (a.subnetMask) setSubnetMask(a.subnetMask);
                  if (a.gateway) setGateway(a.gateway);
                }}
                className={`p-4 rounded-2xl border cursor-pointer transition-all bg-white dark:bg-slate-900 ${
                  selectedAdapter === a.name
                    ? 'border-[#0052CC] ring-1 ring-[#0052CC]'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-xs text-slate-900 dark:text-slate-100">{a.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      a.status === 'Up'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {a.status} · {a.dhcpEnabled ? 'DHCP' : 'Static'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 truncate mb-2">{a.description}</div>
                <div className="grid grid-cols-2 gap-1 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                  <div>IP: {a.ip || '—'}</div>
                  <div>Mask: {a.subnetMask || '—'}</div>
                  <div>GW: {a.gateway || '—'}</div>
                  <div>DNS: {a.dns.join(', ') || 'Auto'}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                  Cấu hình IP Tĩnh / DHCP cho: <span className="text-[#0052CC]">{selectedAdapter || '—'}</span>
                </div>
                <button
                  onClick={() => selectedAdapter && handleSetDhcp(selectedAdapter)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                >
                  Đặt IP Động (DHCP)
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] text-slate-500">IPv4 Address</label>
                  <input
                    value={staticIp}
                    onChange={(e) => setStaticIp(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Subnet Mask</label>
                  <input
                    value={subnetMask}
                    onChange={(e) => setSubnetMask(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Default Gateway</label>
                  <input
                    value={gateway}
                    onChange={(e) => setGateway(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="text-[11px] text-slate-500">DNS 1</label>
                    <input
                      value={dns1}
                      onChange={(e) => setDns1(e.target.value)}
                      className="w-full mt-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">DNS 2</label>
                    <input
                      value={dns2}
                      onChange={(e) => setDns2(e.target.value)}
                      className="w-full mt-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
              <button
                onClick={handleSetStatic}
                className="w-full py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-semibold"
              >
                Áp dụng IP Tĩnh ngay
              </button>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-blue-600" /> Đổi DNS Nhanh 1-Click
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'google', name: 'Google DNS', sub: '8.8.8.8 / 8.8.4.4' },
                  { id: 'cloudflare', name: 'Cloudflare', sub: '1.1.1.1 / 1.0.0.1' },
                  { id: 'quad9', name: 'Quad9 Bảo mật', sub: '9.9.9.9 / 149.112.112.112' },
                  { id: 'opendns', name: 'OpenDNS', sub: '208.67.222.222 / .220' },
                  { id: 'adguard', name: 'AdGuard Chặn QC', sub: '94.140.14.14 / .15' },
                  { id: 'dhcp', name: 'Tự động (DHCP)', sub: 'DNS mặc định nhà mạng' },
                ].map((d) => (
                  <button
                    key={d.id}
                    onClick={() => handleQuickDns(d.id as DnsPresetId)}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0052CC] text-left transition-colors"
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{d.name}</div>
                    <div className="text-[11px] font-mono text-slate-500">{d.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'subnet' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Địa chỉ IPv4</label>
              <input
                value={calcIp}
                onChange={(e) => setCalcIp(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-mono"
              />
            </div>
            <div className="w-36">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">CIDR (/{calcCidr})</label>
              <input
                type="number"
                min={0}
                max={32}
                value={calcCidr}
                onChange={(e) => setCalcCidr(Number(e.target.value))}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-sm font-mono"
              />
            </div>
          </div>

          {subnetResult ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-2">
              {[
                { label: 'Subnet Mask', val: subnetResult.mask },
                { label: 'Network Address', val: subnetResult.network },
                { label: 'Broadcast Address', val: subnetResult.broadcast },
                { label: 'First Usable IP', val: subnetResult.firstUsable },
                { label: 'Last Usable IP', val: subnetResult.lastUsable },
                { label: 'Tổng Host khả dụng', val: subnetResult.totalHosts.toLocaleString('vi-VN') },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div className="text-[11px] text-slate-500">{item.label}</div>
                  <div className="text-sm font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                    {item.val}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-rose-600">Địa chỉ IPv4 không hợp lệ.</div>
          )}
        </div>
      )}

      {subTab === 'firewall' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {fwProfiles.map((p) => (
              <div
                key={p.name}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-slate-100">{p.name} Profile</div>
                  <div className={`text-xs font-semibold ${p.enabled ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {p.enabled ? 'Đang BẬT (Protected)' : 'Đang TẮT'}
                  </div>
                </div>
                <button
                  onClick={() => handleToggleFw(p.name, !p.enabled)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white ${
                    p.enabled ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {p.enabled ? 'Tắt' : 'Bật'}
                </button>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                Mở nhanh Port dịch vụ qua Windows Firewall (Whitelist)
              </div>
              <button
                onClick={handleResetFw}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Khôi phục mặc định
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { port: 80, label: 'HTTP Web (80)' },
                { port: 443, label: 'HTTPS Web (443)' },
                { port: 3389, label: 'Remote Desktop RDP (3389)' },
                { port: 445, label: 'SMB File & Printer Share (445)' },
              ].map((q) => (
                <button
                  key={q.port}
                  onClick={() => handleOpenPort(q.port, 'TCP', `WinKit Allow ${q.label}`)}
                  className="px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#0052CC] dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-semibold hover:bg-blue-100"
                >
                  + Mở {q.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <input
                value={customPort}
                onChange={(e) => setCustomPort(e.target.value)}
                placeholder="Port tùy chỉnh (vd: 8080)"
                className="w-40 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs font-mono"
              />
              <select
                value={customProto}
                onChange={(e) => setCustomProto(e.target.value as 'TCP' | 'UDP')}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              >
                <option value="TCP">TCP</option>
                <option value="UDP">UDP</option>
              </select>
              <button
                onClick={() =>
                  handleOpenPort(Number(customPort), customProto, `WinKit Port ${customPort} ${customProto}`)
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0052CC] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Mở Port
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'server' && serverStatus && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Remote Desktop (RDP — Cổng 3389)
              </div>
              <div className="text-xs text-slate-500">
                RDP: <strong>{serverStatus.rdpEnabled ? 'Đang BẬT' : 'Đang TẮT'}</strong> · Xác thực NLA:{' '}
                <strong>{serverStatus.nlaEnabled ? 'Đang BẬT' : 'Đang TẮT'}</strong>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleToggleRdp(!serverStatus.rdpEnabled, serverStatus.nlaEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white ${
                  serverStatus.rdpEnabled ? 'bg-rose-600' : 'bg-emerald-600'
                }`}
              >
                {serverStatus.rdpEnabled ? 'Tắt RDP' : 'Bật RDP'}
              </button>
              <button
                onClick={() => handleToggleRdp(serverStatus.rdpEnabled, !serverStatus.nlaEnabled)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                {serverStatus.nlaEnabled ? 'Tắt NLA' : 'Bật NLA'}
              </button>
              <button
                onClick={loadAll}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                Thư mục đang chia sẻ SMB ({serverStatus.shares.length})
              </div>
              {serverStatus.shares.length === 0 ? (
                <div className="text-xs text-slate-400">Không có thư mục chia sẻ công khai nào.</div>
              ) : (
                <div className="space-y-1.5">
                  {serverStatus.shares.map((s) => (
                    <div
                      key={s.name}
                      className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs flex justify-between"
                    >
                      <span className="font-semibold">{s.name}</span>
                      <span className="font-mono text-[11px] text-slate-500">{s.path}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                Dịch vụ máy chủ & mạng ({serverStatus.services.length})
              </div>
              <div className="space-y-1.5">
                {serverStatus.services.map((svc) => (
                  <div
                    key={svc.name}
                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold">{svc.displayName}</span>{' '}
                      <span className="text-[11px] text-slate-400">({svc.name})</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        svc.status === 'Running'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" /> {svc.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
