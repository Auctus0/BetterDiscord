import {app, nativeImage, type BrowserWindow} from "electron";
import {ICON_PALETTES, renderAppIconBuffer, type AppIconPreset} from "./appiconRenderer";

export {ICON_PALETTES, renderAppIconBuffer, type AppIconPreset};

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

    const buffer = renderAppIconBuffer(preset as Exclude<AppIconPreset, "default">, 64);
    const icon = nativeImage.createFromBuffer(buffer, {width: 64, height: 64});
    window.setIcon(icon);

    if (process.platform === "darwin") {
        app.dock?.setIcon(icon);
    }
}
