import React, {useCallback, useContext, useMemo} from "react";
import {APP_ICON_OPTIONS, buildDiscordIconSvg, type AppIconPreset} from "@common/constants/appicons";
import IPC from "@modules/ipc";
import SettingsStore from "@stores/settings";
import {SettingsContext} from "@ui/contexts";

export interface AppIconPickerProps {
    value?: string;
    onChange?(value: string): void;
    disabled?: boolean;
}

function svgToDataUrl(svg: string): string {
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function AppIconPicker({value: initialValue = "default", onChange, disabled: propDisabled}: AppIconPickerProps) {
    const context = useContext(SettingsContext);
    const value = (context?.value ?? initialValue) as AppIconPreset;
    const disabled = context?.disabled ?? propDisabled ?? false;
    const customPath = SettingsStore.get<string>("settings", "window", "customAppIconPath") || "";

    const tiles = useMemo(() => {
        const items: Array<{id: Exclude<AppIconPreset, "custom">; label: string; src: string;}> = [
            {id: "default", label: "Default", src: svgToDataUrl(buildDiscordIconSvg("default"))},
            ...APP_ICON_OPTIONS.map(opt => ({
                id: opt.id,
                label: opt.label,
                src: svgToDataUrl(buildDiscordIconSvg(opt.id))
            }))
        ];
        return items;
    }, []);

    const handleSelect = useCallback((preset: AppIconPreset) => {
        if (disabled) return;
        onChange?.(preset);
    }, [disabled, onChange]);

    const handlePickCustom = useCallback(async () => {
        if (disabled) return;
        const result = await IPC.openDialog({
            mode: "open",
            openFile: true,
            openDirectory: false,
            title: "Select Custom App Icon",
            filters: [{name: "Images & Icons", extensions: ["png", "ico", "jpg", "jpeg", "webp"]}]
        });
        const filePath = result?.filePaths?.[0];
        if (!filePath || result?.canceled) return;

        SettingsStore.set("settings", "window", "customAppIconPath", filePath);
        onChange?.("custom");
    }, [disabled, onChange]);

    return (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(74px, 1fr))",
                gap: "10px",
                width: "100%",
                marginTop: "8px"
            }}
        >
            {tiles.map(tile => {
                const active = value === tile.id;
                return (
                    <button
                        key={tile.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelect(tile.id)}
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: "6px",
                            padding: "8px 6px",
                            borderRadius: "8px",
                            cursor: disabled ? "not-allowed" : "pointer",
                            background: active ? "rgba(88, 101, 242, 0.2)" : "var(--background-secondary, #2b2d31)",
                            border: active ? "2px solid var(--brand-500, #5865f2)" : "2px solid transparent",
                            color: "var(--header-primary, #f2f3f5)",
                            fontSize: "12px",
                            fontWeight: active ? 600 : 500
                        }}
                    >
                        <img
                            src={tile.src}
                            alt={tile.label}
                            style={{width: "44px", height: "44px", borderRadius: "10px", display: "block"}}
                        />
                        <span>{tile.label}</span>
                    </button>
                );
            })}

            <button
                type="button"
                disabled={disabled}
                onClick={handlePickCustom}
                title={customPath || "Select a custom PNG/ICO/JPG image"}
                style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "8px 6px",
                    borderRadius: "8px",
                    cursor: disabled ? "not-allowed" : "pointer",
                    background: value === "custom" ? "rgba(88, 101, 242, 0.2)" : "var(--background-secondary, #2b2d31)",
                    border: value === "custom" ? "2px solid var(--brand-500, #5865f2)" : "2px dashed var(--text-muted, #949ba4)",
                    color: "var(--header-primary, #f2f3f5)",
                    fontSize: "12px",
                    fontWeight: value === "custom" ? 600 : 500
                }}
            >
                <div
                    style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "10px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "rgba(255, 255, 255, 0.08)",
                        fontSize: "20px",
                        fontWeight: 700
                    }}
                >
                    +
                </div>
                <span>Custom</span>
            </button>
        </div>
    );
}
