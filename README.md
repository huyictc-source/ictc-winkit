# ICTC WinKit v1.3.1 — Bộ Công Cụ Kỹ Thuật Viên Windows All-in-One

Ứng dụng quản trị, bảo trì, cứu hộ và tối ưu hóa hệ thống Windows chuyên nghiệp (**Electron + React + TypeScript + Tailwind CSS + PowerShell Native Bridge**) mã nguồn mở, đóng gói dạng **Branded Setup Wizard (NSIS)** tự cập nhật xác thực SHA-512 và **1 File Portable `.exe`** chạy trực tiếp từ USB.

## Đặc Điểm Nổi Bật
- **Tự Động Xin Quyền Administrator (UAC Elevation Manifest):** Nhúng sẵn `requireAdministrator`, đảm bảo mọi thao tác Registry, Service, Firewall, BitLocker, DISM, BCD thực thi thông suốt.
- **Single Instance & System Tray:** Mở lại file `.exe` sẽ tự đánh thức cửa sổ đang chạy; đóng cửa sổ thu nhỏ xuống khay hệ thống.
- **Giao Diện Hiện Đại:** Hỗ trợ **Light / Dark Mode** toàn cục, phóng to/thu nhỏ **Zoom 70%–100%**, nút gạt **Khởi động cùng Windows** và **Live Terminal Drawer**.
- **Tự Cập Nhật Thông Minh (Auto-Update SHA-512):** Tự kiểm tra bản mới từ GitHub Releases cho cả bản cài đặt NSIS lẫn bản Portable.

## 4 Nhóm Chuyên Đề Chính (35+ Phân Hệ)

### 1. Hệ Thống & Cấu Hình
- **Check Cấu Hình & Xuất Báo Cáo `.TXT`:** CPU, RAM (Bus/Chuẩn/Khe), GPU (VRAM/Driver), Mainboard, BIOS, Serial, UEFI/Legacy, GPT/MBR, TPM 2.0, Secure Boot, IP/MAC/Gateway/DNS, Ổ đĩa.
- **Test Phần Cứng 8 Công Cụ:** Bàn phím (Full/TKL/60%, APM/CPS), Chuột & Switch (CPS, Double-Click debounce, Hold Test), Màn hình (Dead Pixel/Gradient/Contrast), Webcam, Microphone (VU Meter, Gain, Ghi âm/Phát lại), Loa Synth (Bass/Mid/Treble/Sweep/L-R), Pin Laptop (Wear Level, Cycle Count), FPS/Hz & Ghosting UFO.
- **WinPE Custom ISO Studio, USB Boot Tự Động & ISO Windows Custom:** 3 khu vực trực quan kèm Live Desktop Preview (đổi nền, logo thương hiệu KTV, nhúng driver LAN/Wi-Fi, Apps ngoài), tạo USB Boot tự động FAT32/NTFS và đóng gói ISO Windows Custom nhúng `autounattend.xml`.
- **Ghost Đa Cấu Hình, Di Chuyển OS, Ngôn Ngữ & Đa Tài Khoản:** DISM Capture/Apply `.wim`/`.esd`, Sysprep đa cấu hình, chuyển ngôn ngữ Windows (`vi-VN` ↔ `en-US`), quản lý Local Users & Auto-Login, sao lưu danh sách phần mềm Winget `.json`.
- **Startup Manager (5 vị trí) & Uninstall Manager (Silent Uninstall 32/64-bit).**
- **Bảo Mật Hardening & Chuyên Gia KTV:** Tắt SMBv1 chống Ransomware, chặn WSH, chặn Port Public 135/139/445, Browser Hardening (Edge/Chrome/Firefox), tắt SysMain/WSearch (Fix 100% Disk), Driver Test Mode, mở nhanh 12 công cụ Windows, Context Menu Manager, Pin Laptop & Xuất/Nhập Profile `.json`.
- **Driver, S.M.A.R.T, BitLocker, EFS & Diệt Virus Shortcut USB.**

### 2. Mạng & Máy In
- **Fix Máy In - Share LAN 1-Click:** Sửa `0x0000011b`, `0x00000709`, `0x0000007c`, `0x00000bcb`, chuyên trị **Canon LBP 2900/3300**, lưu Credential LAN, quét 254 IP LAN (MAC/OUI Vendor/Ping).
- **IP Manager, Subnet Calculator, Firewall & Server Tools:** DHCP/Static IP, DNS 1-Click (Google/Cloudflare/Quad9/OpenDNS/AdGuard), Firewall 3 chế độ & mở Port nhanh, RDP/NLA & SMB Shares.
- **Wi-Fi Password Viewer & AppX Debloater.**

### 3. Tiện Ích Windows
- **Auto Shutdown & Event Log Excel:** Hẹn giờ tắt/mở, thống kê Event ID `1074`/`6008`/`41` & xuất báo cáo Excel.
- **Hosts File Editor (kèm Preset chặn Ads/MXH/Telemetry), SendTo Editor, Desktop Icons, Classic Win10 Menu, NTP Time Sync, Boot Manager (BCD), Services Manager, Whiteboard/Break Timer/Screen Snip & Quy Đổi Ngoại Tệ.**
- **Dọn Rác Sâu & TreeSize Mini, Tối Ưu Preset (Ultimate Performance, Tắt Hibernate, Máy yếu) & Liên Kết Điện Thoại (Scrcpy + QR LAN Share).**

### 4. Sao Lưu & Phần Mềm
- **Office Silent Installer (ODT 365/2024/2021/2019/2016/Visio/Project + chạy ngầm độc lập), Chuyển Mã Font VN (TCVN3/VNI/Unicode cho Text/Clipboard/`.docx`) & Mẫu Word Chuẩn NĐ30/2020.**
- **Browser Backup/Restore (Chrome, Edge, Cốc Cốc, Brave, Firefox → `.zip`), Bản Quyền Hợp Pháp & Quét Gỡ Mã Độc Crack (KMSPico/KMSAuto).**
- **Kho 55+ Phần Mềm Free (Winget Batch Silent Install).**

## Phát Triển & Đóng Gói

```powershell
npm install
npm run dev              # Chạy chế độ phát triển
npm run typecheck        # Kiểm tra TypeScript
npm run dist             # Đóng gói Branded NSIS Setup & Portable .exe trong release/
npm run release:prepare  # Tạo latest.yml (SHA-512) trong updates/
npm run release:github   # Phát hành lên GitHub Releases
```
