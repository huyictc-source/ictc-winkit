; ICTC WinKit Custom Branded NSIS Installer Script (Strict In-Place Upgrade)
!macro preInit
  SetRegView 64
!macroend

!macro customHeader
  !define MUI_WELCOMEPAGE_TITLE "Chào mừng đến với ICTC WinKit"
  !define MUI_WELCOMEPAGE_TITLE_3LINES
  !define MUI_WELCOMEPAGE_TEXT "Trình cài đặt sẽ cài đặt hoặc cập nhật đè trực tiếp lên phiên bản ICTC WinKit hiện có (không tạo ứng dụng trùng lặp).$\r$\n$\r$\n• Auto Cài Win (WSAP), WinPE Studio & Ghost/WIM$\r$\n• Fix Máy in LAN (0x11b/0x709/Canon 2900) & IP/Firewall$\r$\n• Test phần cứng 8 công cụ, Bảo mật Hardening & Android ADB/Token$\r$\n• Tự cập nhật xác thực SHA-512$\r$\n$\r$\nBấm Tiếp tục (Next) để bắt đầu."
  !define MUI_FINISHPAGE_TITLE "Cài đặt ICTC WinKit hoàn tất!"
  !define MUI_FINISHPAGE_TITLE_3LINES
  !define MUI_FINISHPAGE_TEXT "ICTC WinKit đã được cài đặt / cập nhật đè thành công tại thư mục chuẩn kèm biểu tượng ICTC trên Desktop và Start Menu."
!macroend

!macro customInstall
  ; Đảm bảo luôn chỉ tồn tại DUY NHẤT 1 bản ICTC WinKit (dọn mọi bản per-user cũ 1.1.x / HKCU)
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\9ce13d4a-469b-543f-bcdc-42af8fc54c33"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\a7f3c910-4b2e-4d8a-9c11-8e5f2b6a1c30"
  RMDir /r "$LOCALAPPDATA\Programs\winkit-ktv"
  RMDir /r "$LOCALAPPDATA\Programs\ictc-winkit"
  Delete "$PROFILE\Desktop\ICTC WinKit.lnk"

  ; Đảm bảo Desktop & Start Menu Shortcut luôn trỏ đúng icon index 0 của ICTC WinKit.exe
  SetShellVarContext all
  CreateShortCut "$DESKTOP\ICTC WinKit.lnk" "$INSTDIR\ICTC WinKit.exe" "" "$INSTDIR\ICTC WinKit.exe" 0
  CreateDirectory "$SMPROGRAMS\ICTC WinKit"
  CreateShortCut "$SMPROGRAMS\ICTC WinKit\ICTC WinKit.lnk" "$INSTDIR\ICTC WinKit.exe" "" "$INSTDIR\ICTC WinKit.exe" 0
  ; Ép Windows Explorer làm mới Icon Cache ngay lập tức
  System::Call 'shell32.dll::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro customUnInstall
  SetShellVarContext all
  Delete "$DESKTOP\ICTC WinKit.lnk"
  RMDir /r "$SMPROGRAMS\ICTC WinKit"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\9ce13d4a-469b-543f-bcdc-42af8fc54c33"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\a7f3c910-4b2e-4d8a-9c11-8e5f2b6a1c30"
  System::Call 'shell32.dll::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
