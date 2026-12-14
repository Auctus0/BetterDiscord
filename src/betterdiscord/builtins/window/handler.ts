import Builtin from "@structs/builtin";

import IPC from "@modules/ipc";
import settings from "@stores/settings";
import type {BrowserWindow} from "electron";
import Modals from "@ui/modals";
import {t} from "@common/i18n";

const HOME_ICON_GRADIENTS: Record<string, [string, string]> = {
    hologram: ["#5865f2", "#ec4899"],
    midnight: ["#0f172a", "#312e81"],
    sakura: ["#be185d", "#f472b6"],
    cyber: ["#0891b2", "#7c3aed"],
    emerald: ["#064e3b", "#10b981"],
    crimson: ["#7f1d1d", "#ef4444"],
};

function applyInAppHomeIcon(preset: string) {
    const styleId = "bd-custom-app-icon-style";
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    const colors = HOME_ICON_GRADIENTS[preset];
    if (!colors) {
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
            background: linear-gradient(135deg, ${colors[0]}, ${colors[1]}) !important;
            color: #ffffff !important;
        }
    `;
}

export default new class ExtraWindowHandlers extends Builtin {
    get name() {return "ExtraWindowHandlers";}
    get category() {return "window";}

    async initialize() {
        const on = <T>(key: string, cb: (value: T) => void) => settings.on<T>(this.collection, this.category, key, cb);

        applyInAppHomeIcon(settings.get<string>(this.collection, this.category, "appIcon") || "default");

        on<Parameters<BrowserWindow["setVibrancy"]>[0] | "none">("vibrancy", (value) => IPC.setVibrancy(value));
        on<Parameters<BrowserWindow["setBackgroundMaterial"]>[0]>("backgroundMaterial", (value) => IPC.setBackgroundMaterial(value));
        on<string>("appIcon", (value) => {
            IPC.setAppIcon(value);
            applyInAppHomeIcon(value);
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