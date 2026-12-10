// Gerador puro de QR Code (ISO/IEC 18004, modo Byte, ECC nível L, versões 1..9) e PNG
// sem dependências externas, usando apenas node:zlib para compressão IDAT.

import { deflateSync } from "node:zlib";

interface VersionSpec {
  version: number;
  blocks: number;
  dataPerBlock: number;
  eccPerBlock: number;
  alignments: readonly number[];
}

// Parâmetros oficiais ISO/IEC 18004 (nível L: recuperação de ~7%, blocos de tamanho uniforme).
const VERSION_SPECS: readonly VersionSpec[] = [
  { version: 1, blocks: 1, dataPerBlock: 19, eccPerBlock: 7, alignments: [] },
  { version: 2, blocks: 1, dataPerBlock: 34, eccPerBlock: 10, alignments: [6, 18] },
  { version: 3, blocks: 1, dataPerBlock: 55, eccPerBlock: 15, alignments: [6, 22] },
  { version: 4, blocks: 1, dataPerBlock: 80, eccPerBlock: 20, alignments: [6, 26] },
  { version: 5, blocks: 1, dataPerBlock: 108, eccPerBlock: 26, alignments: [6, 30] },
  { version: 6, blocks: 2, dataPerBlock: 68, eccPerBlock: 18, alignments: [6, 34] },
  { version: 7, blocks: 2, dataPerBlock: 78, eccPerBlock: 20, alignments: [6, 22, 38] },
  { version: 8, blocks: 2, dataPerBlock: 97, eccPerBlock: 24, alignments: [6, 24, 42] },
  { version: 9, blocks: 2, dataPerBlock: 116, eccPerBlock: 30, alignments: [6, 26, 46] },
];

// Tabelas de corpo finito GF(2^8) com polinômio primitivo x^8 + x^4 + x^3 + x^2 + 1 (0x11d).
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]!;
  }
})();

export function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a]! + GF_LOG[b]!]!;
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j++) {
      next[j]! ^= poly[j]!;
      next[j + 1]! ^= gfMul(poly[j]!, root);
    }
    poly = next;
  }
  return poly;
}

/** Calcula os bytes de correção de erro Reed-Solomon para um bloco de dados. */
export function rsRemainder(data: Uint8Array, eccCount: number): Uint8Array {
  const gen = rsGeneratorPoly(eccCount);
  const rem = new Uint8Array(eccCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i]! ^ rem[0]!;
    rem.copyWithin(0, 1);
    rem[eccCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < eccCount; j++) {
        rem[j]! ^= gfMul(gen[j + 1]!, factor);
      }
    }
  }
  return rem;
}

/** Calcula os 15 bits de formato BCH(15,5) mascarados com 0x5412 (nível L = 01). */
export function formatInfoBits(mask: number): number {
  const data = (0b01 << 3) | (mask & 0b111);
  let rem = data << 10;
  for (let bit = 14; bit >= 10; bit--) {
    if ((rem >> bit) & 1) {
      rem ^= 0x537 << (bit - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function versionInfoBits(version: number): number {
  let rem = version << 12;
  for (let bit = 17; bit >= 12; bit--) {
    if ((rem >> bit) & 1) {
      rem ^= 0x1f25 << (bit - 12);
    }
  }
  return (version << 12) | rem;
}

function pickVersion(byteLength: number): VersionSpec {
  for (const spec of VERSION_SPECS) {
    const totalDataBytes = spec.blocks * spec.dataPerBlock;
    // Modo Byte nas versões 1..9 usa 4 bits de modo + 8 bits de tamanho = 12 bits (1,5 byte; sobra totalDataBytes - 2).
    if (byteLength <= totalDataBytes - 2) return spec;
  }
  throw new Error("Texto longo demais para geração de QR Code (máximo 230 bytes).");
}

function buildCodewords(payload: Uint8Array, spec: VersionSpec): Uint8Array {
  const totalDataBytes = spec.blocks * spec.dataPerBlock;
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Modo Byte
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);

  const maxBits = totalDataBytes * 8;
  const terminator = Math.min(4, maxBits - bits.length);
  pushBits(0, terminator);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(totalDataBytes);
  const filledBytes = bits.length / 8;
  for (let i = 0; i < filledBytes; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b]!;
    dataBytes[i] = byte;
  }
  const padBytes = [0xec, 0x11];
  for (let i = filledBytes; i < totalDataBytes; i++) {
    dataBytes[i] = padBytes[(i - filledBytes) % 2]!;
  }

  const dataBlocks: Uint8Array[] = [];
  const eccBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataBytes.subarray(b * spec.dataPerBlock, (b + 1) * spec.dataPerBlock);
    dataBlocks.push(slice);
    eccBlocks.push(rsRemainder(slice, spec.eccPerBlock));
  }

  const out = new Uint8Array(spec.blocks * (spec.dataPerBlock + spec.eccPerBlock));
  let offset = 0;
  for (let i = 0; i < spec.dataPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) out[offset++] = dataBlocks[b]![i]!;
  }
  for (let i = 0; i < spec.eccPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) out[offset++] = eccBlocks[b]![i]!;
  }
  return out;
}

function maskPredicate(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function writeFormatModules(modules: boolean[][], size: number, mask: number) {
  const bits = formatInfoBits(mask);
  const bit = (i: number) => ((bits >> i) & 1) === 1;

  // Cópia superior-esquerda
  const tlVerticalRows = [0, 1, 2, 3, 4, 5, 7, 8];
  for (let i = 0; i < 8; i++) modules[tlVerticalRows[i]!]![8] = bit(i);
  const tlHorizontalCols = [7, 5, 4, 3, 2, 1, 0];
  for (let i = 0; i < 7; i++) modules[8]![tlHorizontalCols[i]!] = bit(8 + i);

  // Cópia dividida (superior-direita + inferior-esquerda)
  for (let i = 0; i < 8; i++) modules[8]![size - 1 - i] = bit(i);
  for (let i = 8; i < 15; i++) modules[size - 15 + i]![8] = bit(i);
}

function penaltyScore(modules: boolean[][]): number {
  const n = modules.length;
  let score = 0;

  // Regra 1: sequências >= 5 módulos iguais na mesma linha/coluna
  for (let i = 0; i < n; i++) {
    let runRow = 1;
    let runCol = 1;
    for (let j = 1; j < n; j++) {
      if (modules[i]![j] === modules[i]![j - 1]) {
        runRow++;
        if (runRow === 5) score += 3;
        else if (runRow > 5) score += 1;
      } else {
        runRow = 1;
      }

      if (modules[j]![i] === modules[j - 1]![i]) {
        runCol++;
        if (runCol === 5) score += 3;
        else if (runCol > 5) score += 1;
      } else {
        runCol = 1;
      }
    }
  }

  // Regra 2: blocos 2x2 da mesma cor
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = modules[r]![c];
      if (v === modules[r]![c + 1] && v === modules[r + 1]![c] && v === modules[r + 1]![c + 1]) {
        score += 3;
      }
    }
  }

  // Regra 4: equilíbrio escuro/claro
  let dark = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) if (modules[r]![c]) dark++;
  }
  const total = n * n;
  const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
  if (k > 0) score += k * 10;

  return score;
}

/** Gera a matriz booleana (true = módulo escuro) do QR Code para o texto informado. */
export function encodeQrMatrix(text: string): boolean[][] {
  const payload = new TextEncoder().encode(text);
  if (payload.length === 0) throw new Error("Texto do QR Code não pode ser vazio.");

  const spec = pickVersion(payload.length);
  const size = spec.version * 4 + 17;
  const base: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const isFunc: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    base[r]![c] = dark;
    isFunc[r]![c] = true;
  };

  // Padrões localizadores (7x7) + separador branco (1 módulo)
  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(top + dr, left + dc, inOuter && (onBorder || inCore));
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Padrões de alinhamento (5x5)
  const coords = spec.alignments;
  for (let i = 0; i < coords.length; i++) {
    for (let j = 0; j < coords.length; j++) {
      const isFinderCorner =
        (i === 0 && j === 0) ||
        (i === 0 && j === coords.length - 1) ||
        (i === coords.length - 1 && j === 0);
      if (isFinderCorner) continue;
      const cr = coords[i]!;
      const cc = coords[j]!;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(cr + dr, cc + dc, dark);
        }
      }
    }
  }

  // Linhas de sincronismo (timing patterns)
  for (let i = 8; i < size - 8; i++) {
    if (!isFunc[6]![i]) setFunc(6, i, i % 2 === 0);
    if (!isFunc[i]![6]) setFunc(i, 6, i % 2 === 0);
  }

  // Módulo escuro fixo + reserva das áreas de formato
  setFunc(size - 8, 8, true);
  for (let i = 0; i <= 8; i++) {
    if (!isFunc[8]![i]) setFunc(8, i, false);
    if (!isFunc[i]![8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i++) setFunc(8, size - 1 - i, false);
  for (let i = 0; i < 7; i++) setFunc(size - 7 + i, 8, false);

  // Informação de versão (versões >= 7)
  if (spec.version >= 7) {
    const vBits = versionInfoBits(spec.version);
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunc(a, b, dark);
      setFunc(b, a, dark);
    }
  }

  // Posicionamento dos bits de dados + ECC em zigue-zague
  const codewords = buildCodewords(payload, spec);
  const dataBits: number[] = [];
  for (const cw of codewords) {
    for (let b = 7; b >= 0; b--) dataBits.push((cw >> b) & 1);
  }

  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (isFunc[r]![c]) continue;
        base[r]![c] = bitIdx < dataBits.length ? dataBits[bitIdx]! === 1 : false;
        bitIdx++;
      }
    }
    upward = !upward;
  }

  // Escolhe a máscara (0..7) com menor penalidade
  let bestMatrix: boolean[][] | null = null;
  let bestPenalty = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row, r) =>
      row.map((val, c) => (!isFunc[r]![c] && maskPredicate(mask, r, c) ? !val : val)),
    );
    writeFormatModules(candidate, size, mask);
    const penalty = penaltyScore(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMatrix = candidate;
    }
  }

  return bestMatrix!;
}

// Tabela CRC32 padrão IEEE 802.3 para chunks PNG.
const CRC_TABLE = new Uint32Array(256);
(() => {
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    CRC_TABLE[n] = c >>> 0;
  }
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, "ascii");
  Buffer.from(data.buffer, data.byteOffset, data.byteLength).copy(out, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}

export interface QrPngOptions {
  /** Pixels por módulo do QR Code (padrão: 8). */
  scale?: number;
  /** Zona silenciosa em módulos ao redor do QR Code (padrão: 4, mínimo recomendado pelo padrão). */
  margin?: number;
}

/** Renderiza um QR Code válido em imagem PNG monocromática (8-bit grayscale). */
export function renderQrPng(text: string, options?: QrPngOptions): Buffer {
  const matrix = encodeQrMatrix(text);
  const scale = Math.max(2, Math.min(24, Math.floor(options?.scale ?? 8)));
  const margin = Math.max(2, Math.min(12, Math.floor(options?.margin ?? 4)));

  const modulesCount = matrix.length;
  const dimension = (modulesCount + margin * 2) * scale;
  const stride = 1 + dimension; // 1 byte de filtro PNG (0 = None) + pixels da linha
  const raw = new Uint8Array(dimension * stride);
  raw.fill(255); // fundo branco

  for (let y = 0; y < dimension; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filtro None
    const qrRow = Math.floor(y / scale) - margin;
    if (qrRow < 0 || qrRow >= modulesCount) continue;
    const matrixRow = matrix[qrRow]!;
    for (let mr = 0; mr < modulesCount; mr++) {
      if (!matrixRow[mr]) continue;
      const startX = (mr + margin) * scale;
      raw.fill(0, rowStart + 1 + startX, rowStart + 1 + startX + scale);
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(dimension, 0);
  ihdr.writeUInt32BE(dimension, 4);
  ihdr[8] = 8; // bit depth: 8 bits
  ihdr[9] = 0; // color type: grayscale
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const compressed = deflateSync(raw);
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}
