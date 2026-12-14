import {app, BrowserWindow, nativeImage, type NativeImage, type Tray} from "electron";
import fs from "fs";
import path from "path";
import {wrapPngInIco} from "./ico";

export interface CustomAppIconPayload {
    filePath?: string;
    round?: boolean;
}

type GuardedWindow = BrowserWindow & {__bdOriginalSetIcon?: BrowserWindow["setIcon"];};
type GuardedTray = Tray & {__bdOriginalSetImage?: Tray["setImage"]; __bdDefaultImage?: NativeImage | string;};

const trackedTrays = new Set<GuardedTray>();
let activeCustomIcon: NativeImage | null = null;

export function hasCustomAppIcon(): boolean {
    return activeCustomIcon !== null;
}

function getIconsDir(): string {
    const dir = path.join(app.getPath("userData"), "bd-icons");
    fs.mkdirSync(dir, {recursive: true});
    return dir;
}

export function getStartupIconPath(customPath?: string): string | null {
    if (!customPath) return null;
    try {
        const icoPath = path.join(getIconsDir(), "custom.ico");
        return fs.existsSync(icoPath) ? icoPath : null;
    }
    catch {
        return null;
    }
}

export function getCustomAppIconPreview(): string | null {
    try {
        const pngPath = path.join(getIconsDir(), "custom.png");
        if (!fs.existsSync(pngPath)) return null;
        const base64 = fs.readFileSync(pngPath).toString("base64");
        return `data:image/png;base64,${base64}`;
    }
    catch {
        return null;
    }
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

function resolveCustomIcon(filePath: string, round: boolean): {image: NativeImage; icoPath: string;} | null {
    try {
        const dir = getIconsDir();
        const customPngPath = path.join(dir, "custom.png");
        const customIcoPath = path.join(dir, "custom.ico");

        if (fs.existsSync(filePath)) {
            const loaded = nativeImage.createFromPath(filePath);
            if (!loaded.isEmpty()) {
                const processed = round ? maskImageToCircle(loaded, 256) : loaded.resize({width: 256, height: 256});
                const pngBuf = processed.toPNG();
                fs.writeFileSync(customPngPath, pngBuf);
                fs.writeFileSync(customIcoPath, wrapPngInIco(pngBuf, 256));
                return {image: processed, icoPath: customIcoPath};
            }
        }

        if (fs.existsSync(customPngPath) && fs.existsSync(customIcoPath)) {
            const loaded = nativeImage.createFromPath(customPngPath);
            if (!loaded.isEmpty()) return {image: loaded, icoPath: customIcoPath};
        }
        return null;
    }
    catch {
        return null;
    }
}

export function applyCustomAppIcon(window: BrowserWindow | null | undefined, payload?: CustomAppIconPayload): string | null {
    const filePath = payload?.filePath?.trim();
    const round = payload?.round ?? true;

    if (!filePath) {
        activeCustomIcon = null;

        try {
            const dir = getIconsDir();
            const customPngPath = path.join(dir, "custom.png");
            const customIcoPath = path.join(dir, "custom.ico");
            if (fs.existsSync(customPngPath)) fs.unlinkSync(customPngPath);
            if (fs.existsSync(customIcoPath)) fs.unlinkSync(customIcoPath);
        }
        catch {
            // Ignore cleanup errors
        }

        if (process.platform === "darwin") {
            try {
                app.dock?.setIcon(nativeImage.createEmpty());
            }
            catch {
                // Ignore dock reset errors
            }
        }
        else if (process.platform === "win32") {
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
        return null;
    }

    const resolved = resolveCustomIcon(filePath, round);
    if (!resolved) return null;

    activeCustomIcon = resolved.image;

    const targetWindows = window && !window.isDestroyed()
        ? [window]
        : BrowserWindow.getAllWindows();

    for (const win of targetWindows) {
        if (process.platform === "win32") {
            setWindowIconDirect(win, resolved.icoPath);
            try {
                win.setAppDetails({
                    appId: "com.squirrel.Discord.Discord.bd.custom",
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

    return getCustomAppIconPreview();
}
