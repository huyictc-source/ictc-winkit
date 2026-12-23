import { app, BrowserWindow } from 'electron';
import { autoUpdater } from 'electron-updater';
import { LogLevel } from '../ps-runner';
import { ActionResult } from '../shared-types';

type EmitLogFn = (source: string, text: string, level?: LogLevel) => void;

export interface UpdateStatePayload {
  status: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'not-available' | 'error';
  currentVersion: string;
  latestVersion: string;
  percent: number;
  message: string;
}

let initialized = false;
let state: UpdateStatePayload = {
  status: 'idle',
  currentVersion: app.getVersion(),
  latestVersion: app.getVersion(),
  percent: 0,
  message: '',
};

function broadcastState(win: BrowserWindow | null) {
  if (!win || win.isDestroyed()) return;
  win.webContents.send('updater:state', state);
}

export function initAutoUpdater(getWin: () => BrowserWindow | null, emitLog: EmitLogFn) {
  if (initialized) return;
  initialized = true;

  state.currentVersion = app.getVersion();
  state.latestVersion = app.getVersion();

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    state = {
      ...state,
      status: 'checking',
      message: 'Đang kiểm tra phiên bản mới...',
    };
    broadcastState(getWin());
    emitLog('Update', 'Đang kiểm tra phiên bản mới từ máy chủ phát hành...', 'info');
  });

  autoUpdater.on('update-available', (info) => {
    state = {
      ...state,
      status: 'available',
      latestVersion: info.version,
      percent: 0,
      message: `Có phiên bản mới v${info.version}! Đang tải xuống...`,
    };
    broadcastState(getWin());
    emitLog(
      'Update',
      `Phát hiện phiên bản mới v${info.version}. Đang tải xuống & xác thực SHA-512...`,
      'info'
    );
  });

  autoUpdater.on('update-not-available', () => {
    state = {
      ...state,
      status: 'not-available',
      latestVersion: app.getVersion(),
      message: `Bạn đang dùng phiên bản mới nhất (v${app.getVersion()}).`,
    };
    broadcastState(getWin());
    emitLog('Update', `Bạn đang dùng phiên bản mới nhất (v${app.getVersion()}).`, 'success');
  });

  autoUpdater.on('download-progress', (p) => {
    const pct = Math.round(p.percent);
    state = {
      ...state,
      status: 'downloading',
      percent: pct,
      message: `Đang tải bản cập nhật v${state.latestVersion}: ${pct}%`,
    };
    broadcastState(getWin());
  });

  autoUpdater.on('update-downloaded', (info) => {
    state = {
      ...state,
      status: 'downloaded',
      latestVersion: info.version,
      percent: 100,
      message: `Đã tải xong v${info.version} (xác thực SHA-512 hợp lệ). Sẵn sàng cài đặt!`,
    };
    broadcastState(getWin());
    emitLog(
      'Update',
      `✓ Đã tải và xác thực thành công v${info.version}. Bấm "Cài bản mới ngay" để tự cập nhật!`,
      'success'
    );
  });

  autoUpdater.on('error', (err) => {
    state = {
      ...state,
      status: 'error',
      message: `Không thể kiểm tra cập nhật: ${err.message}`,
    };
    broadcastState(getWin());
    emitLog('Update', `Không thể kiểm tra cập nhật: ${err.message}`, 'warn');
  });

  // Tự động kiểm tra ngầm sau khi mở ứng dụng 3.5 giây (chỉ chạy trên bản .exe đã đóng gói)
  if (app.isPackaged) {
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch(() => {
        // Bỏ qua lỗi mạng âm thầm lúc khởi động
      });
    }, 3500);
  }
}

export async function checkForAppUpdates(
  getWin: () => BrowserWindow | null,
  emitLog: EmitLogFn
): Promise<ActionResult & { state: UpdateStatePayload }> {
  if (!app.isPackaged) {
    emitLog(
      'Update',
      `Đang chạy chế độ dev (v${app.getVersion()}). Tự cập nhật hoạt động trên bản đã đóng gói .exe.`,
      'warn'
    );
    return {
      ok: true,
      message: `Đang chạy bản dev v${app.getVersion()}.`,
      state,
    };
  }
  try {
    initAutoUpdater(getWin, emitLog);
    await autoUpdater.checkForUpdates();
    return {
      ok: true,
      message: state.message || `Đang ở phiên bản v${app.getVersion()}.`,
      state,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    emitLog('Update', `Chưa kết nối được máy chủ cập nhật: ${msg}`, 'warn');
    return {
      ok: false,
      message: 'Chưa cấu hình URL/GitHub cập nhật hoặc không có kết nối mạng.',
      state,
    };
  }
}

export function installDownloadedUpdate(): boolean {
  if (state.status !== 'downloaded') return false;
  autoUpdater.quitAndInstall(true, true);
  return true;
}

export function getUpdateState(): UpdateStatePayload {
  return state;
}
