; Lahy Qalam — Windows installer (per-user, no admin rights needed)
; (c) 2026 Lahy Space
Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
RequestExecutionLevel user

!include "MUI2.nsh"
!include "FileFunc.nsh"

!define APPNAME "Lahy Qalam"
!define APPKEY "LahyQalam"
!define PUBLISHER "Lahy Space"

Name "${APPNAME}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\${APPKEY}"
InstallDirRegKey HKCU "Software\${APPKEY}" "InstallDir"
BrandingText "Lahy Space · lahygroup.com"
VIProductVersion "${VER}.0"
VIAddVersionKey /LANG=1033 "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=1033 "CompanyName" "${PUBLISHER}"
VIAddVersionKey /LANG=1033 "FileDescription" "${APPNAME} Setup"
VIAddVersionKey /LANG=1033 "FileVersion" "${VER}"
VIAddVersionKey /LANG=1033 "ProductVersion" "${VER}"
VIAddVersionKey /LANG=1033 "LegalCopyright" "(c) 2026 Lahy Space"

!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "$(WelcomeTitle)"
!define MUI_WELCOMEPAGE_TEXT "$(WelcomeText)"
!define MUI_FINISHPAGE_RUN "$INSTDIR\LahyQalam.exe"
!define MUI_FINISHPAGE_RUN_TEXT "$(RunText)"
!define MUI_FINISHPAGE_LINK "lahygroup.com"
!define MUI_FINISHPAGE_LINK_LOCATION "https://lahygroup.com"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Arabic"

LangString WelcomeTitle ${LANG_ENGLISH} "Lahy Qalam ${VER} — قەڵەمی لاهی"
LangString WelcomeTitle ${LANG_ARABIC} "قەڵەمی لاهی — Lahy Qalam ${VER}"
LangString WelcomeText ${LANG_ENGLISH} "Calligraphy and logo maker by Lahy Space.$\r$\n$\r$\nبەرنامەی خەتاتی و دروستکردنی لۆگۆ لە لاهی سپەیس.$\r$\n$\r$\nClick Next to continue."
LangString WelcomeText ${LANG_ARABIC} "بەرنامەی خەتاتی و دروستکردنی لۆگۆ لە لاهی سپەیس.$\r$\n$\r$\nCalligraphy and logo maker by Lahy Space.$\r$\n$\r$\nاضغط التالي للمتابعة."
LangString RunText ${LANG_ENGLISH} "Open Lahy Qalam now"
LangString RunText ${LANG_ARABIC} "کردنەوەی قەڵەمی لاهی"
LangString DeskSc ${LANG_ENGLISH} "Lahy Qalam"
LangString DeskSc ${LANG_ARABIC} "Lahy Qalam"

Function .onInit
  !insertmacro MUI_LANGDLL_DISPLAY
FunctionEnd

Section "Install"
  SetOutPath "$INSTDIR"
  ; close a running copy so files can be replaced
  nsExec::Exec 'taskkill /IM LahyQalam.exe /F'
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortCut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\LahyQalam.exe" "" "$INSTDIR\lahy.ico"
  CreateShortCut "$SMPROGRAMS\${APPNAME}\Uninstall ${APPNAME}.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortCut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\LahyQalam.exe" "" "$INSTDIR\lahy.ico"

  ; .lahy project files open with the app
  WriteRegStr HKCU "Software\Classes\.lahy" "" "LahyQalam.Project"
  WriteRegStr HKCU "Software\Classes\LahyQalam.Project" "" "Lahy Qalam project"
  WriteRegStr HKCU "Software\Classes\LahyQalam.Project\DefaultIcon" "" "$INSTDIR\lahy.ico"
  WriteRegStr HKCU "Software\Classes\LahyQalam.Project\shell\open\command" "" '"$INSTDIR\LahyQalam.exe" "%1"'
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'

  WriteRegStr HKCU "Software\${APPKEY}" "InstallDir" "$INSTDIR"
  !define UK "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPKEY}"
  WriteRegStr HKCU "${UK}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UK}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${UK}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKCU "${UK}" "URLInfoAbout" "https://lahygroup.com"
  WriteRegStr HKCU "${UK}" "DisplayIcon" "$INSTDIR\lahy.ico"
  WriteRegStr HKCU "${UK}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UK}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UK}" "NoModify" 1
  WriteRegDWORD HKCU "${UK}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${UK}" "EstimatedSize" $0
SectionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
FunctionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM LahyQalam.exe /F'
  RMDir /r "$INSTDIR"
  Delete "$DESKTOP\${APPNAME}.lnk"
  RMDir /r "$SMPROGRAMS\${APPNAME}"
  DeleteRegKey HKCU "Software\Classes\LahyQalam.Project"
  DeleteRegValue HKCU "Software\Classes\.lahy" ""
  DeleteRegKey /ifempty HKCU "Software\Classes\.lahy"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPKEY}"
  DeleteRegKey HKCU "Software\${APPKEY}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
