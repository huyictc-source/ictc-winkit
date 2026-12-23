# WinKit KTV — Bộ Công Cụ Kỹ Thuật Viên Windows All-in-One (Open Source)

Ứng dụng Desktop mã nguồn mở (**Electron + React + TypeScript + Tailwind CSS + PowerShell Native Bridge**) dành cho kỹ thuật viên máy tính và dân văn phòng Việt Nam.

## Toàn bộ 10 Module đã hoàn thiện (Phase 1 + 2 + 3)

1. **Tổng Quan Phần Cứng Realtime**: Đọc trực tiếp CPU, RAM, GPU, Mainboard, BIOS, Serial (Copy 1-Click), Boot Mode (UEFI/Legacy), GPT/MBR, TPM 2.0, Secure Boot, IP/MAC LAN và phân vùng ổ đĩa.
2. **Cài Win 1-Click, Custom `autounattend.xml` & USB Boot**: Mount ISO Windows 10/11 cài không cần USB (Bypass TPM `/product server`), trình tạo file `autounattend.xml` (Bypass TPM/Secure Boot/RAM/CPU, BypassNRO, tạo Local Account, tắt tự mã hóa BitLocker, múi giờ VN), kho link ISO gốc Microsoft, liệt kê USB & cài nhanh Ventoy/Rufus.
3. **Kho 45+ Phần Mềm 1-Click (Winget)**: Cài đặt im lặng hàng loạt phần mềm miễn phí & mã nguồn mở (EVKey, UniKey, LibreOffice, SumatraPDF, 7-Zip, Everything, LocalSend, VLC, RustDesk, CrystalDiskInfo, Rufus, Ventoy, Scrcpy, VC++ Runtime, Zalo...), nâng cấp tất cả, xuất/nạp JSON profile.
4. **Tối Ưu Windows & 3 Preset An Toàn**: Cơ Bản · Văn Phòng · Gaming (kế thừa WinUtil / Win11Debloat / Sophia Script), tạo System Restore Point 1-Click & hỗ trợ Hoàn tác (Revert).
5. **Sửa Lỗi Win, Mạng & Máy In LAN**: Fix lỗi Share LAN `0x11b / 0x709 / 0x7c`, xóa kẹt lệnh in, Reset mạng, `DISM + SFC`, sửa Windows Update, quét 254 IP LAN tìm SMB/Máy in & kết nối máy in mạng.
6. **Office, Chuẩn NĐ30 & Chuyển Mã Font VN**: Chuyển mã TCVN3 ↔ VNI ↔ Unicode offline cho văn bản, Clipboard 1-Click & file `.docx`; tải/cài Office 2021/2024/365 sạch qua Microsoft ODT; tạo mẫu Word chuẩn Nghị định 30/2020/NĐ-CP; sửa lỗi trắng khung đăng nhập Office & kiểm tra bản quyền chính hãng.
7. **Driver, BitLocker, S.M.A.R.T & Diệt Virus Shortcut**: Sao lưu/khôi phục Driver (`Export-WindowsDriver` / `pnputil`), đọc sức khỏe S.M.A.R.T SSD/HDD, tắt BitLocker 1-Click, diệt virus Shortcut & hiện file ẩn USB.
8. **Dọn Rác Sâu & Phân Tích Ổ Đĩa (TreeSize Mini)**: Quét & dọn sạch file tạm/cache hệ thống + trình soi dung lượng thư mục theo ổ đĩa.
9. **Test Phần Cứng Toàn Diện**: Test màn hình 6 màu toàn màn hình, sơ đồ bàn phím trực quan, loa Trái/Phải/Stereo, Microphone realtime & Webcam.
10. **Liên Kết Điện Thoại**: Chiếu & điều khiển Android 60 FPS qua Scrcpy (USB & Wi-Fi) + Máy chủ QR Share LAN gửi/nhận file & Clipboard 2 chiều cho iPhone/Android không cần cài app.

## Cách chạy & đóng gói `.exe`

```powershell
# Cài đặt thư viện
npm install

# Chạy chế độ phát triển
npm run dev

# Build production
npm run build

# Mở ứng dụng ngay (khuyên chạy bằng PowerShell Administrator)
npm start

# Đóng gói ra file .exe (Portable + Installer) trong thư mục release/
npm run dist
```
