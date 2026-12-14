import {app, BrowserWindow, nativeImage} from "electron";
import fs from "fs";
import path from "path";
import {ICON_PALETTES, renderAppIconBuffer, renderAppIconIco, type AppIconPreset} from "./appiconRenderer";

export {ICON_PALETTES, renderAppIconBuffer, renderAppIconIco, type AppIconPreset};

function getIconFilePath(preset: Exclude<AppIconPreset, "default">): string {
    const dir = path.join(app.getPath("userData"), "bd-icons");
    fs.mkdirSync(dir, {recursive: true});
    const icoPath = path.join(dir, `${preset}.ico`);
    if (!fs.existsSync(icoPath)) {
        fs.writeFileSync(icoPath, renderAppIconIco(preset, 64));
    }
    return icoPath;
}

export function applyAppIcon(window: BrowserWindow | null | undefined, preset?: string) {
    if (!window || window.isDestroyed()) return;

    if (!preset || preset === "default" || !(preset in ICON_PALETTES)) {
        if (process.platform === "darwin") {
            app.dock?.setIcon(null as unknown as Electron.NativeImage);
        }
        else if (process.platform === "win32") {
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
        // Passing the .ico file path directly ensures Windows LoadImageW sets both ICON_SMALL and ICON_BIG
        window.setIcon(icoPath);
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
