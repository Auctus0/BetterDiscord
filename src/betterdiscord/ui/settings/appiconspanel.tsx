import React, {useCallback, useContext} from "react";
import {t} from "@common/i18n";
import SettingsStore from "@stores/settings";
import {useStateFromStores} from "@ui/hooks";
import SettingsTitle from "@ui/settings/title";
import {SettingsTitleContext} from "@ui/settings";
import AppIconPicker from "@ui/settings/components/appicon";

export default function AppIconsPanel() {
    const setTitle = useContext(SettingsTitleContext);
    const currentIcon = useStateFromStores(SettingsStore, () => SettingsStore.get<string>("settings", "window", "appIcon") || "default");

    const handleChange = useCallback((value: string) => {
        SettingsStore.set("settings", "window", "appIcon", value);
    }, []);

    return (
        <>
            {setTitle(<SettingsTitle text={t("Panels.appicons") || "App Icons"} />)}
            <div style={{display: "flex", flexDirection: "column", gap: "12px"}}>
                <p style={{margin: 0, color: "var(--text-muted, #949ba4)", fontSize: "14px"}}>
                    {t("Collections.settings.window.appIcon.note") || "Customize the Discord window and taskbar icon"}
                </p>
                <AppIconPicker value={currentIcon} onChange={handleChange} />
            </div>
        </>
    );
}
