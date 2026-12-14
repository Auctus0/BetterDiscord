import {app, BrowserWindow, nativeImage} from "electron";
import {execFile} from "child_process";
import fs from "fs";
import path from "path";
import {ICON_PALETTES, renderAppIconBuffer, renderAppIconIco, type AppIconPreset} from "./appiconRenderer";

export {ICON_PALETTES, renderAppIconBuffer, renderAppIconIco, type AppIconPreset};

function getIconFilePath(preset: Exclude<AppIconPreset, "default">): string {
    const dir = path.join(app.getPath("userData"), "bd-icons");
    fs.mkdirSync(dir, {recursive: true});
    const icoPath = path.join(dir, `${preset}.ico`);
    fs.writeFileSync(icoPath, renderAppIconIco(preset, 64));
    return icoPath;
}

function updateWindowsShortcuts(icoPath: string | null) {
    if (process.platform !== "win32") return;
    const escapedIco = icoPath ? icoPath.replace(/'/g, "''") : "";
    const script = `
$ErrorActionPreference = 'SilentlyContinue'
$wsh = New-Object -ComObject WScript.Shell
$candidates = @(
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Discord.lnk'),
  (Join-Path ([Environment]::GetFolderPath('CommonDesktopDirectory')) 'Discord.lnk'),
  (Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\Discord Inc\\Discord.lnk'),
  (Join-Path $env:APPDATA 'Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar\\Discord.lnk')
)
foreach ($lnk in $candidates) {
  if (Test-Path $lnk) {
    $sc = $wsh.CreateShortcut($lnk)
    ${
        icoPath
            ? `$sc.IconLocation = '${escapedIco},0'`
            : `$ico = Join-Path $env:LOCALAPPDATA 'Discord\\app.ico'; $sc.IconLocation = "$ico,0"`
    }
    $sc.Save()
  }
}
ie4uinit.exe -show
`.trim();

    const encoded = Buffer.from(script, "utf16le").toString("base64");
    execFile("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded], () => {
        // Best-effort shortcut & taskbar cache refresh
    });
}

export function applyAppIcon(window: BrowserWindow | null | undefined, preset?: string) {
    if (!window || window.isDestroyed()) return;

    if (!preset || preset === "default" || !(preset in ICON_PALETTES)) {
        if (process.platform === "darwin") {
            app.dock?.setIcon(null as unknown as Electron.NativeImage);
        }
        else if (process.platform === "win32") {
            updateWindowsShortcuts(null);
            try {
                const exeIcon = nativeImage.createFromPath(process.execPath);
                if (!exeIcon.isEmpty()) window.setIcon(exeIcon);
            }
            catch {
                // Ignore if executable icon cannot be read
            }
        }
        return;
    }

    const validPreset = preset as Exclude<AppIconPreset, "default">;
    const icoPath = getIconFilePath(validPreset);

    if (process.platform === "win32") {
        window.setIcon(icoPath);
        updateWindowsShortcuts(icoPath);
        return;
    }

    const icon = nativeImage.createFromPath(icoPath);
    if (!icon.isEmpty()) {
        window.setIcon(icon);
        if (process.platform === "darwin") {
            app.dock?.setIcon(icon);
        }
    }
}
