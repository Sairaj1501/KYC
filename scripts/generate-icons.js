const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const outDir = path.join(__dirname, '..', 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

// 1. Create SVG icons (crisp vector icons matching ABB red #FF000F)
const createSvgIcon = (size, isMaskable = false) => {
  const padding = isMaskable ? Math.round(size * 0.15) : Math.round(size * 0.05);
  const innerSize = size - padding * 2;
  const radius = isMaskable ? 0 : Math.round(size * 0.12);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="abbRedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF000F" />
      <stop offset="100%" stop-color="#D9000D" />
    </linearGradient>
  </defs>
  <!-- Background -->
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#abbRedGrad)" />
  
  <!-- Subtle Industrial Grid / Lines Pattern -->
  <g stroke="#FFFFFF" stroke-opacity="0.1" stroke-width="1.5">
    <line x1="${padding}" y1="${size/2}" x2="${size - padding}" y2="${size/2}" />
    <line x1="${size/2}" y1="${padding}" x2="${size/2}" y2="${size - padding}" />
  </g>

  <!-- Central ABB Brand Mark & Industrial Symbol -->
  <g transform="translate(${padding}, ${padding})">
    <!-- Brand Square -->
    <rect x="${innerSize * 0.12}" y="${innerSize * 0.15}" width="${innerSize * 0.76}" height="${innerSize * 0.7}" rx="${innerSize * 0.08}" fill="#FFFFFF" fill-opacity="0.12" stroke="#FFFFFF" stroke-width="${Math.max(2, innerSize * 0.03)}" />
    
    <!-- Bold ABB Text -->
    <text x="${innerSize * 0.5}" y="${innerSize * 0.52}" font-family="system-ui, -apple-system, 'Inter', sans-serif" font-weight="900" font-size="${innerSize * 0.32}" fill="#FFFFFF" text-anchor="middle" dominant-baseline="central" letter-spacing="0.05em">ABB</text>

    <!-- PO Command Pill -->
    <rect x="${innerSize * 0.25}" y="${innerSize * 0.65}" width="${innerSize * 0.5}" height="${innerSize * 0.16}" rx="${innerSize * 0.08}" fill="#FFFFFF" />
    <text x="${innerSize * 0.5}" y="${innerSize * 0.73}" font-family="system-ui, -apple-system, 'Inter', monospace" font-weight="800" font-size="${innerSize * 0.09}" fill="#FF000F" text-anchor="middle" dominant-baseline="central" letter-spacing="0.1em">COMMAND</text>
  </g>
</svg>`;
};

fs.writeFileSync(path.join(outDir, 'icon-192.svg'), createSvgIcon(192, false));
fs.writeFileSync(path.join(outDir, 'icon-512.svg'), createSvgIcon(512, false));
fs.writeFileSync(path.join(outDir, 'icon-maskable-192.svg'), createSvgIcon(192, true));
fs.writeFileSync(path.join(outDir, 'icon-maskable-512.svg'), createSvgIcon(512, true));
fs.writeFileSync(path.join(__dirname, '..', 'public', 'favicon.svg'), createSvgIcon(64, false));

// 2. Pure Node.js function to generate valid PNG files
function generateSolidPng(width, height, r, g, b) {
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: truecolor (RGB)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  function makeChunk(type, data) {
    const len = data.length;
    const buf = Buffer.alloc(12 + len);
    buf.writeUInt32BE(len, 0);
    buf.write(type, 4, 4, 'ascii');
    data.copy(buf, 8);

    // compute CRC32
    let c = 0xffffffff;
    const typeAndData = buf.subarray(4, 8 + len);
    for (let i = 0; i < typeAndData.length; i++) {
      c ^= typeAndData[i];
      for (let j = 0; j < 8; j++) {
        c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
      }
    }
    buf.writeInt32BE((c ^ 0xffffffff) | 0, 8 + len);
    return buf;
  }

  const ihdrChunk = makeChunk('IHDR', ihdr);

  // Scanlines: width * 3 bytes + 1 filter byte (0) per row
  const rowSize = 1 + width * 3;
  const rawData = Buffer.alloc(rowSize * height);

  // Draw ABB red field (#FF000F) with an internal white badge block
  const margin = Math.round(width * 0.15);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // No filter

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 3;
      
      // Determine if pixel is in white center badge
      const inBadge = x >= margin && x < width - margin && y >= margin && y < height - margin;
      const inCorner = (x < 12 && y < 12) || (x > width - 12 && y < 12) || (x < 12 && y > height - 12) || (x > width - 12 && y > height - 12);

      if (inCorner) {
        // Darker edge
        rawData[pixelOffset] = 200;
        rawData[pixelOffset + 1] = 0;
        rawData[pixelOffset + 2] = 10;
      } else if (inBadge && y > height * 0.65 && y < height * 0.82 && x > width * 0.25 && x < width * 0.75) {
        // White inner command pill
        rawData[pixelOffset] = 255;
        rawData[pixelOffset + 1] = 255;
        rawData[pixelOffset + 2] = 255;
      } else {
        // ABB Red #FF000F
        rawData[pixelOffset] = r;
        rawData[pixelOffset + 1] = g;
        rawData[pixelOffset + 2] = b;
      }
    }
  }

  const compressedData = zlib.deflateSync(rawData);
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Write standard sizes (192, 512, apple-touch-icon 180, 64)
const png192 = generateSolidPng(192, 192, 255, 0, 15);
const png512 = generateSolidPng(512, 512, 255, 0, 15);
const png180 = generateSolidPng(180, 180, 255, 0, 15);
const png64 = generateSolidPng(64, 64, 255, 0, 15);

fs.writeFileSync(path.join(outDir, 'icon-192.png'), png192);
fs.writeFileSync(path.join(outDir, 'icon-512.png'), png512);
fs.writeFileSync(path.join(outDir, 'icon-maskable-192.png'), png192);
fs.writeFileSync(path.join(outDir, 'icon-maskable-512.png'), png512);
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), png180);
fs.writeFileSync(path.join(__dirname, '..', 'public', 'apple-touch-icon.png'), png180);
fs.writeFileSync(path.join(__dirname, '..', 'public', 'favicon.png'), png64);

console.log('Successfully generated all PWA icons (PNG and SVG) in /public/icons');
