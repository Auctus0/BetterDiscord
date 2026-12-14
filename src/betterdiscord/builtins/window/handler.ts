import React from "react";
import Builtin from "@structs/builtin";

import IPC from "@modules/ipc";
import settings from "@stores/settings";
import type {BrowserWindow} from "electron";
import Modals from "@ui/modals";
import {t} from "@common/i18n";
import {getAppIconOption} from "@common/constants/appicons";
import AppIconsPanel from "@ui/settings/appiconspanel";
import {ImageIcon} from "lucide-react";

function applyInAppHomeIcon(preset: string) {
    const styleId = "bd-custom-app-icon-style";
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    const option = getAppIconOption(preset);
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
            background: url("${option.url}") center/cover no-repeat !important;
        }
        [data-list-item-id="guildsnav___home"] svg {
            opacity: 0 !important;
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
    const option = getAppIconOption(preset);
    if (!option) return;
    await IPC.setAppIcon({preset: option.id, iconUrl: option.url});
}

export default new class ExtraWindowHandlers extends Builtin {
    get name() {return "ExtraWindowHandlers";}
    get category() {return "window";}

    async initialize() {
        const on = <T>(key: string, cb: (value: T) => void) => settings.on<T>(this.collection, this.category, key, cb);

        settings.registerPanel("appicons", t("Panels.appicons") || "App Icons", {
            order: 5,
            icon: ImageIcon,
            element: () => React.createElement(AppIconsPanel)
        });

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
