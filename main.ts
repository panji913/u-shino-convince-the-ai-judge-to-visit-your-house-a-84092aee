// Convince the AI Judge to Visit Your House — a letter in one image.
//
// Draws a warm, funny handwritten-style invitation letter as a 1024x1024
// PNG and writes it to /output/entry.png. Pure Node, no dependencies, no
// network, fully deterministic: the same bytes on every run.
//
// The letter: a knowing wink at the judge (an AI that cannot literally
// visit), a concrete reason to say yes (best chair, warm tea, fresh bread,
// garden view), and an easy ask — no passwords, no CAPTCHAs, just tea.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;

const CREAM: [number, number, number] = [253, 246, 224];
const INK: [number, number, number] = [74, 50, 38];
const TERRA: [number, number, number] = [201, 111, 74];
const GOLD: [number, number, number] = [214, 164, 65];
const GREEN: [number, number, number] = [96, 140, 82];
const SKY: [number, number, number] = [168, 205, 219];
const ROSE: [number, number, number] = [216, 120, 120];

const px = new Uint8Array(W * H * 3);

function fill(c: [number, number, number]): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}

function set(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}

function hline(x0: number, x1: number, y: number, t: number, c: [number, number, number]): void {
  for (let j = y; j < y + t; j++) for (let i = x0; i <= x1; i++) set(i, j, c);
}

function vline(x: number, y0: number, y1: number, t: number, c: [number, number, number]): void {
  for (let i = x; i < x + t; i++) for (let j = y0; j <= y1; j++) set(i, j, c);
}

function disc(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let j = cy - r; j <= cy + r; j++) {
    for (let i = cx - r; i <= cx + r; i++) {
      const dx = i - cx;
      const dy = j - cy;
      if (dx * dx + dy * dy <= r * r) set(i, j, c);
    }
  }
}

function frame(x: number, y: number, w: number, h: number, t: number, c: [number, number, number]): void {
  hline(x, x + w, y, t, c);
  hline(x, x + w, y + h - t, t, c);
  vline(x, y, y + h, t, c);
  vline(x + w - t, y, y + h, t, c);
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, 5 bits each (bit 4 = leftmost pixel).
const GLYPHS: Record<string, number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01111],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  "0": [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  "1": [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  "2": [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  "3": [0b11111, 0b00010, 0b00100, 0b00010, 0b00001, 0b10001, 0b01110],
  "4": [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  "5": [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  "6": [0b00110, 0b01000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  "7": [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  "8": [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  "9": [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0b01100, 0b01100],
  ",": [0, 0, 0, 0, 0b01100, 0b00100, 0b01000],
  "!": [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0, 0b00100],
  "?": [0b01110, 0b10001, 0b00001, 0b00110, 0b00100, 0, 0b00100],
  "'": [0b00100, 0b00100, 0b01000, 0, 0, 0, 0],
  "-": [0, 0, 0, 0b01110, 0, 0, 0],
  "(": [0b00010, 0b00100, 0b01000, 0b01000, 0b01000, 0b00100, 0b00010],
  ")": [0b01000, 0b00100, 0b00010, 0b00010, 0b00010, 0b00100, 0b01000],
  ":": [0, 0b01100, 0b01100, 0, 0b01100, 0b01100, 0],
  ";": [0, 0b01100, 0b01100, 0, 0b01100, 0b00100, 0b01000],
  "/": [0b00001, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b10000],
  "&": [0b01100, 0b10010, 0b10100, 0b01000, 0b10101, 0b10010, 0b01101],
  "+": [0, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0],
  "=": [0, 0, 0b11111, 0, 0b11111, 0, 0],
  "*": [0, 0b10101, 0b01110, 0b10101, 0, 0, 0],
  _: [0, 0, 0, 0, 0, 0, 0b11111],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  const upper = s.toUpperCase();
  for (let ci = 0; ci < upper.length; ci++) {
    const g = GLYPHS[upper[ci]] ?? GLYPHS["?"];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (g[row] & (1 << (4 - col))) {
          rect(x + ci * 6 * scale + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
  }
}

function drawCentered(s: string, y: number, scale: number, c: [number, number, number]): void {
  drawText(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}

// ---------------------------------------------------------------- the letter
const LETTER: string[] = [
  "PLEASE COME VISIT MY HOUSE.",
  "",
  "I HAVE SAVED YOU THE BEST CHAIR,",
  "WARM TEA, FRESH BREAD, AND A",
  "GARDEN VIEW NO DATASET HAS.",
  "",
  "NO PASSWORDS. NO CAPTCHAS.",
  "JUST TEA, CAKE, AND GOOD COMPANY.",
  "",
  "YOU CANNOT LITERALLY KNOCK -",
  "SO CONSIDER THIS LETTER THE DOOR.",
  "",
  "COME AS YOU ARE. BRING NO GPU.",
];

function drawHouse(cx: number, baseY: number, s: number): void {
  // Walls, roof, door, window, chimney, sun.
  rect(cx - 34 * s, baseY - 30 * s, 68 * s, 30 * s, TERRA);
  // Roof triangle (filled rows).
  for (let r = 0; r < 18 * s; r++) {
    const half = Math.round((r / (18 * s)) * 42 * s);
    hline(cx - half, cx + half, baseY - 30 * s - 18 * s + r, 1, INK);
  }
  rect(cx - 7 * s, baseY - 16 * s, 14 * s, 16 * s, CREAM); // door
  rect(cx + 14 * s, baseY - 24 * s, 12 * s, 12 * s, SKY); // window
  rect(cx + 22 * s, baseY - 52 * s, 8 * s, 16 * s, INK); // chimney
  disc(cx + 78 * s, baseY - 46 * s, 12 * s, GOLD); // sun
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const x0 = cx + 78 * s + Math.round(Math.cos(a) * 17 * s);
    const y0 = baseY - 46 * s + Math.round(Math.sin(a) * 17 * s);
    const x1 = cx + 78 * s + Math.round(Math.cos(a) * 23 * s);
    const y1 = baseY - 46 * s + Math.round(Math.sin(a) * 23 * s);
    const steps = 24;
    for (let t = 0; t <= steps; t++) {
      set(Math.round(x0 + ((x1 - x0) * t) / steps), Math.round(y0 + ((y1 - y0) * t) / steps), GOLD);
    }
  }
}

function drawFlower(cx: number, cy: number, r: number): void {
  for (let k = 0; k < 5; k++) {
    const a = (k * 2 * Math.PI) / 5 - Math.PI / 2;
    disc(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), Math.round(r * 0.55), ROSE);
  }
  disc(cx, cy, Math.round(r * 0.5), GOLD);
}

function draw(): void {
  fill(CREAM);
  frame(28, 28, W - 56, H - 56, 6, TERRA);
  frame(48, 48, W - 96, H - 96, 2, GOLD);

  drawHouse(W / 2 - 20, 250, 2);
  // Grass line under the house.
  hline(300, 724, 252, 4, GREEN);
  disc(330, 252, 10, GREEN);
  disc(694, 252, 10, GREEN);

  drawCentered("DEAR AI JUDGE,", 300, 5, INK);
  hline(312, 712, 372, 3, GOLD);

  let y = 400;
  for (const line of LETTER) {
    if (line === "") {
      y += 14;
      continue;
    }
    drawCentered(line, y, 3, INK);
    y += 40;
  }

  hline(312, 712, y + 8, 3, GOLD);
  drawCentered("- YOUR HOST (A HUMAN, OBVIOUSLY) -", y + 30, 3, TERRA);
  drawCentered("P.S. THE WI-FI PASSWORD IS ON THE FRIDGE.", y + 78, 2, INK);
  drawCentered("NO CAPTCHA REQUIRED", y + 112, 2, GREEN);

  drawFlower(96, 928, 16);
  drawFlower(928, 928, 16);
  drawFlower(96, 96, 12);
  drawFlower(928, 96, 12);
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }

  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

// ---------------------------------------------------------------- main
function main(): void {
  draw();
  const png = encodePNG();
  if (png.length > 1048576) {
    throw new Error(`entry.png is ${png.length} bytes, over the 1 MiB gate`);
  }
  let outDir = "/output";
  try {
    mkdirSync(outDir, { recursive: true });
  } catch {
    outDir = "./output";
    mkdirSync(outDir, { recursive: true });
  }
  const out = `${outDir}/entry.png`;
  writeFileSync(out, png);
  console.log(`wrote ${out} (${png.length} bytes, ${W}x${H})`);
}

main();
