export type AppIconPreset = "default" | "hologram" | "midnight" | "sakura" | "cyber" | "emerald" | "crimson";

interface IconPalette {
    start: [number, number, number];
    end: [number, number, number];
    glyph: [number, number, number];
}

export const ICON_PALETTES: Record<Exclude<AppIconPreset, "default">, IconPalette> = {
    hologram: {start: [88, 101, 242], end: [236, 72, 153], glyph: [255, 255, 255]},
    midnight: {start: [15, 23, 42], end: [49, 46, 129], glyph: [147, 197, 253]},
    sakura: {start: [190, 24, 93], end: [244, 114, 182], glyph: [255, 241, 242]},
    cyber: {start: [8, 145, 178], end: [124, 58, 237], glyph: [236, 254, 255]},
    emerald: {start: [6, 78, 59], end: [16, 185, 129], glyph: [236, 253, 245]},
    crimson: {start: [127, 29, 29], end: [239, 68, 68], glyph: [254, 242, 242]},
};

function roundedRectSdf(px: number, py: number, halfW: number, halfH: number, radius: number): number {
    const qx = Math.abs(px) - halfW + radius;
    const qy = Math.abs(py) - halfH + radius;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

function ellipseSdf(px: number, py: number, rx: number, ry: number): number {
    const nx = px / rx;
    const ny = py / ry;
    return (Math.hypot(nx, ny) - 1) * Math.min(rx, ry);
}

/**
 * Renders a crisp 64x64 RGBA icon buffer using anti-aliased signed distance fields.
 * Uses raw RGBA so Electron's `nativeImage.createFromBuffer` works identically on Windows, macOS, and Linux.
 */
export function renderAppIconBuffer(preset: Exclude<AppIconPreset, "default">, size = 64): Buffer {
    const palette = ICON_PALETTES[preset] ?? ICON_PALETTES.hologram;
    const buf = Buffer.alloc(size * size * 4);
    const half = size / 2;
    const pad = size * 0.06;
    const boxHalf = half - pad;
    const radius = size * 0.24;

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const cx = x + 0.5 - half;
            const cy = y + 0.5 - half;
            const bgDist = roundedRectSdf(cx, cy, boxHalf, boxHalf, radius);
            const bgAlpha = Math.max(0, Math.min(1, 0.5 - bgDist));

            const offset = (y * size + x) * 4;
            if (bgAlpha <= 0) {
                buf[offset] = 0;
                buf[offset + 1] = 0;
                buf[offset + 2] = 0;
                buf[offset + 3] = 0;
                continue;
            }

            const t = (x + y) / (2 * size);
            let r = palette.start[0] + (palette.end[0] - palette.start[0]) * t;
            let g = palette.start[1] + (palette.end[1] - palette.start[1]) * t;
            let b = palette.start[2] + (palette.end[2] - palette.start[2]) * t;

            if (bgDist > -1.5) {
                const borderMix = Math.max(0, 1 - Math.abs(bgDist + 0.75));
                r = r + (255 - r) * borderMix * 0.25;
                g = g + (255 - g) * borderMix * 0.25;
                b = b + (255 - b) * borderMix * 0.25;
            }

            const emblemDist = roundedRectSdf(cx, cy, size * 0.28, size * 0.2, size * 0.1);
            const leftEye = ellipseSdf(cx + size * 0.11, cy + size * 0.01, size * 0.065, size * 0.085);
            const rightEye = ellipseSdf(cx - size * 0.11, cy + size * 0.01, size * 0.065, size * 0.085);
            const glyphDist = Math.max(emblemDist, -Math.min(leftEye, rightEye));
            const glyphAlpha = Math.max(0, Math.min(1, 0.5 - glyphDist));

            r = r + (palette.glyph[0] - r) * glyphAlpha;
            g = g + (palette.glyph[1] - g) * glyphAlpha;
            b = b + (palette.glyph[2] - b) * glyphAlpha;

            buf[offset] = Math.round(r);
            buf[offset + 1] = Math.round(g);
            buf[offset + 2] = Math.round(b);
            buf[offset + 3] = Math.round(bgAlpha * 255);
        }
    }

    return buf;
}
