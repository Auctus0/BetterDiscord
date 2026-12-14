export type AppIconPreset =
    | "default"
    | "hologram"
    | "midnight"
    | "sakura"
    | "cyber"
    | "emerald"
    | "crimson"
    | "obsidian"
    | "custom";

export interface AppIconOption {
    id: Exclude<AppIconPreset, "default" | "custom">;
    label: string;
    colors: [string, string];
    accent: string;
    glyphColor: string;
    rimColor: string;
}

export const APP_ICON_OPTIONS: AppIconOption[] = [
    {id: "hologram", label: "Hologram", colors: ["#4f46e5", "#ec4899"], accent: "#38bdf8", glyphColor: "#ffffff", rimColor: "#f0abfc"},
    {id: "midnight", label: "Midnight", colors: ["#0b1026", "#1e1b4b"], accent: "#6366f1", glyphColor: "#e0e7ff", rimColor: "#818cf8"},
    {id: "sakura", label: "Sakura", colors: ["#ff758c", "#7b1e54"], accent: "#fbc2eb", glyphColor: "#fff5f7", rimColor: "#fbcfe8"},
    {id: "cyber", label: "Cyber", colors: ["#090d16", "#131b2e"], accent: "#06b6d4", glyphColor: "#22d3ee", rimColor: "#22d3ee"},
    {id: "emerald", label: "Aurora", colors: ["#042f2e", "#059669"], accent: "#34d399", glyphColor: "#ecfdf5", rimColor: "#6ee7b7"},
    {id: "crimson", label: "Sunset", colors: ["#991b1b", "#ea580c"], accent: "#fbbf24", glyphColor: "#fff7ed", rimColor: "#fdba74"},
    {id: "obsidian", label: "Obsidian", colors: ["#18181b", "#09090b"], accent: "#52525b", glyphColor: "#f4f4f5", rimColor: "#a1a1aa"},
];

export const DISCORD_CLYDE_PATH = "M180.4 81.2a129.4 129.4 0 0 0-32-10c-1.4 2.5-3 5.8-4.1 8.5a120.2 120.2 0 0 0-36.6 0c-1.1-2.7-2.7-6-4.1-8.5a129.3 129.3 0 0 0-32 10C51.4 111.5 46 141 48.7 170a130.6 130.6 0 0 0 39.2 19.8c3.2-4.3 6-8.9 8.4-13.7-4.6-1.7-9-3.9-13.1-6.4 1.1-.8 2.2-1.6 3.2-2.5 25.3 11.7 52.8 11.7 77.8 0 1 .9 2.1 1.7 3.2 2.5-4.1 2.5-8.5 4.7-13.1 6.4 2.4 4.8 5.2 9.4 8.4 13.7A130.3 130.3 0 0 0 202.3 170c3.2-33.6-5.5-62.8-21.9-88.8ZM101.8 152c-7.7 0-14-7.1-14-15.8s6.2-15.8 14-15.8c7.8 0 14.1 7.1 14 15.8 0 8.7-6.2 15.8-14 15.8Zm52.4 0c-7.7 0-14-7.1-14-15.8s6.2-15.8 14-15.8c7.8 0 14.1 7.1 14 15.8 0 8.7-6.2 15.8-14 15.8Z";

export function buildDiscordIconSvg(preset: Exclude<AppIconPreset, "custom">): string {
    const option = APP_ICON_OPTIONS.find(o => o.id === preset);
    const [c1, c2] = option ? option.colors : ["#5865f2", "#4752c4"];
    const accent = option ? option.accent : "#7983f5";
    const glyph = option ? option.glyphColor : "#ffffff";
    const rim = option ? option.rimColor : "#a5b4fc";
    const uid = preset;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="bg-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow-${uid}" cx="0.24" cy="0.18" r="0.78">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.72"/>
      <stop offset="65%" stop-color="${accent}" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sheen-${uid}" cx="0.5" cy="0.06" r="0.6">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rim-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${rim}" stop-opacity="0.7"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="${rim}" stop-opacity="0.55"/>
    </linearGradient>
    <filter id="shadow-${uid}" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000000" flood-opacity="0.38"/>
    </filter>
    <clipPath id="clip-${uid}">
      <rect x="8" y="8" width="240" height="240" rx="60"/>
    </clipPath>
  </defs>
  <g clip-path="url(#clip-${uid})">
    <rect x="8" y="8" width="240" height="240" rx="60" fill="url(#bg-${uid})"/>
    <rect x="8" y="8" width="240" height="240" rx="60" fill="url(#glow-${uid})"/>
    <ellipse cx="128" cy="44" rx="110" ry="62" fill="url(#sheen-${uid})"/>
  </g>
  <rect x="10" y="10" width="236" height="236" rx="58" fill="none" stroke="url(#rim-${uid})" stroke-width="4.5"/>
  <path fill="${glyph}" filter="url(#shadow-${uid})" d="${DISCORD_CLYDE_PATH}"/>
</svg>`;
}
