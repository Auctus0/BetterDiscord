import {describe, expect, it} from "bun:test";
import {wrapPngInIco} from "../src/electron/main/modules/ico";

describe("ico", () => {
    it("wraps PNG bytes in a valid 256x256 Windows ICO container", () => {
        const fakePng = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
        const ico = wrapPngInIco(fakePng, 256);

        expect(ico.length).toBe(22 + fakePng.length);
        expect(ico.readUInt16LE(0)).toBe(0);
        expect(ico.readUInt16LE(2)).toBe(1);
        expect(ico.readUInt16LE(4)).toBe(1);
        expect(ico[6]).toBe(0);
        expect(ico[7]).toBe(0);
        expect(ico.readUInt32LE(14)).toBe(fakePng.length);
        expect(ico.readUInt32LE(18)).toBe(22);
        expect(ico.subarray(22)).toEqual(fakePng);
    });
});
