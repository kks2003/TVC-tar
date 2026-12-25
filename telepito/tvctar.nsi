; A TVC-tár telepítője; a program/telepito.mjs fordítja (VERZIO, ANYAG, IKON, KI)
Unicode true
SetCompressor /SOLID lzma
SetCompressorDictSize 64
!include MUI2.nsh
!include LogicLib.nsh
!include x64.nsh
!include WinVer.nsh
!include FileFunc.nsh

!define KULCS "Software\TVC-tar"
!define TORLO "Software\Microsoft\Windows\CurrentVersion\Uninstall\TVC-tar"
Name "TVC-tár"
OutFile "${KI}"
; A program a saját mappájába ment, és a freeTVC nem tűr ékezetet az útvonalban, ezért nem a felhasználó vagy a Program Files mappája az alap.
InstallDir "C:\TVC-tar"
InstallDirRegKey HKCU "${KULCS}" "Hely"
RequestExecutionLevel user
BrandingText "TVC-tár ${VERZIO}"
VIProductVersion "${VERZIO}.0"
VIAddVersionKey /LANG=1038 "ProductName" "TVC-tár"
VIAddVersionKey /LANG=1038 "FileDescription" "TVC-tár telepítő"
VIAddVersionKey /LANG=1038 "FileVersion" "${VERZIO}"
VIAddVersionKey /LANG=1038 "ProductVersion" "${VERZIO}"
VIAddVersionKey /LANG=1038 "LegalCopyright" ""

!define MUI_ICON "${IKON}"
!define MUI_UNICON "${IKON}"
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_COMPONENTS
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE HelyEllenorzes
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\TVC-tar.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Hungarian"

; amíg valamelyik program fut, a fájlját nem lehet cserélni
!macro FUTE fajl
  ${Do}
    ClearErrors
    ${IfNot} ${FileExists} "$INSTDIR\${fajl}"
      ${ExitDo}
    ${EndIf}
    FileOpen $0 "$INSTDIR\${fajl}" a
    ${IfNot} ${Errors}
      FileClose $0
      ${ExitDo}
    ${EndIf}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Zárd be a TVC-tárat és az emulátorokat, aztán próbáld újra.$\r$\n$\r$\nEz a fájl foglalt: ${fajl}" /SD IDCANCEL IDRETRY +3
    SetErrorLevel 2
    Quit
  ${Loop}
!macroend
!macro FUTNAK
  !insertmacro FUTE "TVC-tar.exe"
  !insertmacro FUTE "emulatorok\wintvc\WinTVCx64.exe"
  !insertmacro FUTE "emulatorok\freetvc\freetvc.exe"
!macroend

Function .onInit
  ${IfNot} ${RunningX64}
  ${OrIfNot} ${AtLeastWin10}
    MessageBox MB_ICONSTOP "A TVC-tárhoz 64 bites Windows 10 vagy újabb kell." /SD IDOK
    SetErrorLevel 2
    Quit
  ${EndIf}
FunctionEnd

; $R9: üres, ha a mappa jó, különben a baj leírása
Function HelyJo
  StrCpy $R9 ""
  StrLen $1 $INSTDIR
  StrCpy $0 0
  ${While} $0 < $1
    StrCpy $2 $INSTDIR 1 $0
    System::Call '*(&w2 r2)p.r3'
    System::Call '*$3(&i2 .r4)'
    System::Free $3
    ${If} $4 > 126
      StrCpy $R9 "Az útvonalban ne legyen ékezetes betű, mert a freeTVC onnan nem indul el."
      Return
    ${EndIf}
    IntOp $0 $0 + 1
  ${EndWhile}
  StrCpy $5 0
  ${IfNot} ${FileExists} "$INSTDIR\*.*"
    StrCpy $5 1
  ${EndIf}
  ClearErrors
  CreateDirectory "$INSTDIR"
  FileOpen $0 "$INSTDIR\iras.tmp" w
  ${If} ${Errors}
    StrCpy $R9 "Ebbe a mappába nem tudok írni. Válassz másikat, például: C:\TVC-tar"
    Return
  ${EndIf}
  FileClose $0
  Delete "$INSTDIR\iras.tmp"
  ${If} $5 = 1
    RMDir "$INSTDIR"
  ${EndIf}
FunctionEnd
Function HelyEllenorzes
  Call HelyJo
  ${If} $R9 != ""
    MessageBox MB_ICONEXCLAMATION "$R9"
    Abort
  ${EndIf}
FunctionEnd

Section "TVC-tár" S1
  SectionIn RO
  Call HelyJo   ; csendes telepítésnél a mappa lapja kimarad
  ${If} $R9 != ""
    MessageBox MB_ICONSTOP "$R9" /SD IDOK
    SetErrorLevel 2
    Quit
  ${EndIf}
  !insertmacro FUTNAK
  SetOutPath "$INSTDIR"
  File /r "${ANYAG}\program\*"
  SetOverwrite off
  File /r "${ANYAG}\elso\*"
  SetOverwrite on
  ; a meglévő gyűjtemény a felhasználóé, ahhoz a frissítés nem nyúl
  ${IfNot} ${FileExists} "$INSTDIR\gyujtemeny\katalogus.json"
    SetOutPath "$INSTDIR\gyujtemeny"
    File /r "${ANYAG}\gyujtemeny\*"
    SetOutPath "$INSTDIR"
  ${EndIf}
  WriteUninstaller "$INSTDIR\eltavolitas.exe"
  CreateShortcut "$SMPROGRAMS\TVC-tár.lnk" "$INSTDIR\TVC-tar.exe"
  WriteRegStr HKCU "${KULCS}" "Hely" "$INSTDIR"
  WriteRegStr HKCU "${TORLO}" "DisplayName" "TVC-tár"
  WriteRegStr HKCU "${TORLO}" "DisplayVersion" "${VERZIO}"
  WriteRegStr HKCU "${TORLO}" "DisplayIcon" "$INSTDIR\TVC-tar.exe"
  WriteRegStr HKCU "${TORLO}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${TORLO}" "UninstallString" '"$INSTDIR\eltavolitas.exe"'
  WriteRegStr HKCU "${TORLO}" "QuietUninstallString" '"$INSTDIR\eltavolitas.exe" /S'
  WriteRegDWORD HKCU "${TORLO}" "NoModify" 1
  WriteRegDWORD HKCU "${TORLO}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${TORLO}" "EstimatedSize" "$0"
SectionEnd
Section "Parancsikon az asztalon" S2
  CreateShortcut "$DESKTOP\TVC-tár.lnk" "$INSTDIR\TVC-tar.exe"
SectionEnd
!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${S1} "A program, a három emulátor és a teljes gyűjtemény. Ha már van gyűjteményed, az megmarad."
  !insertmacro MUI_DESCRIPTION_TEXT ${S2} "Ikon az asztalra."
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Section "Uninstall"
  !insertmacro FUTNAK
  !include "${ANYAG}\torles.nsh"
  Delete "$INSTDIR\eltavolitas.exe"
  Delete "$SMPROGRAMS\TVC-tár.lnk"
  Delete "$DESKTOP\TVC-tár.lnk"
  DeleteRegKey HKCU "${TORLO}"
  DeleteRegKey HKCU "${KULCS}"
  MessageBox MB_YESNO|MB_DEFBUTTON2|MB_ICONQUESTION "Törlöd a gyűjteményedet és a játékokban lemezre mentett állásokat is?$\r$\n$\r$\nNem esetén itt maradnak: $INSTDIR" /SD IDNO IDNO vege
    RMDir /r "$INSTDIR\gyujtemeny"
    RMDir /r "$INSTDIR\programok"
    RMDir /r "$INSTDIR\upload"
    RMDir /r "$APPDATA\TVC-tár"
  vege:
  RMDir "$INSTDIR"
SectionEnd
