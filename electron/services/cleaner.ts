import fs from 'fs';
import path from 'path';
import { shell } from 'electron';
import { runPowerShellJson, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, CleanupCategory, DiskAnalyzerItem } from '../shared-types';

export async function scanCleanupCategories(): Promise<CleanupCategory[]> {
  const script = `
    $ErrorActionPreference = 'SilentlyContinue'
    function Measure-Folder($p) {
      if (-not (Test-Path $p)) { return @{ size = 0; count = 0 } }
      $files = Get-ChildItem -Path $p -Recurse -Force -File -ErrorAction SilentlyContinue
      $sum = ($files | Measure-Object -Property Length -Sum).Sum
      return @{ size = [int64]($sum); count = [int]($files.Count) }
    }

    $uTemp = Measure-Folder $env:TEMP
    $wTemp = Measure-Folder "$env:SystemRoot\\Temp"
    $prefetch = Measure-Folder "$env:SystemRoot\\Prefetch"
    $wuCache = Measure-Folder "$env:SystemRoot\\SoftwareDistribution\\Download"
    $chromeCache = Measure-Folder "$env:LOCALAPPDATA\\Google\\Chrome\\User Data\\Default\\Cache"
    $edgeCache = Measure-Folder "$env:LOCALAPPDATA\\Microsoft\\Edge\\User Data\\Default\\Cache"

    $items = @(
      [PSCustomObject]@{
        id = 'user-temp'
        name = 'Thư mục tạm người dùng (%TEMP%)'
        description = 'File tạm do ứng dụng sinh ra trong quá trình sử dụng.'
        pathHint = $env:TEMP
        sizeBytes = $uTemp.size
        fileCount = $uTemp.count
        requiresAdmin = $false
      },
      [PSCustomObject]@{
        id = 'windows-temp'
        name = 'Thư mục tạm Windows (C:\\Windows\\Temp)'
        description = 'File tạm của hệ thống và trình cài đặt.'
        pathHint = "$env:SystemRoot\\Temp"
        sizeBytes = $wTemp.size
        fileCount = $wTemp.count
        requiresAdmin = $true
      },
      [PSCustomObject]@{
        id = 'prefetch'
        name = 'Windows Prefetch'
        description = 'Bộ đệm khởi chạy ứng dụng cũ tích tụ theo thời gian.'
        pathHint = "$env:SystemRoot\\Prefetch"
        sizeBytes = $prefetch.size
        fileCount = $prefetch.count
        requiresAdmin = $true
      },
      [PSCustomObject]@{
        id = 'wu-cache'
        name = 'Bộ đệm tải xuống Windows Update'
        description = 'Các gói cập nhật đã tải xong trong SoftwareDistribution\\Download.'
        pathHint = "$env:SystemRoot\\SoftwareDistribution\\Download"
        sizeBytes = $wuCache.size
        fileCount = $wuCache.count
        requiresAdmin = $true
      },
      [PSCustomObject]@{
        id = 'browser-cache'
        name = 'Cache trình duyệt (Chrome & Edge)'
        description = 'Ảnh và tài nguyên web lưu tạm, an toàn không mất mật khẩu/lịch sử.'
        pathHint = 'Chrome & Edge Cache'
        sizeBytes = ($chromeCache.size + $edgeCache.size)
        fileCount = ($chromeCache.count + $edgeCache.count)
        requiresAdmin = $false
      },
      [PSCustomObject]@{
        id = 'recycle-bin'
        name = 'Thùng rác (Recycle Bin)'
        description = 'Làm trống toàn bộ file đã xóa trong Thùng rác tất cả ổ đĩa.'
        pathHint = 'Recycle Bin'
        sizeBytes = 0
        fileCount = 0
        requiresAdmin = $false
      }
    )
    $items | ConvertTo-Json -Compress
  `;
  return runPowerShellJson<CleanupCategory[]>(script, 30000);
}

const CLEANUP_SCRIPTS: Record<string, string> = {
  'user-temp': `Remove-Item -Path "$env:TEMP\\*" -Recurse -Force -ErrorAction SilentlyContinue; Write-Output "Đã dọn %TEMP%."`,
  'windows-temp': `Remove-Item -Path "$env:SystemRoot\\Temp\\*" -Recurse -Force -ErrorAction SilentlyContinue; Write-Output "Đã dọn Windows\\Temp."`,
  prefetch: `Remove-Item -Path "$env:SystemRoot\\Prefetch\\*" -Force -ErrorAction SilentlyContinue; Write-Output "Đã dọn Prefetch."`,
  'wu-cache': `
    Stop-Service -Name wuauserv -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "$env:SystemRoot\\SoftwareDistribution\\Download\\*" -Recurse -Force -ErrorAction SilentlyContinue
    Start-Service -Name wuauserv -ErrorAction SilentlyContinue
    Write-Output "Đã dọn cache Windows Update."
  `,
  'browser-cache': `
    Remove-Item -Path "$env:LOCALAPPDATA\\Google\\Chrome\\User Data\\Default\\Cache\\*" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "$env:LOCALAPPDATA\\Microsoft\\Edge\\User Data\\Default\\Cache\\*" -Recurse -Force -ErrorAction SilentlyContinue
    Write-Output "Đã dọn Cache Chrome & Edge."
  `,
  'recycle-bin': `Clear-RecycleBin -Force -ErrorAction SilentlyContinue; Write-Output "Đã làm trống Thùng rác."`,
};

export async function runCleanup(
  categoryIds: string[],
  onLog: StreamCallback
): Promise<ActionResult> {
  const valid = categoryIds.filter((id) => Boolean(CLEANUP_SCRIPTS[id]));
  if (valid.length === 0) {
    return { ok: false, message: 'Chưa chọn mục rác nào để dọn.' };
  }
  for (const id of valid) {
    onLog(`▶ Đang dọn: ${id}...`, 'info');
    await runPowerShellStream(CLEANUP_SCRIPTS[id], onLog);
  }
  onLog('✓ Hoàn tất dọn rác hệ thống.', 'success');
  return { ok: true, message: `Đã dọn sạch ${valid.length} hạng mục rác.` };
}

function getDirSizeFast(dirPath: string, maxDepth: number, currentDepth = 0): number {
  let total = 0;
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dirPath, entry.name);
      try {
        if (entry.isSymbolicLink()) continue;
        if (entry.isFile()) {
          total += fs.statSync(full).size;
        } else if (entry.isDirectory() && currentDepth < maxDepth) {
          total += getDirSizeFast(full, maxDepth, currentDepth + 1);
        }
      } catch {
        // Bỏ qua thư mục/file không có quyền đọc
      }
    }
  } catch {
    // Bỏ qua thư mục bị khóa quyền
  }
  return total;
}

export async function analyzeDiskPath(targetPath: string): Promise<DiskAnalyzerItem[]> {
  const normalized = path.resolve(targetPath);
  const items: { name: string; fullPath: string; isDirectory: boolean; sizeBytes: number }[] = [];

  const entries = fs.readdirSync(normalized, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(normalized, entry.name);
    try {
      if (entry.isSymbolicLink()) continue;
      if (entry.isFile()) {
        const st = fs.statSync(full);
        items.push({
          name: entry.name,
          fullPath: full,
          isDirectory: false,
          sizeBytes: st.size,
        });
      } else if (entry.isDirectory()) {
        // Quét tối đa 4 cấp sâu để giữ tốc độ phản hồi nhanh kiểu TreeSize Mini
        const size = getDirSizeFast(full, 4, 0);
        items.push({
          name: entry.name,
          fullPath: full,
          isDirectory: true,
          sizeBytes: size,
        });
      }
    } catch {
      // Bỏ qua mục hệ thống không truy cập được
    }
  }

  items.sort((a, b) => b.sizeBytes - a.sizeBytes);
  const totalBytes = items.reduce((acc, i) => acc + i.sizeBytes, 0) || 1;
  return items.slice(0, 60).map((item) => ({
    ...item,
    percent: Math.round((item.sizeBytes / totalBytes) * 1000) / 10,
  }));
}

export async function openPathInExplorer(targetPath: string): Promise<void> {
  await shell.openPath(targetPath);
}
