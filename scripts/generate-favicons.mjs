import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

// 1. Create clean SVG with pure white bars and transparent background
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 300" fill="none">
  <!-- Bar 1 (Left ramp) -->
  <polygon points="12,286 142,168 142,286" fill="#FFFFFF"/>
  <polygon points="98,286 142,228 142,286" fill="#D92534"/>
  <!-- Bar 2 -->
  <polygon points="166,155 234,92 234,286 166,286" fill="#FFFFFF"/>
  <!-- Bar 3 -->
  <polygon points="256,79 328,18 328,286 256,286" fill="#FFFFFF"/>
  <!-- Bar 4 (Rightmost slant) -->
  <polygon points="340,18 376,0 376,286 340,286" fill="#FFFFFF"/>
</svg>
`;

fs.writeFileSync("frontend/public/favicon.svg", svgContent, "utf8");
console.log("Wrote frontend/public/favicon.svg");

// 2. Pure JavaScript PNG generator with transparent background and crisp white polygons
function createPng(width, height, rgbaBuffer) {
  function crc32(buf) {
    let table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      table[i] = c;
    }
    let crc = 0 ^ (-1);
    for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
    return (crc ^ (-1)) >>> 0;
  }

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type);
    const c = Buffer.alloc(4);
    const crcVal = crc32(Buffer.concat([t, data]));
    c.writeUInt32BE(crcVal, 0);
    return Buffer.concat([len, t, data, c]);
  }

  const header = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8 bit depth
  ihdr[9] = 6; // RGBA color type
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    rgbaBuffer.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  const iend = Buffer.alloc(0);
  return Buffer.concat([header, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", iend)]);
}

// Point in polygon test (ray casting)
function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function renderFavicon(size) {
  // Supersampling 4x for clean antialiased edges
  const scale = 4;
  const sw = size * scale;
  const sh = size * scale;
  
  // Normalized logo geometry [ [x, y], ... ] mapped into [padding, size - padding]
  // Original bounds: X: 12 to 376 (span 364), Y: 0 to 286 (span 286)
  const padX = sw * 0.04;
  const padY = sh * 0.08;
  const drawW = sw - padX * 2;
  const drawH = sh - padY * 2;

  function tx(x) { return padX + (x / 380) * drawW; }
  function ty(y) { return padY + (y / 295) * drawH; }

  const bar1 = [[12, 286], [142, 168], [142, 286]].map(([x, y]) => [tx(x), ty(y)]);
  const redTri = [[98, 286], [142, 228], [142, 286]].map(([x, y]) => [tx(x), ty(y)]);
  const bar2 = [[166, 155], [234, 92], [234, 286], [166, 286]].map(([x, y]) => [tx(x), ty(y)]);
  const bar3 = [[256, 79], [328, 18], [328, 286], [256, 286]].map(([x, y]) => [tx(x), ty(y)]);
  const bar4 = [[340, 18], [376, 0], [376, 286], [340, 286]].map(([x, y]) => [tx(x), ty(y)]);

  const finalRgba = Buffer.alloc(size * size * 4, 0); // 100% transparent initially

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let whiteHits = 0;
      let redHits = 0;
      const totalSamples = scale * scale;

      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const px = x * scale + sx + 0.5;
          const py = y * scale + sy + 0.5;

          if (pointInPoly(px, py, redTri)) {
            redHits++;
          } else if (
            pointInPoly(px, py, bar1) ||
            pointInPoly(px, py, bar2) ||
            pointInPoly(px, py, bar3) ||
            pointInPoly(px, py, bar4)
          ) {
            whiteHits++;
          }
        }
      }

      const totalHits = whiteHits + redHits;
      if (totalHits > 0) {
        const outIdx = (y * size + x) * 4;
        const alpha = Math.min(255, Math.round((totalHits / totalSamples) * 255));
        
        // Blend red vs white
        if (redHits > whiteHits) {
          finalRgba[outIdx] = 225;     // R (Red triangle)
          finalRgba[outIdx + 1] = 29;  // G
          finalRgba[outIdx + 2] = 72;  // B
          finalRgba[outIdx + 3] = alpha;
        } else {
          finalRgba[outIdx] = 255;     // Pure White
          finalRgba[outIdx + 1] = 255;
          finalRgba[outIdx + 2] = 255;
          finalRgba[outIdx + 3] = alpha;
        }
      }
    }
  }

  return createPng(size, size, finalRgba);
}

const png64 = renderFavicon(64);
fs.writeFileSync("frontend/public/favicon.png", png64);
console.log("Wrote frontend/public/favicon.png (64x64 antialiased, transparent background)");

// Create .ico wrapping PNG
function createIco(pngBuffer, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type 1 = ICO
  header.writeUInt16LE(1, 4); // 1 image

  const dirEntry = Buffer.alloc(16);
  dirEntry.writeUInt8(size, 0); // Width
  dirEntry.writeUInt8(size, 1); // Height
  dirEntry.writeUInt8(0, 2);    // Color count (0 = >= 8bpp)
  dirEntry.writeUInt8(0, 3);    // Reserved
  dirEntry.writeUInt16LE(1, 4); // Color planes
  dirEntry.writeUInt16LE(32, 6);// Bits per pixel
  dirEntry.writeUInt32LE(pngBuffer.length, 8); // Size of image data
  dirEntry.writeUInt32LE(22, 12); // Offset (6 + 16 = 22)

  return Buffer.concat([header, dirEntry, pngBuffer]);
}

const ico = createIco(png64, 64);
fs.writeFileSync("frontend/public/favicon.ico", ico);
console.log("Wrote frontend/public/favicon.ico");

