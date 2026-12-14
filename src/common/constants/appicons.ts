export type AppIconPreset =
    | "default"
    | "hologram"
    | "midnight"
    | "sakura"
    | "cyber"
    | "emerald"
    | "crimson"
    | "custom";

export interface AppIconOption {
    id: Exclude<AppIconPreset, "default" | "custom">;
    label: string;
    colors: [string, string];
    glyphColor: string;
}

export const APP_ICON_OPTIONS: AppIconOption[] = [
    {id: "hologram", label: "Hologram", colors: ["#5865f2", "#ec4899"], glyphColor: "#ffffff"},
    {id: "midnight", label: "Midnight", colors: ["#0f172a", "#312e81"], glyphColor: "#93c5fd"},
    {id: "sakura", label: "Sakura", colors: ["#be185d", "#f472b6"], glyphColor: "#fff1f2"},
    {id: "cyber", label: "Cyber", colors: ["#0891b2", "#7c3aed"], glyphColor: "#ecfeff"},
    {id: "emerald", label: "Emerald", colors: ["#064e3b", "#10b981"], glyphColor: "#ecfdf5"},
    {id: "crimson", label: "Crimson", colors: ["#7f1d1d", "#ef4444"], glyphColor: "#fef2f2"},
];

export const DISCORD_CLYDE_PATH = "M180.4 81.2a129.4 129.4 0 0 0-32-10c-1.4 2.5-3 5.8-4.1 8.5a120.2 120.2 0 0 0-36.6 0c-1.1-2.7-2.7-6-4.1-8.5a129.3 129.3 0 0 0-32 10C51.4 111.5 46 141 48.7 170a130.6 130.6 0 0 0 39.2 19.8c3.2-4.3 6-8.9 8.4-13.7-4.6-1.7-9-3.9-13.1-6.4 1.1-.8 2.2-1.6 3.2-2.5 25.3 11.7 52.8 11.7 77.8 0 1 .9 2.1 1.7 3.2 2.5-4.1 2.5-8.5 4.7-13.1 6.4 2.4 4.8 5.2 9.4 8.4 13.7A130.3 130.3 0 0 0 202.3 170c3.2-33.6-5.5-62.8-21.9-88.8ZM101.8 152c-7.7 0-14-7.1-14-15.8s6.2-15.8 14-15.8c7.8 0 14.1 7.1 14 15.8 0 8.7-6.2 15.8-14 15.8Zm52.4 0c-7.7 0-14-7.1-14-15.8s6.2-15.8 14-15.8c7.8 0 14.1 7.1 14 15.8 0 8.7-6.2 15.8-14 15.8Z";

export function buildDiscordIconSvg(preset: Exclude<AppIconPreset, "custom">): string {
    const option = APP_ICON_OPTIONS.find(o => o.id === preset);
    const [c1, c2] = option ? option.colors : ["#5865f2", "#5865f2"];
    const glyph = option ? option.glyphColor : "#ffffff";

    return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect x="8" y="8" width="240" height="240" rx="58" fill="url(#bg)"/>
  <rect x="10" y="10" width="236" height="236" rx="56" fill="none" stroke="#ffffff" stroke-opacity="0.2" stroke-width="4"/>
  <path fill="${glyph}" d="${DISCORD_CLYDE_PATH}"/>
</svg>`;
}
