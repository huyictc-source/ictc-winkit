# Thư mục phát hành bản cập nhật chuẩn (`updates/`)

Thư mục này chứa đúng bộ file theo chuẩn `electron-updater` để các máy tính đang cài **ICTC WinKit** tự động phát hiện và cập nhật khi có phiên bản mới.

## Cấu trúc chuẩn

```text
updates/
├── latest.yml                       # Tờ khai phiên bản mới nhất + mã kiểm tra SHA-512
├── ICTC WinKit Setup x.x.x.exe      # Bộ cài đặt NSIS tự động ghi đè bản cũ
├── ICTC WinKit Setup x.x.x.exe.blockmap # File hỗ trợ tải cập nhật vi sai (delta update)
├── ICTC WinKit x.x.x.exe            # Bản Portable chạy thẳng từ USB (tùy chọn)
└── archive/                         # Lưu trữ lịch sử các phiên bản cũ (v1.1.1, v1.2.0...)
```

## Quy trình phát hành phiên bản mới (3 bước)

1. Tăng số `"version"` trong `package.json` (ví dụ `1.1.1` → `1.2.0`).
2. Chạy lệnh đóng gói & xuất thư mục cập nhật chuẩn:
   ```powershell
   npm run dist
   npm run release:prepare
   ```
3. Đẩy 3 file trong `updates/` (`latest.yml`, `ICTC WinKit Setup x.x.x.exe`, `.blockmap`) lên **GitHub Releases** (hoặc copy thẳng lên web server / hosting tĩnh theo URL đã khai báo trong `package.json` → `"publish"`).

Ngay sau đó, mọi máy tính đang chạy phiên bản cũ khi mở **ICTC WinKit** sẽ tự động kiểm tra ngầm sau 3.5 giây, hiện thanh thông báo màu xanh ở đầu cửa sổ, tự tải + xác thực SHA-512 và cài đè lên phiên bản mới!
