import { runPowerShell, runPowerShellStream, StreamCallback } from '../ps-runner';
import { ActionResult, AppCatalogItem } from '../shared-types';

export const APP_CATALOG: AppCatalogItem[] = [
  // Trình duyệt
  { id: 'chrome', name: 'Google Chrome', wingetId: 'Google.Chrome', category: 'browser', description: 'Trình duyệt phổ biến nhất, đồng bộ tài khoản Google', openSource: false, recommended: true },
  { id: 'firefox', name: 'Mozilla Firefox', wingetId: 'Mozilla.Firefox', category: 'browser', description: 'Trình duyệt mã nguồn mở, bảo vệ quyền riêng tư', openSource: true },
  { id: 'brave', name: 'Brave Browser', wingetId: 'Brave.Brave', category: 'browser', description: 'Chặn quảng cáo & tracker mặc định, nhân Chromium', openSource: true, recommended: true },
  { id: 'coccoc', name: 'Cốc Cốc', wingetId: 'CocCoc.CocCoc', category: 'browser', description: 'Trình duyệt phổ biến tại Việt Nam, tải video tích hợp', openSource: false },
  { id: 'zen', name: 'Zen Browser', wingetId: 'Zen-Team.Zen-Browser', category: 'browser', description: 'Trình duyệt hiện đại tối giản dựa trên Firefox', openSource: true },

  // Văn phòng & Tiếng Việt
  { id: 'evkey', name: 'EVKey (Gõ Tiếng Việt)', wingetId: 'LamQuangMinh.EVKey', category: 'office', description: 'Bộ gõ tiếng Việt ổn định, sửa lỗi gợi ý trình duyệt/Excel', openSource: false, recommended: true },
  { id: 'unikey', name: 'UniKey', wingetId: 'UniKey.UniKey', category: 'office', description: 'Bộ gõ tiếng Việt truyền thống siêu nhẹ', openSource: true },
  { id: 'libreoffice', name: 'LibreOffice', wingetId: 'TheDocumentFoundation.LibreOffice', category: 'office', description: 'Bộ ứng dụng văn phòng mã nguồn mở miễn phí hoàn toàn', openSource: true, recommended: true },
  { id: 'onlyoffice', name: 'ONLYOFFICE Desktop', wingetId: 'ONLYOFFICE.DesktopEditors', category: 'office', description: 'Tương thích cao với file .docx/.xlsx/.pptx, giao diện hiện đại', openSource: true },
  { id: 'sumatrapdf', name: 'SumatraPDF', wingetId: 'SumatraPDF.SumatraPDF', category: 'office', description: 'Đọc PDF/EPUB siêu nhẹ, mở tức thì', openSource: true, recommended: true },
  { id: 'foxit', name: 'Foxit PDF Reader', wingetId: 'Foxit.FoxitReader', category: 'office', description: 'Đọc, ghi chú và ký số PDF văn phòng', openSource: false },
  { id: 'pdf24', name: 'PDF24 Creator', wingetId: 'geeksoftwareGmbH.PDF24Creator', category: 'office', description: 'Gộp, tách, nén, chuyển đổi PDF miễn phí offline', openSource: false },
  { id: 'obsidian', name: 'Obsidian', wingetId: 'Obsidian.Obsidian', category: 'office', description: 'Ghi chú Markdown mạnh mẽ lưu trữ nội bộ', openSource: false },

  // Tiện ích hệ thống
  { id: '7zip', name: '7-Zip', wingetId: '7zip.7zip', category: 'utility', description: 'Nén & giải nén mã nguồn mở tốt nhất (.zip, .7z, .rar)', openSource: true, recommended: true },
  { id: 'nanazip', name: 'NanaZip', wingetId: 'M2Team.NanaZip', category: 'utility', description: 'Bản 7-Zip hỗ trợ menu chuột phải mới của Windows 11', openSource: true },
  { id: 'everything', name: 'Everything Search', wingetId: 'voidtools.Everything', category: 'utility', description: 'Tìm kiếm file toàn ổ cứng tức thì theo tên', openSource: false, recommended: true },
  { id: 'powertoys', name: 'Microsoft PowerToys', wingetId: 'Microsoft.PowerToys', category: 'utility', description: 'Bộ tiện ích chính chủ Microsoft (FancyZones, OCR, Color Picker)', openSource: true },
  { id: 'sharex', name: 'ShareX', wingetId: 'ShareX.ShareX', category: 'utility', description: 'Chụp ảnh, quay màn hình, OCR mã nguồn mở cực mạnh', openSource: true },
  { id: 'localsend', name: 'LocalSend', wingetId: 'LocalSend.LocalSend', category: 'utility', description: 'Gửi file qua Wi-Fi/LAN đa nền tảng (AirDrop mã nguồn mở)', openSource: true, recommended: true },
  { id: 'bitwarden', name: 'Bitwarden', wingetId: 'Bitwarden.Bitwarden', category: 'utility', description: 'Quản lý mật khẩu mã nguồn mở miễn phí', openSource: true },
  { id: 'bleachbit', name: 'BleachBit', wingetId: 'BleachBit.BleachBit', category: 'utility', description: 'Dọn rác & xóa dấu vết mã nguồn mở', openSource: true },
  { id: 'wiztree', name: 'WizTree', wingetId: 'AntibodySoftware.WizTree', category: 'utility', description: 'Phân tích dung lượng ổ cứng siêu tốc độ', openSource: false },

  // Đa phương tiện
  { id: 'vlc', name: 'VLC Media Player', wingetId: 'VideoLAN.VLC', category: 'media', description: 'Phát mọi định dạng video/âm thanh, mã nguồn mở', openSource: true, recommended: true },
  { id: 'mpv', name: 'mpv.net', wingetId: 'mpv.net', category: 'media', description: 'Trình phát video siêu nhẹ, chất lượng cao', openSource: true },
  { id: 'obs', name: 'OBS Studio', wingetId: 'OBSProject.OBSStudio', category: 'media', description: 'Quay màn hình & livestream mã nguồn mở', openSource: true },
  { id: 'gimp', name: 'GIMP', wingetId: 'GIMP.GIMP', category: 'media', description: 'Chỉnh sửa ảnh mã nguồn mở thay thế Photoshop', openSource: true },
  { id: 'paintnet', name: 'Paint.NET', wingetId: 'dotPDN.PaintDotNet', category: 'media', description: 'Chỉnh sửa ảnh nhanh, gọn, nhẹ cho văn phòng', openSource: false },
  { id: 'audacity', name: 'Audacity', wingetId: 'Audacity.Audacity', category: 'media', description: 'Thu âm & biên tập âm thanh mã nguồn mở', openSource: true },
  { id: 'handbrake', name: 'HandBrake', wingetId: 'HandBrake.HandBrake', category: 'media', description: 'Nén và chuyển đổi định dạng video mã nguồn mở', openSource: true },

  // Công cụ Kỹ thuật viên & Dev
  { id: 'notepadpp', name: 'Notepad++', wingetId: 'Notepad++.Notepad++', category: 'tech', description: 'Trình soạn thảo code & log nhẹ, nhanh', openSource: true, recommended: true },
  { id: 'vscode', name: 'Visual Studio Code', wingetId: 'Microsoft.VisualStudioCode', category: 'tech', description: 'Trình soạn thảo mã nguồn hàng đầu', openSource: true },
  { id: 'git', name: 'Git for Windows', wingetId: 'Git.Git', category: 'tech', description: 'Hệ thống quản lý phiên bản Git', openSource: true },
  { id: 'crystaldiskinfo', name: 'CrystalDiskInfo', wingetId: 'CrystalDewWorld.CrystalDiskInfo', category: 'tech', description: 'Kiểm tra sức khỏe S.M.A.R.T ổ cứng SSD/HDD', openSource: true, recommended: true },
  { id: 'cpuz', name: 'CPU-Z', wingetId: 'CPUID.CPU-Z', category: 'tech', description: 'Xem chi tiết CPU, Mainboard, RAM, SPD', openSource: false },
  { id: 'hwinfo', name: 'HWiNFO', wingetId: 'REALiX.HWiNFO', category: 'tech', description: 'Giám sát cảm biến nhiệt độ & thông số phần cứng chuyên sâu', openSource: false },
  { id: 'rustdesk', name: 'RustDesk', wingetId: 'RustDesk.RustDesk', category: 'tech', description: 'Điều khiển máy tính từ xa mã nguồn mở thay TeamViewer/AnyDesk', openSource: true, recommended: true },
  { id: 'anydesk', name: 'AnyDesk', wingetId: 'AnyDesk.AnyDesk', category: 'tech', description: 'Điều khiển máy từ xa phổ biến cho hỗ trợ khách hàng', openSource: false },
  { id: 'ultraviewer', name: 'UltraViewer', wingetId: 'DucFabulous.UltraViewer', category: 'tech', description: 'Phần mềm điều khiển máy tính từ xa phổ biến tại Việt Nam', openSource: false, recommended: true },
  { id: 'teamviewer', name: 'TeamViewer', wingetId: 'TeamViewer.TeamViewer', category: 'tech', description: 'Hỗ trợ điều khiển từ xa doanh nghiệp', openSource: false },
  { id: 'winrar', name: 'WinRAR', wingetId: 'RARLab.WinRAR', category: 'utility', description: 'Nén và giải nén tệp .rar/.zip chính chủ RARLAB', openSource: false },
  { id: 'klite', name: 'K-Lite Codec Pack Standard', wingetId: 'CodecGuide.K-LiteCodecPack.Standard', category: 'media', description: 'Bộ giải mã đầy đủ video/audio kèm MPC-HC', openSource: false },
  { id: 'idm', name: 'Internet Download Manager', wingetId: 'Tonec.InternetDownloadManager', category: 'utility', description: 'Trình hỗ trợ tăng tốc tải file trên Windows', openSource: false },
  { id: 'wpsoffice', name: 'WPS Office', wingetId: 'Kingsoft.WPSOffice', category: 'office', description: 'Bộ phần mềm văn phòng nhẹ, tương thích Office', openSource: false },
  { id: 'googledrive', name: 'Google Drive', wingetId: 'Google.GoogleDrive', category: 'utility', description: 'Đồng bộ dữ liệu đám mây Google Drive trên Windows', openSource: false },
  { id: 'msteams', name: 'Microsoft Teams', wingetId: 'Microsoft.Teams', category: 'comm', description: 'Họp trực tuyến & cộng tác doanh nghiệp Microsoft', openSource: false },
  { id: 'rufus', name: 'Rufus', wingetId: 'Rufus.Rufus', category: 'tech', description: 'Tạo USB Boot Windows/Linux chuẩn UEFI & Bypass TPM', openSource: true },
  { id: 'ventoy', name: 'Ventoy', wingetId: 'Ventoy.Ventoy', category: 'tech', description: 'Tạo USB Multi-Boot chép nhiều file ISO cùng lúc', openSource: true },
  { id: 'scrcpy', name: 'Scrcpy', wingetId: 'Genymobile.scrcpy', category: 'tech', description: 'Chiếu & điều khiển điện thoại Android 60 FPS qua USB/Wi-Fi', openSource: true },

  // Runtime & Thư viện nền
  { id: 'vcredist2015x64', name: 'Visual C++ 2015-2022 (x64)', wingetId: 'Microsoft.VCRedist.2015+.x64', category: 'runtime', description: 'Thư viện C++ thiết yếu cho phần mềm & game 64-bit', openSource: false, recommended: true },
  { id: 'vcredist2015x86', name: 'Visual C++ 2015-2022 (x86)', wingetId: 'Microsoft.VCRedist.2015+.x86', category: 'runtime', description: 'Thư viện C++ thiết yếu cho phần mềm 32-bit', openSource: false, recommended: true },
  { id: 'dotnet8', name: '.NET Desktop Runtime 8', wingetId: 'Microsoft.DotNet.DesktopRuntime.8', category: 'runtime', description: 'Môi trường chạy ứng dụng Windows .NET 8', openSource: true },
  { id: 'directx', name: 'DirectX End-User Runtime', wingetId: 'Microsoft.DirectX', category: 'runtime', description: 'Thư viện đồ họa DirectX cho game & phần mềm cũ', openSource: false },

  // Liên lạc & Họp trực tuyến
  { id: 'zalo', name: 'Zalo PC', wingetId: 'VNGCorp.Zalo', category: 'comm', description: 'Ứng dụng nhắn tin & làm việc phổ biến tại Việt Nam', openSource: false, recommended: true },
  { id: 'telegram', name: 'Telegram Desktop', wingetId: 'Telegram.TelegramDesktop', category: 'comm', description: 'Nhắn tin nhanh, bảo mật, mã nguồn mở client', openSource: true },
  { id: 'zoom', name: 'Zoom Workplace', wingetId: 'Zoom.Zoom', category: 'comm', description: 'Họp trực tuyến & học online', openSource: false },

  // Bổ sung công cụ Open-Source chuyên sâu cho KTV & Văn phòng
  { id: 'bcuninstaller', name: 'Bulk Crap Uninstaller (BCU)', wingetId: 'Klocman.BulkCrapUninstaller', category: 'tech', description: 'Gỡ sạch phần mềm cứng đầu & dọn rác Registry mã nguồn mở hàng đầu', openSource: true, recommended: true },
  { id: 'autoruns', name: 'Sysinternals Autoruns', wingetId: 'Microsoft.Sysinternals.Autoruns', category: 'tech', description: 'Kiểm soát chuyên sâu toàn bộ tiến trình khởi động Windows', openSource: false },
  { id: 'procexp', name: 'Sysinternals Process Explorer', wingetId: 'Microsoft.Sysinternals.ProcessExplorer', category: 'tech', description: 'Task Manager nâng cao soi tiến trình, DLL & virus ẩn', openSource: false },
  { id: 'keepassxc', name: 'KeePassXC', wingetId: 'KeePassXCTeam.KeePassXC', category: 'utility', description: 'Quản lý mật khẩu mã nguồn mở lưu offline 100% an toàn', openSource: true },
  { id: 'copyq', name: 'CopyQ Clipboard Manager', wingetId: 'hluk.CopyQ', category: 'utility', description: 'Quản lý lịch sử Clipboard nâng cao mã nguồn mở cho văn phòng', openSource: true },
  { id: 'naps2', name: 'NAPS2 (Scan Tài Liệu)', wingetId: 'Cyanfish.NAPS2', category: 'office', description: 'Phần mềm scan tài liệu ra PDF/OCR mã nguồn mở thay thế app hãng', openSource: true, recommended: true },
  { id: 'peazip', name: 'PeaZip', wingetId: 'Giorgiotani.Peazip', category: 'utility', description: 'Giải nén đa định dạng mã nguồn mở giao diện hiện đại', openSource: true },
  { id: 'greenshot', name: 'Greenshot', wingetId: 'Greenshot.Greenshot', category: 'utility', description: 'Chụp ảnh màn hình & chú thích nhanh siêu nhẹ cho văn phòng', openSource: true },
  { id: 'wireshark', name: 'Wireshark', wingetId: 'WiresharkFoundation.Wireshark', category: 'tech', description: 'Phân tích gói tin mạng LAN/WAN mã nguồn mở cho KTV mạng', openSource: true },
  { id: 'putty', name: 'PuTTY', wingetId: 'PuTTY.PuTTY', category: 'tech', description: 'Kết nối SSH/Telnet/Serial cấu hình thiết bị mạng & server', openSource: true },
  { id: 'winscp', name: 'WinSCP', wingetId: 'WinSCP.WinSCP', category: 'tech', description: 'Truyền file SFTP/FTP/SCP mã nguồn mở cho quản trị hệ thống', openSource: true },
  { id: 'tailscale', name: 'Tailscale VPN', wingetId: 'Tailscale.Tailscale', category: 'tech', description: 'Mạng LAN ảo Mesh VPN siêu dễ cấu hình dựa trên WireGuard', openSource: true },
];

const SAFE_ID_REGEX = /^[A-Za-z0-9._+-]+$/;

export async function checkWingetAvailable(): Promise<{ available: boolean; version: string }> {
  const res = await runPowerShell('winget --version');
  if (res.exitCode === 0 && res.stdout) {
    return { available: true, version: res.stdout };
  }
  return { available: false, version: '' };
}

export async function getInstalledWingetIds(): Promise<string[]> {
  const res = await runPowerShell(
    'winget list --accept-source-agreements 2>$null | Out-String',
    45000
  );
  if (!res.stdout) return [];
  const lower = res.stdout.toLowerCase();
  return APP_CATALOG.filter((app) => lower.includes(app.wingetId.toLowerCase())).map(
    (app) => app.wingetId
  );
}

export async function installWingetApps(
  wingetIds: string[],
  onLog: StreamCallback
): Promise<ActionResult> {
  const validIds = wingetIds.filter((id) => SAFE_ID_REGEX.test(id));
  if (validIds.length === 0) {
    return { ok: false, message: 'Chưa chọn phần mềm hợp lệ để cài đặt.' };
  }

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < validIds.length; i++) {
    const id = validIds[i];
    onLog(`[${i + 1}/${validIds.length}] Đang cài đặt ${id}...`, 'info');
    const cmd = `winget install --id "${id}" --exact --silent --accept-package-agreements --accept-source-agreements --disable-interactivity`;
    const { exitCode } = await runPowerShellStream(cmd, onLog);
    if (exitCode === 0) {
      successCount++;
      onLog(`✓ Đã cài xong ${id}`, 'success');
    } else {
      failCount++;
      onLog(`✗ Cài ${id} kết thúc với mã ${exitCode} (có thể đã cài bản mới nhất hoặc cần quyền Admin)`, 'warn');
    }
  }

  return {
    ok: failCount === 0,
    message: `Hoàn tất: ${successCount} thành công, ${failCount} lỗi/bỏ qua.`,
  };
}

export async function upgradeAllWingetApps(onLog: StreamCallback): Promise<ActionResult> {
  onLog('Đang kiểm tra và nâng cấp tất cả phần mềm qua Winget...', 'info');
  const { exitCode } = await runPowerShellStream(
    'winget upgrade --all --silent --accept-package-agreements --accept-source-agreements --disable-interactivity',
    onLog
  );
  if (exitCode === 0) {
    onLog('✓ Hoàn tất nâng cấp tất cả phần mềm.', 'success');
    return { ok: true, message: 'Đã nâng cấp tất cả phần mềm qua Winget.' };
  }
  return {
    ok: false,
    message: `Quá trình nâng cấp kết thúc với mã ${exitCode}. Xem log chi tiết.`,
  };
}
