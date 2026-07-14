; 桂收 · 芒果专用版 Inno Setup
#define MyAppName "桂收芒果"
#define MyAppNameFull "桂收 · 芒果专用版"
#define MyAppVersion "0.1.0"
#define MyAppPublisher "AgriSage"
#define MyAppExeName "桂收芒果.exe"

[Setup]
AppId={{A8F3C2E1-9B4D-4F6A-8E2C-1D0B7A5F3E9C}
AppName={#MyAppNameFull}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={localappdata}\Programs\AgriSage-Mango
DefaultGroupName={#MyAppNameFull}
DisableProgramGroupPage=yes
OutputDir=..\release
OutputBaseFilename=桂收芒果专用版_Setup_x64
SetupIconFile=app.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
CloseApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop icon"; GroupDescription: "Additional icons:"

[Files]
Source: "..\release\AgriSage-Mango-portable\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#MyAppNameFull}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\{#MyAppExeName}"
Name: "{group}\Uninstall {#MyAppNameFull}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppNameFull}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Launch {#MyAppNameFull}"; Flags: nowait postinstall skipifsilent
