; Installer script. scripts/build.mjs supplies VERSION, OUT, ICON, FILES and REMOVE.
Unicode true
!include MUI2.nsh
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\GuildSwarmAI-PC"
Name "GuildSwarmAI"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\GuildSwarmAI"
SetCompressor /SOLID lzma
SetCompressorDictSize 64
VIProductVersion "${VERSION}.0"
VIAddVersionKey ProductName "GuildSwarmAI"
VIAddVersionKey FileDescription "GuildSwarmAI (unofficial PC build) setup"
VIAddVersionKey FileVersion "${VERSION}"
VIAddVersionKey LegalCopyright "MIT licence. See LICENSE."
!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\GuildSwarmAI.exe"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!macro CheckOpen
  retry:
  IfFileExists "$INSTDIR\GuildSwarmAI.exe" 0 ready
  ClearErrors
  FileOpen $0 "$INSTDIR\GuildSwarmAI.exe" a
  IfErrors 0 closed
    MessageBox MB_RETRYCANCEL "Close GuildSwarmAI, then choose Retry." IDRETRY retry
    Abort
  closed:
  FileClose $0
  ready:
!macroend
Section
  !insertmacro CheckOpen
  SetOutPath "$INSTDIR"
  File /r "${FILES}"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$DESKTOP\GuildSwarmAI.lnk" "$INSTDIR\GuildSwarmAI.exe"
  CreateShortCut "$SMPROGRAMS\GuildSwarmAI.lnk" "$INSTDIR\GuildSwarmAI.exe"
  WriteRegStr HKCU "${KEY}" DisplayName "GuildSwarmAI (PC build)"
  WriteRegStr HKCU "${KEY}" DisplayVersion "${VERSION}"
  WriteRegStr HKCU "${KEY}" DisplayIcon "$INSTDIR\GuildSwarmAI.exe"
  WriteRegStr HKCU "${KEY}" UninstallString '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" NoModify 1
  WriteRegDWORD HKCU "${KEY}" NoRepair 1
SectionEnd
Section Uninstall
  !insertmacro CheckOpen
  ; Listed one by one, so files that are not ours are never removed.
  !include "${REMOVE}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\GuildSwarmAI.lnk"
  Delete "$SMPROGRAMS\GuildSwarmAI.lnk"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
