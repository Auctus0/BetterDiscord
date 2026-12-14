import {describe, expect, it} from "bun:test";
import {ICON_PALETTES, renderAppIconBuffer, renderAppIconIco} from "../src/electron/main/modules/appiconRenderer";

describe("appicon", () => {
    it("renders a 64x64 RGBA buffer with transparent corners and opaque center", () => {
        const buf = renderAppIconBuffer("hologram", 64);
        expect(buf.length).toBe(64 * 64 * 4);
        // Top-left corner pixel (0,0) should be transparent
        expect(buf[3]).toBe(0);
        // Center pixel (32,32) should be opaque
        const centerOffset = (32 * 64 + 32) * 4;
        expect(buf[centerOffset + 3]).toBe(255);
    });

    it("encodes a valid Windows .ico wrapping a PNG image for every preset", () => {
        for (const preset of Object.keys(ICON_PALETTES) as Array<keyof typeof ICON_PALETTES>) {
            const ico = renderAppIconIco(preset, 64);
            expect(ico.readUInt16LE(0)).toBe(0);
            expect(ico.readUInt16LE(2)).toBe(1);
            expect(ico.readUInt16LE(4)).toBe(1);
            expect(ico[6]).toBe(64);
            expect(ico[7]).toBe(64);
            // PNG signature at offset 22
            expect(ico[22]).toBe(0x89);
            expect(ico.subarray(23, 26).toString("ascii")).toBe("PNG");
        }
    });
});
