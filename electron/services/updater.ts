import { app, BrowserWindow, shell } from 'electron';
import { autoUpdater } from 'electron-updater';
import https from 'https';
import { LogLevel } from '../ps-runner';
import { ActionResult } from '../shared-types';

type EmitLogFn = (source: string, text: string, level?: LogLevel) => void;

const GITHUB_OWNER = 'huyictc-source';
const GITHUB_REPO = 'ictc-winkit';

export interface UpdateStatePayload {
  status: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'not-available' | 'error';
  currentVersion: string;
  latestVersion: string;
  percent: number;
  message: string;
  downloadUrl?: string;
  isPortable?: boolean;
}

let initialized = false;
let state: UpdateStatePayload = {
  status: 'idle',
  currentVersion: app.getVersion(),
  latestVersion: app.getVersion(),
  percent: 0,
  message: '',
  isPortable: Boolean(process.env.PORTABLE_EXECUTABLE_FILE),
};

function broadcastState(win: BrowserWindow | null) {
  if (!win || win.isDestroyed()) return;
  win.webContents.send('updater:state', state);
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function fetchLatestGitHubRelease(): Promise<{
  tag_name: string;
  html_url: string;
  assets: { name: string; browser_download_url: string }[];
}> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      {
        hostname: 'api.github.com',
        path: `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
        headers: {
          'User-Agent': `ICTC-WinKit/${app.getVersion()}`,
          Accept: 'application/vnd.github+json',
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(data));
            } catch (e) {
              reject(e);
            }
          } else {
            reject(new Error(`GitHub API HTTP ${res.statusCode}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(12000, () => {
      req.destroy(new Error('Hết thời gian kết nối GitHub'));
    });
  });
}

async function checkPortableUpdate(getWin: () => BrowserWindow | null, emitLog: EmitLogFn) {
  state = {
    ...state,
    status: 'checking',
    isPortable: true,
    message: 'Đang kiểm tra phiên bản mới từ GitHub Releases...',
  };
  broadcastState(getWin());
  emitLog('Update', 'Đang kiểm tra phiên bản mới từ GitHub Releases...', 'info');

  try {
    const rel = await fetchLatestGitHubRelease();
    const latest = rel.tag_name.replace(/^v/i, '');
    const current = app.getVersion();
    if (compareSemver(latest, current) > 0) {
      const portableAsset = rel.assets.find(
        (a) => a.name.endsWith('.exe') && !a.name.toLowerCase().includes('setup')
      );
      const url = portableAsset?.browser_download_url || rel.html_url;
      state = {
        ...state,
        status: 'downloaded',
        latestVersion: latest,
        percent: 100,
        downloadUrl: url,
        isPortable: true,
        message: `Đã có phiên bản mới v${latest} (bạn đang dùng v${current})! Bấm để tải bản mới.`,
      };
      broadcastState(getWin());
      emitLog('Update', `✓ Phát hiện phiên bản mới v${latest} trên GitHub Releases!`, 'success');
    } else {
      state = {
        ...state,
        status: 'not-available',
        latestVersion: current,
        isPortable: true,
        message: `Bạn đang dùng phiên bản mới nhất (v${current}).`,
      };
      broadcastState(getWin());
      emitLog('Update', `Bạn đang dùng phiên bản mới nhất (v${current}).`, 'success');
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    state = { ...state, status: 'error', message: `Không thể kiểm tra cập nhật: ${msg}` };
    broadcastState(getWin());
    emitLog('Update', `Không thể kiểm tra cập nhật: ${msg}`, 'warn');
  }
}

export function initAutoUpdater(getWin: () => BrowserWindow | null, emitLog: EmitLogFn) {
  if (initialized) return;
  initialized = true;

  const isPortable = Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
  state.currentVersion = app.getVersion();
  state.latestVersion = app.getVersion();
  state.isPortable = isPortable;

  if (!isPortable) {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('checking-for-update', () => {
      state = {
        ...state,
        status: 'checking',
        message: 'Đang kiểm tra phiên bản mới từ GitHub Releases...',
      };
      broadcastState(getWin());
      emitLog('Update', 'Đang kiểm tra phiên bản mới từ GitHub Releases...', 'info');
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
  }

  // Tự động kiểm tra ngầm sau 3.5 giây khi mở ứng dụng và định kỳ mỗi 4 giờ
  if (app.isPackaged) {
    const runCheck = () => {
      if (isPortable) {
        checkPortableUpdate(getWin, emitLog).catch(() => {});
      } else {
        autoUpdater.checkForUpdates().catch(() => {});
      }
    };
    setTimeout(runCheck, 3500);
    setInterval(runCheck, 4 * 60 * 60 * 1000);
  }
}

export async function checkForAppUpdates(
  getWin: () => BrowserWindow | null,
  emitLog: EmitLogFn
): Promise<ActionResult & { state: UpdateStatePayload }> {
  const isPortable = Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
  if (!app.isPackaged || isPortable) {
    await checkPortableUpdate(getWin, emitLog);
    return {
      ok: state.status !== 'error',
      message: state.message || `Đang ở phiên bản v${app.getVersion()}.`,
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
      message: 'Không thể kết nối GitHub Releases hoặc mất mạng.',
      state,
    };
  }
}

export function installDownloadedUpdate(): boolean {
  if (state.status !== 'downloaded') return false;
  if (state.isPortable && state.downloadUrl) {
    shell.openExternal(state.downloadUrl);
    return true;
  }
  autoUpdater.quitAndInstall(true, true);
  return true;
}

export function getUpdateState(): UpdateStatePayload {
  return state;
}
