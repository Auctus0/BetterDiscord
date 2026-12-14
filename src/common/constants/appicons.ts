export type AppIconPreset = string;

export interface AppIconOption {
    id: string;
    label: string;
    url: string;
}

const CDN_BASE = "https://raw.githubusercontent.com/MrRedstonia/discord-nitro-icons/main/HD";

export const APP_ICON_OPTIONS: AppIconOption[] = [
    {id: "holo-waves", label: "Holo Waves", url: `${CDN_BASE}/HoloWavesIconHD.png`},
    {id: "midnight-prism", label: "Midnight Prism", url: `${CDN_BASE}/MidnightPrismIconHD.png`},
    {id: "cherry-blossom", label: "Cherry Blossom", url: `${CDN_BASE}/CherryBlossomIconHD.png`},
    {id: "galaxy", label: "Galaxy", url: `${CDN_BASE}/GalaxyIconHD.png`},
    {id: "circuit", label: "Circuit", url: `${CDN_BASE}/CircuitIconHD.png`},
    {id: "sunset", label: "Sunset", url: `${CDN_BASE}/SunsetIconHD.png`},
    {id: "manga", label: "Manga", url: `${CDN_BASE}/MangaIconHD.png`},
    {id: "y2k", label: "Y2K", url: `${CDN_BASE}/Y2KIconHD.png`},
    {id: "blurple-twilight", label: "Blurple Twilight", url: `${CDN_BASE}/BlurpleTwilightIconHD.png`},
    {id: "color-wave", label: "Color Wave", url: `${CDN_BASE}/ColorWaveIconHD.png`},
    {id: "in-rainbows", label: "In Rainbows", url: `${CDN_BASE}/InRainbowsIconHD.png`},
    {id: "pastel", label: "Pastel", url: `${CDN_BASE}/PastelIconHD.png`},
    {id: "blush", label: "Blush", url: `${CDN_BASE}/BlushIconHD.png`},
    {id: "brand-dark", label: "Brand Dark", url: `${CDN_BASE}/BrandDarkIconHD.png`},
    {id: "brand-inverted", label: "Brand Inverted", url: `${CDN_BASE}/BrandInvertedIconHD.png`},
    {id: "matte-dark", label: "Matte Dark", url: `${CDN_BASE}/MatteDarkIconHD.png`},
    {id: "matte-light", label: "Matte Light", url: `${CDN_BASE}/MatteLightIconHD.png`},
    {id: "gaming", label: "Gaming", url: `${CDN_BASE}/GamingIconHD.png`},
    {id: "controller", label: "Controller", url: `${CDN_BASE}/ControllerIconHD.png`},
    {id: "camo", label: "Camo", url: `${CDN_BASE}/CamoIconHD.png`},
    {id: "beanie", label: "Beanie", url: `${CDN_BASE}/BeanieIconHD.png`},
    {id: "mushroom", label: "Mushroom", url: `${CDN_BASE}/MushroomIconHD.png`},
    {id: "pirate", label: "Pirate", url: `${CDN_BASE}/PirateIconHD.png`},
    {id: "angry", label: "Angry", url: `${CDN_BASE}/AngryIconHD.png`},
];

export function getAppIconOption(id: string): AppIconOption | undefined {
    return APP_ICON_OPTIONS.find(o => o.id === id);
}
