import {describe, expect, it} from "bun:test";
import {renderAppIconBuffer} from "../src/electron/main/modules/appiconRenderer";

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
});
