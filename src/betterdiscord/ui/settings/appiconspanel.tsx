import React, {useCallback, useContext, useEffect, useState} from "react";
import {ImageIcon} from "lucide-react";
import {t} from "@common/i18n";
import IPC from "@modules/ipc";
import SettingsStore from "@stores/settings";
import {useStateFromStores} from "@ui/hooks";
import {SettingsTitleContext} from "@ui/settings";
import SettingsTitle from "@ui/settings/title";
import Button from "@ui/base/button";
import Switch from "@ui/settings/components/switch";
import Item from "@ui/settings/components/item";

export default function AppIconsPanel() {
    const setTitle = useContext(SettingsTitleContext);
    const customPath = useStateFromStores(SettingsStore, () => SettingsStore.get<string>("settings", "window", "customAppIconPath") || "");
    const roundMask = useStateFromStores(SettingsStore, () => Boolean(SettingsStore.get<boolean>("settings", "window", "customAppIconRound") ?? true));
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!customPath) return;
        let active = true;
        IPC.getAppIconPreview().then(url => {
            if (active) setPreviewUrl(url);
        });
        return () => {active = false;};
    }, [customPath, roundMask]);

    const displayedPreview = customPath ? previewUrl : null;

    const handleSelectFile = useCallback(async () => {
        const result = await IPC.openDialog({
            mode: "open",
            openFile: true,
            openDirectory: false,
            title: t("AppIcons.selectTitle") || "Select Custom App Icon",
            filters: [{name: "Images & Icons", extensions: ["png", "ico", "jpg", "jpeg", "webp"]}]
        });
        const filePath = result?.filePaths?.[0];
        if (!filePath || result?.canceled) return;

        SettingsStore.set("settings", "window", "customAppIconPath", filePath);
        const updatedPreview = await IPC.setAppIcon({filePath, round: roundMask});
        setPreviewUrl(updatedPreview);
    }, [roundMask]);

    const handleToggleRound = useCallback(async (checked: boolean) => {
        SettingsStore.set("settings", "window", "customAppIconRound", checked);
        if (customPath) {
            const updatedPreview = await IPC.setAppIcon({filePath: customPath, round: checked});
            setPreviewUrl(updatedPreview);
        }
    }, [customPath]);

    const handleReset = useCallback(async () => {
        SettingsStore.set("settings", "window", "customAppIconPath", "");
        await IPC.setAppIcon({filePath: ""});
        setPreviewUrl(null);
    }, []);

    return (
        <>
            {setTitle(<SettingsTitle text={t("Panels.appicons") || "App Icons"} />)}
            <div className="bd-app-icon-panel">
                <p className="bd-app-icon-description">
                    {t("AppIcons.description") || "Choose a custom PNG, ICO, JPG, or WebP image for Discord's window, taskbar, and tray icon."}
                </p>

                <div className="bd-app-icon-card">
                    <div className={`bd-app-icon-preview${roundMask ? " bd-app-icon-round" : ""}`}>
                        {displayedPreview
                            ? <img src={displayedPreview} alt={t("Panels.appicons") || "App Icon"} />
                            : <ImageIcon size={28} />}
                    </div>

                    <div className="bd-app-icon-info">
                        <h3 className="bd-app-icon-title">
                            {customPath
                                ? (t("AppIcons.customActive") || "Custom Icon Active")
                                : (t("AppIcons.defaultActive") || "Default Discord Icon")}
                        </h3>
                        <p className="bd-app-icon-path" title={customPath || undefined}>
                            {customPath || (t("AppIcons.noFileSelected") || "No custom icon selected")}
                        </p>
                        <div className="bd-app-icon-actions">
                            <Button onClick={handleSelectFile}>
                                {t("AppIcons.chooseButton") || "Choose Custom Icon"}
                            </Button>
                            {customPath && (
                                <Button look={Button.Looks.OUTLINED} color={Button.Colors.RED} onClick={handleReset}>
                                    {t("AppIcons.resetButton") || "Reset to Default"}
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                <Item
                    id="customAppIconRound"
                    inline={true}
                    name={t("AppIcons.roundName") || "Circular Mask"}
                    note={t("AppIcons.roundNote") || "Crop the custom icon into a smooth circle to match Discord's default taskbar icon."}
                >
                    <Switch value={roundMask} onChange={handleToggleRound} />
                </Item>
            </div>
        </>
    );
}
