import React, {useCallback, useContext} from "react";
import {APP_ICON_OPTIONS, type AppIconPreset} from "@common/constants/appicons";
import IPC from "@modules/ipc";
import SettingsStore from "@stores/settings";
import {SettingsContext} from "@ui/contexts";

export interface AppIconPickerProps {
    value?: string;
    onChange?(value: string): void;
    disabled?: boolean;
}

export default function AppIconPicker({value: initialValue = "default", onChange, disabled: propDisabled}: AppIconPickerProps) {
    const context = useContext(SettingsContext);
    const value = (context?.value ?? initialValue) as AppIconPreset;
    const disabled = context?.disabled ?? propDisabled ?? false;
    const customPath = SettingsStore.get<string>("settings", "window", "customAppIconPath") || "";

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
                gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))",
                gap: "8px",
                width: "100%",
                marginTop: "8px",
                maxHeight: "340px",
                overflowY: "auto",
                paddingRight: "4px"
            }}
        >
            <button
                type="button"
                disabled={disabled}
                onClick={() => handleSelect("default")}
                style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "8px 6px",
                    borderRadius: "8px",
                    cursor: disabled ? "not-allowed" : "pointer",
                    background: value === "default" ? "rgba(88, 101, 242, 0.2)" : "var(--background-secondary, #2b2d31)",
                    border: value === "default" ? "2px solid var(--brand-500, #5865f2)" : "2px solid transparent",
                    color: "var(--header-primary, #f2f3f5)",
                    fontSize: "11px",
                    fontWeight: value === "default" ? 600 : 500
                }}
            >
                <div
                    style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "12px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "#5865f2",
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: "13px"
                    }}
                >
                    DC
                </div>
                <span>Default</span>
            </button>

            {APP_ICON_OPTIONS.map(option => {
                const active = value === option.id;
                return (
                    <button
                        key={option.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelect(option.id)}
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
                            fontSize: "11px",
                            fontWeight: active ? 600 : 500
                        }}
                    >
                        <img
                            src={option.url}
                            alt={option.label}
                            loading="lazy"
                            style={{width: "48px", height: "48px", borderRadius: "12px", display: "block", objectFit: "cover"}}
                        />
                        <span style={{textAlign: "center", lineHeight: 1.2}}>{option.label}</span>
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
                    fontSize: "11px",
                    fontWeight: value === "custom" ? 600 : 500
                }}
            >
                <div
                    style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "12px",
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
