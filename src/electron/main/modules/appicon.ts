import {app, BrowserWindow, nativeImage, type NativeImage, type Tray} from "electron";
import {execFile} from "child_process";
import fs from "fs";
import path from "path";
import {getAppIconOption} from "@common/constants/appicons";
import {wrapPngInIco} from "./appiconRenderer";

export {wrapPngInIco};

export interface AppIconPayload {
    preset: string;
    iconUrl?: string;
    customPath?: string;
}

type GuardedWindow = BrowserWindow & {__bdOriginalSetIcon?: BrowserWindow["setIcon"];};
type GuardedTray = Tray & {__bdOriginalSetImage?: Tray["setImage"]; __bdDefaultImage?: NativeImage | string;};

const trackedTrays = new Set<GuardedTray>();
let activeCustomIcon: NativeImage | null = null;
let activeIcoPath: string | null = null;

export function hasCustomAppIcon(): boolean {
    return activeCustomIcon !== null;
}

function sanitizeId(id: string): string {
    return id.replace(/[^a-z0-9_-]/gi, "-").toLowerCase() || "custom";
}

function getIconsDir(): string {
    const dir = path.join(app.getPath("userData"), "bd-icons");
    fs.mkdirSync(dir, {recursive: true});
    return dir;
}

export function getStartupIconPath(preset?: string): string | null {
    if (!preset || preset === "default") return null;
    try {
        const dir = getIconsDir();
        const fileName = preset === "custom" ? "custom.ico" : `${sanitizeId(preset)}.ico`;
        const icoPath = path.join(dir, fileName);
        return fs.existsSync(icoPath) ? icoPath : null;
    }
    catch {
        return null;
    }
}

function setWindowIconDirect(win: BrowserWindow, icon: NativeImage | string) {
    if (win.isDestroyed()) return;
    const guarded = win as GuardedWindow;
    try {
        if (guarded.__bdOriginalSetIcon) {
            guarded.__bdOriginalSetIcon(icon);
        }
        else {
            win.setIcon(icon);
        }
    }
    catch {
        // Ignore transient Electron icon errors
    }
}

function setTrayIconDirect(tray: GuardedTray, icon: NativeImage | string) {
    if (tray.isDestroyed()) {
        trackedTrays.delete(tray);
        return;
    }
    try {
        if (tray.__bdOriginalSetImage) {
            tray.__bdOriginalSetImage(icon);
        }
        else {
            tray.setImage(icon);
        }
    }
    catch {
        // Ignore transient Tray errors
    }
}

export function registerTray(tray: GuardedTray, initialImage?: NativeImage | string) {
    trackedTrays.add(tray);
    if (initialImage) tray.__bdDefaultImage = initialImage;
    if (activeCustomIcon) {
        const trayIcon = activeCustomIcon.resize({width: 32, height: 32});
        setTrayIconDirect(tray, trayIcon);
    }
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

function maskImageToCircle(image: NativeImage, size = 256): NativeImage {
    const resized = image.resize({width: size, height: size});
    const bitmap = Buffer.from(resized.toBitmap());
    const half = size / 2;
    const radius = half - 2;

    for (let y = 0; y < size; y++) {
        const dy = y + 0.5 - half;
        for (let x = 0; x < size; x++) {
            const dx = x + 0.5 - half;
            const dist = Math.hypot(dx, dy);
            const alphaScale = Math.max(0, Math.min(1, radius + 0.75 - dist));
            if (alphaScale < 1) {
                const idx = (y * size + x) * 4;
                bitmap[idx] = Math.round(bitmap[idx] * alphaScale);
                bitmap[idx + 1] = Math.round(bitmap[idx + 1] * alphaScale);
                bitmap[idx + 2] = Math.round(bitmap[idx + 2] * alphaScale);
                bitmap[idx + 3] = Math.round(bitmap[idx + 3] * alphaScale);
            }
        }
    }

    return nativeImage.createFromBitmap(bitmap, {width: size, height: size});
}

async function resolveIconAssets(payload: AppIconPayload): Promise<{image: NativeImage; icoPath: string;} | null> {
    const {preset, iconUrl, customPath} = payload;
    try {
        const dir = getIconsDir();

        // 1. Custom user-selected image file (.png / .ico / .jpg / .webp)
        if (preset === "custom") {
            const customPngPath = path.join(dir, "custom.png");
            const customIcoPath = path.join(dir, "custom.ico");

            if (customPath && fs.existsSync(customPath)) {
                const loaded = nativeImage.createFromPath(customPath);
                if (!loaded.isEmpty()) {
                    const rounded = maskImageToCircle(loaded, 256);
                    const pngBuf = rounded.toPNG();
                    fs.writeFileSync(customPngPath, pngBuf);
                    fs.writeFileSync(customIcoPath, wrapPngInIco(pngBuf, 256));
                    return {image: rounded, icoPath: customIcoPath};
                }
            }

            if (fs.existsSync(customPngPath) && fs.existsSync(customIcoPath)) {
                const loaded = nativeImage.createFromPath(customPngPath);
                if (!loaded.isEmpty()) return {image: loaded, icoPath: customIcoPath};
            }
            return null;
        }

        const safeId = sanitizeId(preset);
        const pngPath = path.join(dir, `${safeId}.png`);
        const icoPath = path.join(dir, `${safeId}.ico`);

        // 2. Return cached HD PNG + ICO if already downloaded
        if (fs.existsSync(pngPath) && fs.existsSync(icoPath)) {
            const image = nativeImage.createFromPath(pngPath);
            if (!image.isEmpty()) return {image, icoPath};
        }

        // 3. Download real Nitro HD icon from GitHub CDN
        const resolvedUrl = iconUrl || getAppIconOption(preset)?.url;
        if (!resolvedUrl) return null;

        const response = await fetch(resolvedUrl);
        if (!response.ok) return null;
        const rawBuf = Buffer.from(await response.arrayBuffer());
        const loaded = nativeImage.createFromBuffer(rawBuf);
        if (loaded.isEmpty()) return null;

        const rounded = maskImageToCircle(loaded, 256);
        const pngBuf = rounded.toPNG();
        fs.writeFileSync(pngPath, pngBuf);
        fs.writeFileSync(icoPath, wrapPngInIco(pngBuf, 256));
        return {image: rounded, icoPath};
    }
    catch {
        return null;
    }
}

export async function applyAppIcon(
    window: BrowserWindow | null | undefined,
    input?: string | AppIconPayload,
    options: {updateShortcuts?: boolean;} = {}
) {
    const payload: AppIconPayload = typeof input === "string" ? {preset: input} : (input ?? {preset: "default"});
    const {updateShortcuts = true} = options;

    if (!payload.preset || payload.preset === "default") {
        activeCustomIcon = null;
        activeIcoPath = null;

        if (process.platform === "darwin") {
            try {
                app.dock?.setIcon(nativeImage.createEmpty());
            }
            catch {
                // Ignore dock reset errors
            }
        }
        else if (process.platform === "win32") {
            if (updateShortcuts) updateWindowsShortcuts(null);
            const appIco = path.join(process.env.LOCALAPPDATA || "", "Discord", "app.ico");
            const defaultIconPath = fs.existsSync(appIco) ? appIco : process.execPath;
            for (const win of BrowserWindow.getAllWindows()) {
                setWindowIconDirect(win, defaultIconPath);
                try {
                    win.setAppDetails({
                        appId: "com.squirrel.Discord.Discord",
                        appIconPath: defaultIconPath,
                        appIconIndex: 0,
                        relaunchCommand: `"${process.execPath}"`,
                        relaunchDisplayName: "Discord"
                    });
                }
                catch {
                    // Ignore setAppDetails errors
                }
            }
        }

        for (const tray of trackedTrays) {
            if (tray.__bdDefaultImage) {
                setTrayIconDirect(tray, tray.__bdDefaultImage);
            }
        }
        return;
    }

    const resolved = await resolveIconAssets(payload);
    if (!resolved) return;

    activeCustomIcon = resolved.image;
    activeIcoPath = resolved.icoPath;

    const targetWindows = window && !window.isDestroyed()
        ? [window]
        : BrowserWindow.getAllWindows();

    for (const win of targetWindows) {
        if (process.platform === "win32") {
            setWindowIconDirect(win, resolved.icoPath);
            try {
                win.setAppDetails({
                    appId: `com.squirrel.Discord.Discord.bd.${sanitizeId(payload.preset)}`,
                    appIconPath: resolved.icoPath,
                    appIconIndex: 0,
                    relaunchCommand: `"${process.execPath}"`,
                    relaunchDisplayName: "Discord"
                });
            }
            catch {
                // Ignore setAppDetails errors
            }
        }
        else {
            setWindowIconDirect(win, resolved.image);
        }
    }

    const trayIcon = resolved.image.resize({width: 32, height: 32});
    for (const tray of trackedTrays) {
        setTrayIconDirect(tray, trayIcon);
    }

    if (process.platform === "darwin") {
        app.dock?.setIcon(resolved.image);
    }
    else if (process.platform === "win32" && updateShortcuts && activeIcoPath) {
        updateWindowsShortcuts(activeIcoPath);
    }
}
