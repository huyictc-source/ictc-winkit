import React, { useEffect, useState } from 'react';
import {
  HardDriveDownload,
  Languages,
  Users,
  PackageCheck,
  RefreshCw,
  UserPlus,
  Trash2,
  Shield,
  KeyRound,
  Download,
  Upload,
} from 'lucide-react';
import { LocalUserInfo, WindowsLangInfo } from '../types';

interface Props {
  onOpenLog: () => void;
}

export const OsDeployAdminPage: React.FC<Props> = ({ onOpenLog }) => {
  const [subTab, setSubTab] = useState<'ghost' | 'lang' | 'users' | 'appbackup'>('ghost');
  const [toast, setToast] = useState<string | null>(null);

  // Ghost / WIM / OS Migration
  const [capSource, setCapSource] = useState('C:');
  const [capDest, setCapDest] = useState('D:\\Windows_Ghost_ICTC.wim');
  const [capName, setCapName] = useState('ICTC_Win11_DaCauHinh');
  const [capCompress, setCapCompress] = useState<'max' | 'fast'>('max');
  const [applyWimPath, setApplyWimPath] = useState('');
  const [applyIndex, setApplyIndex] = useState(1);
  const [applyTarget, setApplyTarget] = useState('D:');
  const [applyBoot, setApplyBoot] = useState(true);
  const [busy, setBusy] = useState(false);

  // Language
  const [langInfo, setLangInfo] = useState<WindowsLangInfo | null>(null);

  // Users
  const [users, setUsers] = useState<LocalUserInfo[]>([]);
  const [newUser, setNewUser] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newIsAdmin, setNewIsAdmin] = useState(true);
  const [autoUser, setAutoUser] = useState('');
  const [autoPass, setAutoPass] = useState('');

  const loadLang = async () => setLangInfo(await window.winkit.osdeploy.getLang());
  const loadUsers = async () => setUsers(await window.winkit.osdeploy.listUsers());

  useEffect(() => {
    if (subTab === 'lang' && !langInfo) loadLang();
    if (subTab === 'users' && users.length === 0) loadUsers();
  }, [subTab]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Ghost Đa Cấu Hình · Di Chuyển OS · Ngôn Ngữ · Đa Tài Khoản · Backup App
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tạo & bung ảnh Windows `.WIM`/`.ESD` đa cấu hình (Sysprep + DISM), đổi ngôn ngữ Windows, quản lý User/Auto-Login và sao lưu danh sách phần mềm Winget.
          </p>
        </div>

        <div className="flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl flex-wrap">
          {[
            { id: 'ghost', label: 'Ghost WIM & Di Chuyển OS', icon: <HardDriveDownload className="w-3.5 h-3.5" /> },
            { id: 'lang', label: 'Ngôn Ngữ Win', icon: <Languages className="w-3.5 h-3.5" /> },
            { id: 'users', label: 'Đa Tài Khoản', icon: <Users className="w-3.5 h-3.5" /> },
            { id: 'appbackup', label: 'Sao Lưu Phần Mềm', icon: <PackageCheck className="w-3.5 h-3.5" /> },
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

      {/* 1. GHOST WIM & OS MIGRATION */}
      {subTab === 'ghost' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Capture WIM */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs">
              <div className="font-bold text-sm">1. Tạo Ảnh Ghost / WIM Đa Cấu Hình (DISM Capture)</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-500">Ổ nguồn cần tạo ảnh:</label>
                  <input
                    value={capSource}
                    onChange={(e) => setCapSource(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-500">Mức độ nén:</label>
                  <select
                    value={capCompress}
                    onChange={(e) => setCapCompress(e.target.value as 'max' | 'fast')}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="max">Max (Dung lượng nhỏ nhất)</option>
                    <option value="fast">Fast (Tốc độ nhanh)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-slate-500">Tên bản Ghost / WIM:</label>
                <input
                  value={capName}
                  onChange={(e) => setCapName(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={capDest}
                  onChange={(e) => setCapDest(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-mono"
                />
                <button
                  onClick={async () => {
                    const p = await window.winkit.dialog.saveFile('Lưu file ảnh WIM', 'Windows_Ghost_ICTC.wim', 'wim');
                    if (p) setCapDest(p);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold"
                >
                  Chọn nơi lưu
                </button>
              </div>
              <button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  onOpenLog();
                  try {
                    const res = await window.winkit.osdeploy.captureWim(capSource, capDest, capName, capCompress);
                    setToast(res.message);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="w-full py-2 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white font-bold disabled:opacity-50"
              >
                Tạo ảnh .WIM ngay
              </button>
            </div>

            {/* Apply WIM / Migrate OS */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs">
              <div className="font-bold text-sm">2. Bung Ảnh Windows / Di Chuyển OS Sang SSD Mới</div>
              <div className="flex gap-2">
                <input
                  value={applyWimPath}
                  onChange={(e) => setApplyWimPath(e.target.value)}
                  placeholder="Chọn file .wim hoặc .esd..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-mono"
                />
                <button
                  onClick={async () => {
                    const p = await window.winkit.dialog.pickWim();
                    if (p) setApplyWimPath(p);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold"
                >
                  Chọn WIM/ESD
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-500">Ổ đĩa SSD đích (khác C:):</label>
                  <input
                    value={applyTarget}
                    onChange={(e) => setApplyTarget(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-500">Index bản Windows:</label>
                  <input
                    type="number"
                    min={1}
                    value={applyIndex}
                    onChange={(e) => setApplyIndex(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={applyBoot} onChange={(e) => setApplyBoot(e.target.checked)} />
                Tự động nạp mã khởi động Boot (UEFI + Legacy) bằng `bcdboot`
              </label>
              <button
                disabled={busy || !applyWimPath}
                onClick={async () => {
                  if (!window.confirm(`Bung ảnh Windows sang ổ ${applyTarget}?`)) return;
                  setBusy(true);
                  onOpenLog();
                  try {
                    const res = await window.winkit.osdeploy.applyWim(applyWimPath, applyIndex, applyTarget, applyBoot);
                    setToast(res.message);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50"
              >
                Bung ảnh & Tạo Boot sang SSD đích
              </button>
            </div>
          </div>

          {/* Sysprep */}
          <div className="bg-amber-50/70 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-sm text-amber-900 dark:text-amber-200">
                3. Sysprep Chuẩn Đa Cấu Hình (Xóa SID & Driver phần cứng cũ trước khi tạo Ghost)
              </div>
              <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
                Chạy Sysprep OOBE + Shutdown xong, khởi động vào WinPE để Capture thành file `.wim` cài được cho mọi dòng máy!
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  if (!window.confirm('Chạy Sysprep /generalize /oobe /shutdown? Máy sẽ tắt sau khi hoàn tất!')) return;
                  onOpenLog();
                  setToast((await window.winkit.osdeploy.runSysprep('oobe-shutdown')).message);
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
              >
                Sysprep Đa Cấu Hình + Tắt Máy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. WINDOWS DISPLAY LANGUAGE */}
      {subTab === 'lang' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold text-sm">Chuyển Đổi Ngôn Ngữ Hiển Thị Windows</div>
              <div className="text-xs text-slate-500">
                Hiện tại: <strong>{langInfo?.currentUiLang || '...'}</strong> · System Locale:{' '}
                <strong>{langInfo?.systemLocale || '...'}</strong>
              </div>
            </div>
            <button
              onClick={loadLang}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Kiểm tra
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {[
              { tag: 'vi-VN', name: 'Tiếng Việt (Việt Nam)' },
              { tag: 'en-US', name: 'English (United States)' },
              { tag: 'ja-JP', name: '日本語 (Japanese)' },
              { tag: 'ko-KR', name: '한국어 (Korean)' },
              { tag: 'zh-CN', name: '中文 (Chinese Simplified)' },
            ].map((l) => (
              <button
                key={l.tag}
                onClick={async () => {
                  onOpenLog();
                  const res = await window.winkit.osdeploy.setLang(l.tag);
                  setToast(res.message);
                  loadLang();
                }}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0052CC] text-left text-xs"
              >
                <div className="font-bold">{l.name}</div>
                <div className="text-[11px] font-mono text-slate-500">{l.tag}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3. MULTI-ACCOUNT MANAGER */}
      {subTab === 'users' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-xs">
              <div className="font-bold flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-blue-600" /> Tạo Tài Khoản Windows Mới
              </div>
              <div className="flex gap-2">
                <input
                  value={newUser}
                  onChange={(e) => setNewUser(e.target.value)}
                  placeholder="Tên tài khoản (vd: KTV)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Mật khẩu (để trống = không pass)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 font-medium">
                  <input type="checkbox" checked={newIsAdmin} onChange={(e) => setNewIsAdmin(e.target.checked)} />
                  Cấp quyền Administrator
                </label>
                <button
                  onClick={async () => {
                    onOpenLog();
                    const res = await window.winkit.osdeploy.createUser(newUser, newPass, newIsAdmin);
                    setToast(res.message);
                    if (res.ok) {
                      setNewUser('');
                      setNewPass('');
                      loadUsers();
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0052CC] text-white font-semibold"
                >
                  Tạo tài khoản
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-xs">
              <div className="font-bold flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-emerald-600" /> Tự Động Đăng Nhập (Auto-Login)
              </div>
              <div className="flex gap-2">
                <input
                  value={autoUser}
                  onChange={(e) => setAutoUser(e.target.value)}
                  placeholder="Tên User đăng nhập tự động"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="password"
                  value={autoPass}
                  onChange={(e) => setAutoPass(e.target.value)}
                  placeholder="Mật khẩu"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={async () => {
                    onOpenLog();
                    setToast((await window.winkit.osdeploy.setAutoLogin(autoUser, autoPass, true)).message);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                >
                  Bật Auto-Login
                </button>
                <button
                  onClick={async () => {
                    onOpenLog();
                    setToast((await window.winkit.osdeploy.setAutoLogin('', '', false)).message);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold"
                >
                  Tắt Auto-Login
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold">Danh sách tài khoản Local trên máy ({users.length})</span>
              <button onClick={loadUsers} className="text-xs font-semibold flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5" /> Làm mới
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500">
                  <tr>
                    <th className="px-4 py-2">Tài khoản</th>
                    <th className="px-4 py-2">Trạng thái</th>
                    <th className="px-4 py-2">Quyền</th>
                    <th className="px-4 py-2">Đăng nhập cuối</th>
                    <th className="px-4 py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.name}>
                      <td className="px-4 py-2 font-bold">{u.name}</td>
                      <td className="px-4 py-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            u.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {u.enabled ? 'Đang BẬT' : 'Đang KHÓA'}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        {u.isAdmin ? (
                          <span className="inline-flex items-center gap-1 text-[#0052CC] font-bold">
                            <Shield className="w-3 h-3" /> Admin
                          </span>
                        ) : (
                          'Standard'
                        )}
                      </td>
                      <td className="px-4 py-2 text-slate-500">{u.lastLogon}</td>
                      <td className="px-4 py-2 text-right whitespace-nowrap space-x-1">
                        <button
                          onClick={async () => {
                            onOpenLog();
                            setToast(
                              (
                                await window.winkit.osdeploy.manageUser(
                                  u.name,
                                  u.enabled ? 'disable' : 'enable',
                                  ''
                                )
                              ).message
                            );
                            loadUsers();
                          }}
                          className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
                        >
                          {u.enabled ? 'Khóa' : 'Mở khóa'}
                        </button>
                        <button
                          onClick={async () => {
                            onOpenLog();
                            setToast(
                              (
                                await window.winkit.osdeploy.manageUser(
                                  u.name,
                                  u.isAdmin ? 'revoke-admin' : 'grant-admin',
                                  ''
                                )
                              ).message
                            );
                            loadUsers();
                          }}
                          className="px-2 py-1 rounded bg-blue-50 text-[#0052CC] text-[11px] font-semibold"
                        >
                          {u.isAdmin ? 'Hạ User' : 'Cấp Admin'}
                        </button>
                        <button
                          onClick={async () => {
                            if (!window.confirm(`Xóa tài khoản "${u.name}"?`)) return;
                            onOpenLog();
                            setToast((await window.winkit.osdeploy.manageUser(u.name, 'delete', '')).message);
                            loadUsers();
                          }}
                          className="p-1 rounded bg-rose-50 text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. WINGET SOFTWARE LIST BACKUP / RESTORE */}
      {subTab === 'appbackup' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-2xl">
          <div className="font-bold text-sm">Sao Lưu & Phục Hồi Danh Sách Phần Mềm (Winget JSON)</div>
          <p className="text-xs text-slate-500">
            Xuất toàn bộ danh sách phần mềm đang cài trên máy cũ ra file `.json`. Sau khi cài lại Windows mới, chỉ cần nạp lại file `.json` để Winget tự động tải và cài lại toàn bộ phần mềm 1-Click!
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={async () => {
                const p = await window.winkit.dialog.saveFile(
                  'Lưu danh sách phần mềm Winget',
                  'ICTC_Apps_Backup.json',
                  'json'
                );
                if (!p) return;
                onOpenLog();
                setToast((await window.winkit.osdeploy.exportApps(p)).message);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0052CC] hover:bg-[#0043A8] text-white text-xs font-bold"
            >
              <Download className="w-4 h-4" /> Xuất danh sách phần mềm (.JSON)
            </button>
            <button
              onClick={async () => {
                const p = await window.winkit.dialog.pickAnyFile();
                if (!p) return;
                onOpenLog();
                setToast((await window.winkit.osdeploy.importApps(p)).message);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Upload className="w-4 h-4" /> Nạp & Cài lại hàng loạt từ .JSON
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
