/** Anchos de barras y espacios de los símbolos 0 a 106 de Code 128. */
const PATTERNS = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];

const START_B = 104;
const START_C = 105;
const STOP = 106;
const CHECKSUM_MODULO = 103;
const ASCII_OFFSET = 32;
const LAST_ASCII = 126;
const QUIET_ZONE = 10;
const MIN_DIGITS_FOR_C = 4;

export type Code128Barcode = {
  /** Ancho total en módulos, incluidas las zonas de silencio. */
  width: number;
  bars: { x: number; width: number }[];
};

export function canEncodeCode128(value: string): boolean {
  if (!value) return false;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < ASCII_OFFSET || code > LAST_ASCII) return false;
  }
  return true;
}

export function code128Symbols(value: string): number[] {
  if (!canEncodeCode128(value)) {
    throw new Error("El código contiene caracteres que Code 128 no admite.");
  }
  const numeric = value.length >= MIN_DIGITS_FOR_C && value.length % 2 === 0 && /^\d+$/.test(value);
  const symbols = [numeric ? START_C : START_B];
  if (numeric) {
    for (let i = 0; i < value.length; i += 2) symbols.push(Number(value.slice(i, i + 2)));
  } else {
    for (let i = 0; i < value.length; i++) symbols.push(value.charCodeAt(i) - ASCII_OFFSET);
  }
  const checksum = symbols.reduce((sum, symbol, index) => sum + symbol * Math.max(index, 1), 0) % CHECKSUM_MODULO;
  return [...symbols, checksum, STOP];
}

export function encodeCode128(value: string): Code128Barcode {
  const bars: Code128Barcode["bars"] = [];
  let x = QUIET_ZONE;
  for (const symbol of code128Symbols(value)) {
    const pattern = PATTERNS[symbol];
    for (let i = 0; i < pattern.length; i++) {
      const width = Number(pattern[i]);
      if (i % 2 === 0) bars.push({ x, width });
      x += width;
    }
  }
  return { width: x + QUIET_ZONE, bars };
}
