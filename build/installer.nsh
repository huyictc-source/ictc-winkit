; ICTC WinKit Custom Branded NSIS Installer Script
!macro preInit
  SetRegView 64
!macroend

!macro customHeader
  !define MUI_WELCOMEPAGE_TITLE "Chào mừng đến với ICTC WinKit"
  !define MUI_WELCOMEPAGE_TITLE_3LINES
  !define MUI_WELCOMEPAGE_TEXT "Trình cài đặt sẽ đưa bộ công cụ quản trị, bảo trì, cứu hộ và tối ưu hóa Windows toàn diện (28 phân hệ KTV Pro) lên máy tính của bạn.$\r$\n$\r$\n• Check cấu hình & Test phần cứng 8 công cụ$\r$\n• Fix Máy in LAN (0x11b/0x709/Canon 2900) & IP/Firewall$\r$\n• Tiện ích Windows, Auto Shutdown, Hosts, Services, BCD$\r$\n• Bảo mật Hardening, Browser Backup & Tự cập nhật SHA-512$\r$\n$\r$\nBấm Tiếp tục (Next) để bắt đầu cài đặt."
  !define MUI_FINISHPAGE_TITLE "Cài đặt ICTC WinKit hoàn tất!"
  !define MUI_FINISHPAGE_TITLE_3LINES
  !define MUI_FINISHPAGE_TEXT "ICTC WinKit đã được cài đặt thành công kèm biểu tượng trên Desktop và Start Menu.$\r$\n$\r$\nỨng dụng sẽ tự động kiểm tra và cập nhật mỗi khi có phiên bản mới."
!macroend

!macro customInstall
  ; Đảm bảo Desktop & Start Menu Shortcut luôn trỏ đúng icon index 0 của ICTC WinKit.exe
  CreateShortCut "$DESKTOP\ICTC WinKit.lnk" "$INSTDIR\ICTC WinKit.exe" "" "$INSTDIR\ICTC WinKit.exe" 0
  CreateDirectory "$SMPROGRAMS\ICTC WinKit"
  CreateShortCut "$SMPROGRAMS\ICTC WinKit\ICTC WinKit.lnk" "$INSTDIR\ICTC WinKit.exe" "" "$INSTDIR\ICTC WinKit.exe" 0
  ; Ép Windows Explorer làm mới Icon Cache ngay lập tức để hiện icon xanh ICTC
  System::Call 'shell32.dll::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro customUnInstall
  Delete "$DESKTOP\ICTC WinKit.lnk"
  RMDir /r "$SMPROGRAMS\ICTC WinKit"
  System::Call 'shell32.dll::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
