export type AppIconPreset = "default" | "hologram" | "midnight" | "sakura" | "cyber" | "emerald" | "crimson" | "obsidian";

interface IconPalette {
    start: [number, number, number];
    end: [number, number, number];
    glyph: [number, number, number];
}

export const ICON_PALETTES: Record<Exclude<AppIconPreset, "default">, IconPalette> = {
    hologram: {start: [79, 70, 229], end: [236, 72, 153], glyph: [255, 255, 255]},
    midnight: {start: [11, 16, 38], end: [30, 27, 75], glyph: [224, 231, 255]},
    sakura: {start: [255, 117, 140], end: [123, 30, 84], glyph: [255, 245, 247]},
    cyber: {start: [9, 13, 22], end: [19, 27, 46], glyph: [34, 211, 238]},
    emerald: {start: [4, 47, 46], end: [5, 150, 105], glyph: [236, 253, 245]},
    crimson: {start: [153, 27, 27], end: [234, 88, 12], glyph: [255, 247, 237]},
    obsidian: {start: [24, 24, 27], end: [9, 9, 11], glyph: [244, 244, 245]},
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

function crc32(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
        crc ^= buf[i];
        for (let j = 0; j < 8; j++) {
            crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
        }
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
    const typeBuf = Buffer.from(type, "ascii");
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function adler32(buf: Buffer): number {
    let a = 1;
    let b = 0;
    for (let i = 0; i < buf.length; i++) {
        a = (a + buf[i]) % 65521;
        b = (b + a) % 65521;
    }
    return ((b << 16) | a) >>> 0;
}

function zlibStore(raw: Buffer): Buffer {
    const len = raw.length;
    const out = Buffer.alloc(2 + 5 + len + 4);
    out[0] = 0x78; // CMF
    out[1] = 0x01; // FLG
    out[2] = 0x01; // BFINAL=1, BTYPE=00 (stored)
    out.writeUInt16LE(len, 3);
    out.writeUInt16LE(len ^ 0xffff, 5);
    raw.copy(out, 7);
    out.writeUInt32BE(adler32(raw), 7 + len);
    return out;
}

/**
 * Encodes an RGBA buffer into a valid PNG buffer.
 */
export function encodeRgbaToPng(rgba: Buffer, width: number, height: number): Buffer {
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // color type: RGBA
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;

    const stride = width * 4;
    const raw = Buffer.alloc((stride + 1) * height);
    for (let y = 0; y < height; y++) {
        const rowStart = y * (stride + 1);
        raw[rowStart] = 0; // filter type 0
        rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
    }

    const idat = zlibStore(raw);
    return Buffer.concat([signature, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
}

/**
 * Wraps a PNG buffer into a single-image Windows .ico file buffer.
 */
export function wrapPngInIco(png: Buffer, size = 256): Buffer {
    const header = Buffer.alloc(22);
    header.writeUInt16LE(0, 0); // reserved
    header.writeUInt16LE(1, 2); // ICO
    header.writeUInt16LE(1, 4); // 1 image
    header.writeUInt8(size >= 256 ? 0 : size, 6);
    header.writeUInt8(size >= 256 ? 0 : size, 7);
    header.writeUInt8(0, 8);
    header.writeUInt8(0, 9);
    header.writeUInt16LE(1, 10);
    header.writeUInt16LE(32, 12);
    header.writeUInt32LE(png.length, 14);
    header.writeUInt32LE(22, 18);

    return Buffer.concat([header, png]);
}

/**
 * Renders and wraps a fallback preset into a single-image Windows .ico file buffer.
 */
export function renderAppIconIco(preset: Exclude<AppIconPreset, "default">, size = 64): Buffer {
    const rgba = renderAppIconBuffer(preset, size);
    const png = encodeRgbaToPng(rgba, size, size);
    return wrapPngInIco(png, size);
}
