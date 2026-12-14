/**
 * Wraps a PNG buffer into a single-image Windows .ico container.
 */
export function wrapPngInIco(png: Buffer, size = 256): Buffer {
    const header = Buffer.alloc(22);
    header.writeUInt16LE(0, 0); // reserved
    header.writeUInt16LE(1, 2); // type: 1 = ICO
    header.writeUInt16LE(1, 4); // count: 1 image
    header.writeUInt8(size >= 256 ? 0 : size, 6);
    header.writeUInt8(size >= 256 ? 0 : size, 7);
    header.writeUInt8(0, 8); // color palette
    header.writeUInt8(0, 9); // reserved
    header.writeUInt16LE(1, 10); // color planes
    header.writeUInt16LE(32, 12); // bits per pixel
    header.writeUInt32LE(png.length, 14); // image size
    header.writeUInt32LE(22, 18); // image offset

    return Buffer.concat([header, png]);
}
