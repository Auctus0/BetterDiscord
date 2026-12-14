import Builtin from "@structs/builtin";

import IPC from "@modules/ipc";
import settings from "@stores/settings";
import type {BrowserWindow} from "electron";
import Modals from "@ui/modals";
import {t} from "@common/i18n";
import {APP_ICON_OPTIONS, buildDiscordIconSvg, type AppIconPreset} from "@common/constants/appicons";

async function renderPresetToPngBase64(preset: Exclude<AppIconPreset, "default" | "custom">): Promise<string | undefined> {
    try {
        const svg = buildDiscordIconSvg(preset);
        const blob = new Blob([svg], {type: "image/svg+xml;charset=utf-8"});
        const url = URL.createObjectURL(blob);
        try {
            const img = await new Promise<HTMLImageElement>((resolve, reject) => {
                const el = new Image();
                el.onload = () => resolve(el);
                el.onerror = reject;
                el.src = url;
            });
            const canvas = document.createElement("canvas");
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext("2d");
            if (!ctx) return undefined;
            ctx.drawImage(img, 0, 0, 256, 256);
            const dataUrl = canvas.toDataURL("image/png");
            return dataUrl.replace(/^data:image\/png;base64,/, "");
        }
        finally {
            URL.revokeObjectURL(url);
        }
    }
    catch {
        return undefined;
    }
}

function applyInAppHomeIcon(preset: string) {
    const styleId = "bd-custom-app-icon-style";
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    const option = APP_ICON_OPTIONS.find(o => o.id === preset);
    if (!option) {
        styleEl?.remove();
        return;
    }
    if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.id = styleId;
        document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
        [data-list-item-id="guildsnav___home"] .wrapper__6e9f8,
        [data-list-item-id="guildsnav___home"] .childWrapper__6e9f8 {
            background: linear-gradient(135deg, ${option.colors[0]}, ${option.colors[1]}) !important;
            color: ${option.glyphColor} !important;
        }
    `;
}

async function syncAppIcon(preset: string) {
    applyInAppHomeIcon(preset);
    if (preset === "default") {
        await IPC.setAppIcon({preset: "default"});
        return;
    }
    if (preset === "custom") {
        const customPath = settings.get<string>("settings", "window", "customAppIconPath") || "";
        await IPC.setAppIcon({preset: "custom", customPath});
        return;
    }
    const option = APP_ICON_OPTIONS.find(o => o.id === preset);
    if (!option) return;
    const pngBase64 = await renderPresetToPngBase64(option.id);
    await IPC.setAppIcon({preset: option.id, pngBase64});
}

export default new class ExtraWindowHandlers extends Builtin {
    get name() {return "ExtraWindowHandlers";}
    get category() {return "window";}

    async initialize() {
        const on = <T>(key: string, cb: (value: T) => void) => settings.on<T>(this.collection, this.category, key, cb);

        const initialIcon = settings.get<string>(this.collection, this.category, "appIcon") || "default";
        if (initialIcon !== "default") {
            void syncAppIcon(initialIcon);
        }

        on<Parameters<BrowserWindow["setVibrancy"]>[0] | "none">("vibrancy", (value) => IPC.setVibrancy(value));
        on<Parameters<BrowserWindow["setBackgroundMaterial"]>[0]>("backgroundMaterial", (value) => IPC.setBackgroundMaterial(value));
        on<string>("appIcon", (value) => {
            void syncAppIcon(value);
        });
        on<string>("customAppIconPath", () => {
            if (settings.get<string>(this.collection, this.category, "appIcon") === "custom") {
                void syncAppIcon("custom");
            }
        });
        on("visualEffectState", () => this.showModal());
        on("acceptFirstMouse", () => this.showModal());
        on("roundedCorners", () => this.showModal());
    }

    showModal() {
        Modals.showConfirmationModal(t("Modals.additionalInfo"), t("Modals.restartPrompt"), {
            confirmText: t("Modals.restartNow"),
            cancelText: t("Modals.restartLater"),
            danger: true,
            onConfirm: () => IPC.relaunch()
        });
    }
};
