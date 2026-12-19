export type NumberBase = 2 | 8 | 10 | 16;

export interface DivisionStep {
  dividend: string;
  quotient: string;
  remainder: string;
  digit: string;
}

export interface MultiplicationStep {
  fraction: string;
  product: string;
  integerPart: string;
  digit: string;
}

export interface ExpansionTerm {
  digit: string;
  digitValue: number;
  position: number;
  termText: string;
  contribution: string;
}

export interface GroupChunk {
  bits: string;
  digit: string;
}

export interface BaseConversionResult {
  valid: boolean;
  error?: string;
  outputs: Record<NumberBase, string>;
  isNegative: boolean;
  hasFraction: boolean;
  divisionSteps: Record<Exclude<NumberBase, 10>, DivisionStep[]>;
  multiplicationSteps: Record<Exclude<NumberBase, 10>, MultiplicationStep[]>;
  expansionTerms: ExpansionTerm[];
  binaryToOctalGroups: GroupChunk[];
  binaryToHexGroups: GroupChunk[];
  exactDecimalString: string;
}

const DIGITS = '0123456789ABCDEF';
const MAX_FRACTION_DIGITS = 10;

export function getBaseLabel(base: NumberBase): string {
  switch (base) {
    case 2:
      return 'Binary (Base 2)';
    case 8:
      return 'Octal (Base 8)';
    case 10:
      return 'Decimal (Base 10)';
    case 16:
      return 'Hexadecimal (Base 16)';
  }
}

export function validateBaseInput(
  raw: string,
  base: NumberBase
): { valid: boolean; error?: string; normalized?: string; isNegative?: boolean; intPart?: string; fracPart?: string } {
  const trimmed = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!trimmed) {
    return { valid: false, error: 'Enter a number to convert.' };
  }

  let isNegative = false;
  let body = trimmed;
  if (body.startsWith('-')) {
    isNegative = true;
    body = body.slice(1);
  } else if (body.startsWith('+')) {
    body = body.slice(1);
  }

  if (!body) {
    return { valid: false, error: 'Enter at least one digit.' };
  }

  const parts = body.split('.');
  if (parts.length > 2) {
    return { valid: false, error: 'Use only one decimal point (.).' };
  }

  const intPart = parts[0] || '0';
  const fracPart = parts[1] || '';

  const allowed = DIGITS.slice(0, base);
  for (const ch of intPart + fracPart) {
    if (!allowed.includes(ch)) {
      return {
        valid: false,
        error: `Invalid digit "${ch}" for ${getBaseLabel(base)}. Allowed: ${allowed.split('').join(', ')}.`,
      };
    }
  }

  return {
    valid: true,
    normalized: `${isNegative ? '-' : ''}${intPart}${fracPart ? `.${fracPart}` : ''}`,
    isNegative,
    intPart,
    fracPart,
  };
}

function parseBigIntInBase(digitsStr: string, base: NumberBase): bigint {
  const b = BigInt(base);
  let acc = 0n;
  for (const ch of digitsStr) {
    acc = acc * b + BigInt(DIGITS.indexOf(ch));
  }
  return acc;
}

function formatBigIntInBase(value: bigint, base: NumberBase): string {
  if (value === 0n) return '0';
  const b = BigInt(base);
  let v = value;
  let out = '';
  while (v > 0n) {
    const rem = Number(v % b);
    out = DIGITS[rem] + out;
    v /= b;
  }
  return out;
}

function buildDivisionSteps(intValue: bigint, targetBase: Exclude<NumberBase, 10>): DivisionStep[] {
  if (intValue === 0n) {
    return [{ dividend: '0', quotient: '0', remainder: '0', digit: '0' }];
  }
  const b = BigInt(targetBase);
  const steps: DivisionStep[] = [];
  let current = intValue;
  let safety = 0;
  while (current > 0n && safety < 256) {
    const q = current / b;
    const r = Number(current % b);
    steps.push({
      dividend: current.toString(),
      quotient: q.toString(),
      remainder: String(r),
      digit: DIGITS[r],
    });
    current = q;
    safety += 1;
  }
  return steps;
}

function convertFractionRational(
  fracStr: string,
  fromBase: NumberBase,
  toBase: NumberBase,
  maxDigits = MAX_FRACTION_DIGITS
): { digits: string; steps: MultiplicationStep[] } {
  if (!fracStr || /^0+$/.test(fracStr)) {
    return { digits: '', steps: [] };
  }
  const fb = BigInt(fromBase);
  let num = 0n;
  let den = 1n;
  for (const ch of fracStr) {
    num = num * fb + BigInt(DIGITS.indexOf(ch));
    den *= fb;
  }

  const tb = BigInt(toBase);
  let digits = '';
  const steps: MultiplicationStep[] = [];
  for (let i = 0; i < maxDigits && num !== 0n; i += 1) {
    const prevDec = formatRationalSample(num, den);
    const prod = num * tb;
    const intDigit = Number(prod / den);
    const rem = prod % den;
    const dChar = DIGITS[intDigit];
    const prodDec = formatRationalSample(prod, den);
    steps.push({
      fraction: prevDec,
      product: prodDec,
      integerPart: String(intDigit),
      digit: dChar,
    });
    digits += dChar;
    num = rem;
  }
  return { digits, steps };
}

function formatRationalSample(num: bigint, den: bigint): string {
  const intPart = num / den;
  let rem = num % den;
  let frac = '';
  for (let i = 0; i < 6 && rem > 0n; i += 1) {
    rem *= 10n;
    frac += (rem / den).toString();
    rem %= den;
  }
  return frac ? `${intPart}.${frac}` : intPart.toString();
}

function buildBitGroups(binaryStr: string, groupSize: 3 | 4): GroupChunk[] {
  const clean = binaryStr.replace(/^0+/, '') || '0';
  const rem = clean.length % groupSize;
  const padded = rem === 0 ? clean : '0'.repeat(groupSize - rem) + clean;
  const chunks: GroupChunk[] = [];
  for (let i = 0; i < padded.length; i += groupSize) {
    const bits = padded.slice(i, i + groupSize);
    const val = parseInt(bits, 2);
    chunks.push({ bits, digit: DIGITS[val] });
  }
  return chunks;
}

export function convertBaseValue(raw: string, fromBase: NumberBase): BaseConversionResult {
  const check = validateBaseInput(raw, fromBase);
  if (!check.valid || !check.intPart) {
    return {
      valid: false,
      error: check.error,
      outputs: { 2: '', 8: '', 10: '', 16: '' },
      isNegative: false,
      hasFraction: false,
      divisionSteps: { 2: [], 8: [], 16: [] },
      multiplicationSteps: { 2: [], 8: [], 16: [] },
      expansionTerms: [],
      binaryToOctalGroups: [],
      binaryToHexGroups: [],
      exactDecimalString: '',
    };
  }

  const intPart = check.intPart;
  const fracPart = check.fracPart ?? '';
  const isNegative = Boolean(check.isNegative);
  const intBig = parseBigIntInBase(intPart, fromBase);
  const sign = isNegative && (intBig !== 0n || !/^0*$/.test(fracPart)) ? '-' : '';

  const int2 = formatBigIntInBase(intBig, 2);
  const int8 = formatBigIntInBase(intBig, 8);
  const int10 = intBig.toString(10);
  const int16 = formatBigIntInBase(intBig, 16);

  const frac2Res = convertFractionRational(fracPart, fromBase, 2, MAX_FRACTION_DIGITS);
  const frac8Res = convertFractionRational(fracPart, fromBase, 8, MAX_FRACTION_DIGITS);
  const frac10Res = convertFractionRational(fracPart, fromBase, 10, MAX_FRACTION_DIGITS);
  const frac16Res = convertFractionRational(fracPart, fromBase, 16, MAX_FRACTION_DIGITS);

  const joinNum = (i: string, f: string) => `${sign}${i}${f ? `.${f}` : ''}`;

  // Expansion terms (fromBase -> Decimal)
  const expansionTerms: ExpansionTerm[] = [];
  const trimmedInt = intPart.replace(/^0+(?=\d)/, '') || '0';
  for (let i = 0; i < trimmedInt.length; i += 1) {
    const digit = trimmedInt[i];
    const digitValue = DIGITS.indexOf(digit);
    const pos = trimmedInt.length - 1 - i;
    const contrib = BigInt(digitValue) * BigInt(fromBase) ** BigInt(pos);
    expansionTerms.push({
      digit,
      digitValue,
      position: pos,
      termText: `${digitValue} × ${fromBase}^${pos}`,
      contribution: contrib.toString(),
    });
  }
  for (let i = 0; i < fracPart.length; i += 1) {
    const digit = fracPart[i];
    const digitValue = DIGITS.indexOf(digit);
    const pos = -(i + 1);
    const contribNum = digitValue * Math.pow(fromBase, pos);
    expansionTerms.push({
      digit,
      digitValue,
      position: pos,
      termText: `${digitValue} × ${fromBase}^(${pos})`,
      contribution: Number.isFinite(contribNum) ? String(Number(contribNum.toFixed(10))) : '0',
    });
  }

  return {
    valid: true,
    outputs: {
      2: joinNum(int2, frac2Res.digits),
      8: joinNum(int8, frac8Res.digits),
      10: joinNum(int10, frac10Res.digits),
      16: joinNum(int16, frac16Res.digits),
    },
    isNegative: Boolean(sign),
    hasFraction: fracPart.length > 0 && !/^0+$/.test(fracPart),
    divisionSteps: {
      2: buildDivisionSteps(intBig, 2),
      8: buildDivisionSteps(intBig, 8),
      16: buildDivisionSteps(intBig, 16),
    },
    multiplicationSteps: {
      2: frac2Res.steps,
      8: frac8Res.steps,
      16: frac16Res.steps,
    },
    expansionTerms,
    binaryToOctalGroups: buildBitGroups(int2, 3),
    binaryToHexGroups: buildBitGroups(int2, 4),
    exactDecimalString: joinNum(int10, frac10Res.digits),
  };
}

// ---------- Binary Addition & 2's Complement Calculator ----------

export const BIT_WIDTH_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 12, 16] as const;

export interface BinaryCalcResult {
  valid: boolean;
  error?: string;
  width: number;
  op: 'add' | 'sub';
  paddedA: string;
  paddedB: string;
  onesComplementB?: string;
  twosComplementB?: string;
  effectiveB: string;
  carryRow: string; // N bits shown above columns
  carryOut: '0' | '1';
  rawResult: string; // N bits (after discarding carry-out)
  fullResultWithCarry: string; // N+1 bits
  signedOverflow: boolean;
  unsignedOverflow: boolean;
  // Course-convention interpretation
  isNegativeResult: boolean;
  magnitudeBits: string;
  decimalResult: number;
  octalResult: string;
  hexResult: string;
  signedA: number;
  signedB: number;
  unsignedA: number;
  unsignedB: number;
  twosVerificationOnes?: string;
  twosVerificationTwos?: string;
}

function flipBits(bits: string): string {
  return bits
    .split('')
    .map((b) => (b === '0' ? '1' : '0'))
    .join('');
}

function addBinaryStrings(a: string, b: string): { sum: string; carries: string; carryOut: '0' | '1' } {
  const n = a.length;
  let carry = 0;
  const sumArr = new Array<string>(n);
  const carryArr = new Array<string>(n).fill('0');
  for (let i = n - 1; i >= 0; i -= 1) {
    carryArr[i] = carry ? '1' : '0';
    const bitA = a[i] === '1' ? 1 : 0;
    const bitB = b[i] === '1' ? 1 : 0;
    const total = bitA + bitB + carry;
    sumArr[i] = String(total % 2);
    carry = total >= 2 ? 1 : 0;
  }
  return {
    sum: sumArr.join(''),
    carries: carryArr.join(''),
    carryOut: carry ? '1' : '0',
  };
}

function bitsToSigned(bits: string): number {
  const n = bits.length;
  const unsigned = parseInt(bits, 2);
  if (bits[0] === '1') {
    return unsigned - Math.pow(2, n);
  }
  return unsigned;
}

export function calculateBinaryOp(
  rawA: string,
  rawB: string,
  op: 'add' | 'sub',
  width: number
): BinaryCalcResult {
  const a = rawA.trim().replace(/\s+/g, '');
  const b = rawB.trim().replace(/\s+/g, '');

  const fail = (error: string): BinaryCalcResult => ({
    valid: false,
    error,
    width,
    op,
    paddedA: '',
    paddedB: '',
    effectiveB: '',
    carryRow: '',
    carryOut: '0',
    rawResult: '',
    fullResultWithCarry: '',
    signedOverflow: false,
    unsignedOverflow: false,
    isNegativeResult: false,
    magnitudeBits: '',
    decimalResult: 0,
    octalResult: '',
    hexResult: '',
    signedA: 0,
    signedB: 0,
    unsignedA: 0,
    unsignedB: 0,
  });

  if (!a || !b) return fail('Enter both binary operands.');
  if (!/^[01]+$/.test(a)) return fail(`Operand A "${a}" is not valid binary (use 0 and 1 only).`);
  if (!/^[01]+$/.test(b)) return fail(`Operand B "${b}" is not valid binary (use 0 and 1 only).`);

  const trimmedA = a.replace(/^0+(?=[01])/, '');
  const trimmedB = b.replace(/^0+(?=[01])/, '');

  if (a.length > width || trimmedA.length > width) {
    return fail(`NOT VALID (Operand A exceeds ${width} bits)`);
  }
  if (b.length > width || trimmedB.length > width) {
    return fail(`NOT VALID (Operand B exceeds ${width} bits)`);
  }

  const paddedA = a.padStart(width, '0');
  const paddedB = b.padStart(width, '0');

  let onesComplementB: string | undefined;
  let twosComplementB: string | undefined;
  let effectiveB = paddedB;

  if (op === 'sub') {
    onesComplementB = flipBits(paddedB);
    const oneBits = '1'.padStart(width, '0');
    twosComplementB = addBinaryStrings(onesComplementB, oneBits).sum;
    effectiveB = twosComplementB;
  }

  const { sum, carries, carryOut } = addBinaryStrings(paddedA, effectiveB);
  const fullResultWithCarry = `${carryOut}${sum}`;

  const unsignedA = parseInt(paddedA, 2);
  const unsignedB = parseInt(paddedB, 2);
  const signedA = bitsToSigned(paddedA);
  const signedB = bitsToSigned(paddedB);

  const unsignedOverflow = op === 'add' && carryOut === '1';
  const signedOverflow =
    op === 'add'
      ? paddedA[0] === paddedB[0] && sum[0] !== paddedA[0]
      : paddedA[0] !== paddedB[0] && sum[0] !== paddedA[0];

  let isNegativeResult = false;
  let magnitudeBits = sum;
  let twosVerificationOnes: string | undefined;
  let twosVerificationTwos: string | undefined;
  let decimalResult = parseInt(sum, 2);

  if (op === 'sub') {
    if (carryOut === '1') {
      // Positive result: discard carry-out
      isNegativeResult = false;
      magnitudeBits = sum;
      decimalResult = parseInt(sum, 2);
    } else {
      // Negative result in unsigned 2's complement subtraction method:
      // take 2's complement of sum to find magnitude
      isNegativeResult = true;
      twosVerificationOnes = flipBits(sum);
      twosVerificationTwos = addBinaryStrings(twosVerificationOnes, '1'.padStart(width, '0')).sum;
      magnitudeBits = twosVerificationTwos;
      decimalResult = -parseInt(twosVerificationTwos, 2);
    }
  } else {
    decimalResult = parseInt(fullResultWithCarry, 2);
  }

  const absMag = Math.abs(decimalResult);
  const signPrefix = decimalResult < 0 ? '-' : '';

  return {
    valid: true,
    width,
    op,
    paddedA,
    paddedB,
    onesComplementB,
    twosComplementB,
    effectiveB,
    carryRow: carries,
    carryOut,
    rawResult: sum,
    fullResultWithCarry,
    signedOverflow,
    unsignedOverflow,
    isNegativeResult,
    magnitudeBits,
    decimalResult,
    octalResult: `${signPrefix}${absMag.toString(8)}`,
    hexResult: `${signPrefix}${absMag.toString(16).toUpperCase()}`,
    signedA,
    signedB,
    unsignedA,
    unsignedB,
    twosVerificationOnes,
    twosVerificationTwos,
  };
}

// ---------- Entropy & Huffman Tree Visualizer ----------

export type EncodingScheme = 'fixed' | 'ascii7' | 'ascii8' | 'unicode32';

export interface SymbolInputRow {
  symbol: string;
  count: number;
}

export interface HuffmanSymbolStats {
  symbol: string;
  displayLabel: string;
  count: number;
  probability: number;
  selfInfo: number; // log2(1/p)
  code: string;
  codeLength: number;
}

export interface HuffmanNode {
  id: string;
  label: string;
  symbol?: string;
  weight: number;
  left?: HuffmanNode;
  right?: HuffmanNode;
  orderCreated: number;
}

export interface HuffmanLayoutNode {
  id: string;
  label: string;
  symbol?: string;
  weight: number;
  isLeaf: boolean;
  x: number;
  y: number;
}

export interface HuffmanLayoutEdge {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  bit: '0' | '1';
}

export interface HuffmanAnalysis {
  valid: boolean;
  error?: string;
  totalCount: number;
  uniqueCount: number;
  rows: HuffmanSymbolStats[];
  entropy: number;
  rawFixedBits: number; // log2(N)
  ceilFixedBits: number; // ceil(log2(N))
  redundancy: number; // log2(N) - H
  avgHuffmanLength: number;
  originalBitsPerSymbol: number;
  originalTotalBits: number;
  compressedTotalBits: number;
  compressionRatioPct: number; // (1 - compressed / original) * 100
  encodedSample?: string;
  root: HuffmanNode | null;
  layoutNodes: HuffmanLayoutNode[];
  layoutEdges: HuffmanLayoutEdge[];
  svgWidth: number;
  svgHeight: number;
}

export function formatVisibleSymbol(symbol: string): string {
  if (symbol === ' ') return '␠ (space)';
  if (symbol === '\n') return '↵ (newline)';
  if (symbol === '\t') return '⇥ (tab)';
  return symbol;
}

export function countSymbolsFromString(input: string, caseSensitive: boolean): SymbolInputRow[] {
  const counts = new Map<string, number>();
  const source = caseSensitive ? input : input.toUpperCase();
  for (const ch of source) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([symbol, count]) => ({ symbol, count }))
    .sort((a, b) => b.count - a.count || a.symbol.localeCompare(b.symbol));
}

export function analyzeHuffman(
  inputRows: readonly SymbolInputRow[],
  options: {
    encoding?: EncodingScheme;
    fileSizeKB?: number | null;
    rawString?: string;
    caseSensitive?: boolean;
  } = {}
): HuffmanAnalysis {
  const filtered = inputRows
    .map((r) => ({ symbol: r.symbol, count: Number(r.count) }))
    .filter((r) => r.symbol.length > 0 && Number.isFinite(r.count) && r.count > 0);

  if (filtered.length === 0) {
    return {
      valid: false,
      error: 'Add at least one symbol with a positive count or frequency.',
      totalCount: 0,
      uniqueCount: 0,
      rows: [],
      entropy: 0,
      rawFixedBits: 0,
      ceilFixedBits: 0,
      redundancy: 0,
      avgHuffmanLength: 0,
      originalBitsPerSymbol: 0,
      originalTotalBits: 0,
      compressedTotalBits: 0,
      compressionRatioPct: 0,
      root: null,
      layoutNodes: [],
      layoutEdges: [],
      svgWidth: 400,
      svgHeight: 200,
    };
  }

  const totalCount = filtered.reduce((s, r) => s + r.count, 0);
  const uniqueCount = filtered.length;

  // Deterministic Huffman build: sort ascending by weight, then orderCreated, then label
  let seq = 0;
  const nodes: HuffmanNode[] = filtered
    .slice()
    .sort((a, b) => a.count - b.count || a.symbol.localeCompare(b.symbol))
    .map((r) => ({
      id: `n_${seq}`,
      label: r.symbol,
      symbol: r.symbol,
      weight: r.count,
      orderCreated: seq++,
    }));

  while (nodes.length > 1) {
    nodes.sort((a, b) => a.weight - b.weight || a.orderCreated - b.orderCreated);
    const left = nodes.shift()!;
    const right = nodes.shift()!;
    nodes.push({
      id: `n_${seq}`,
      label: `${Number((left.weight + right.weight).toFixed(4))}`,
      weight: left.weight + right.weight,
      left,
      right,
      orderCreated: seq++,
    });
  }

  const root = nodes[0];
  const codeMap = new Map<string, string>();
  const assignCodes = (node: HuffmanNode, prefix: string) => {
    if (!node.left && !node.right && node.symbol !== undefined) {
      codeMap.set(node.symbol, prefix || '0');
      return;
    }
    if (node.left) assignCodes(node.left, `${prefix}0`);
    if (node.right) assignCodes(node.right, `${prefix}1`);
  };
  assignCodes(root, '');

  const rows: HuffmanSymbolStats[] = filtered
    .map((r) => {
      const probability = r.count / totalCount;
      const selfInfo = probability > 0 ? Math.log2(1 / probability) : 0;
      const code = codeMap.get(r.symbol) ?? '0';
      return {
        symbol: r.symbol,
        displayLabel: formatVisibleSymbol(r.symbol),
        count: r.count,
        probability,
        selfInfo,
        code,
        codeLength: code.length,
      };
    })
    .sort((a, b) => b.count - a.count || a.codeLength - b.codeLength || a.symbol.localeCompare(b.symbol));

  const entropy = rows.reduce((sum, r) => sum + r.probability * r.selfInfo, 0);
  const rawFixedBits = uniqueCount > 1 ? Math.log2(uniqueCount) : 1;
  const ceilFixedBits = uniqueCount > 1 ? Math.ceil(Math.log2(uniqueCount)) : 1;
  const redundancy = Math.max(0, rawFixedBits - entropy);
  const avgHuffmanLength = rows.reduce((sum, r) => sum + r.probability * r.codeLength, 0);

  const encoding = options.encoding ?? 'fixed';
  const originalBitsPerSymbol =
    encoding === 'ascii7'
      ? 7
      : encoding === 'ascii8'
      ? 8
      : encoding === 'unicode32'
      ? 32
      : ceilFixedBits;

  const hasFileSize = typeof options.fileSizeKB === 'number' && options.fileSizeKB > 0;
  const originalTotalBits = hasFileSize
    ? options.fileSizeKB! * 1024 * 8
    : totalCount * originalBitsPerSymbol;

  const compressedTotalBits = hasFileSize
    ? (originalTotalBits / Math.max(1, originalBitsPerSymbol)) * avgHuffmanLength
    : rows.reduce((sum, r) => sum + r.count * r.codeLength, 0);

  const compressionRatioPct =
    originalTotalBits > 0 ? ((originalTotalBits - compressedTotalBits) / originalTotalBits) * 100 : 0;

  let encodedSample: string | undefined;
  if (options.rawString && options.rawString.length > 0 && options.rawString.length <= 120) {
    const src = options.caseSensitive ? options.rawString : options.rawString.toUpperCase();
    encodedSample = src
      .split('')
      .map((ch) => codeMap.get(ch) ?? '')
      .join(' ');
  }

  // Tidy tree layout (in-order leaf spacing)
  const leafSpacing = 84;
  const levelHeight = 88;
  const padX = 56;
  const padY = 50;

  let leafCounter = 0;
  const nodePositions = new Map<string, { x: number; y: number }>();
  let maxDepth = 0;

  const computePos = (node: HuffmanNode, depth: number): number => {
    if (depth > maxDepth) maxDepth = depth;
    const y = padY + depth * levelHeight;
    if (!node.left && !node.right) {
      const x = padX + leafCounter * leafSpacing;
      leafCounter += 1;
      nodePositions.set(node.id, { x, y });
      return x;
    }
    const leftX = node.left ? computePos(node.left, depth + 1) : padX;
    const rightX = node.right ? computePos(node.right, depth + 1) : leftX;
    const x = (leftX + rightX) / 2;
    nodePositions.set(node.id, { x, y });
    return x;
  };
  computePos(root, 0);

  const layoutNodes: HuffmanLayoutNode[] = [];
  const layoutEdges: HuffmanLayoutEdge[] = [];

  const collect = (node: HuffmanNode) => {
    const pos = nodePositions.get(node.id)!;
    const isLeaf = !node.left && !node.right;
    layoutNodes.push({
      id: node.id,
      label: isLeaf ? formatVisibleSymbol(node.symbol ?? node.label) : node.label,
      symbol: node.symbol,
      weight: Number(node.weight.toFixed(4)),
      isLeaf,
      x: pos.x,
      y: pos.y,
    });
    if (node.left) {
      const lPos = nodePositions.get(node.left.id)!;
      layoutEdges.push({ fromX: pos.x, fromY: pos.y, toX: lPos.x, toY: lPos.y, bit: '0' });
      collect(node.left);
    }
    if (node.right) {
      const rPos = nodePositions.get(node.right.id)!;
      layoutEdges.push({ fromX: pos.x, fromY: pos.y, toX: rPos.x, toY: rPos.y, bit: '1' });
      collect(node.right);
    }
  };
  collect(root);

  const svgWidth = Math.max(360, padX * 2 + Math.max(1, leafCounter - 1) * leafSpacing);
  const svgHeight = Math.max(220, padY * 2 + maxDepth * levelHeight + 16);

  return {
    valid: true,
    totalCount,
    uniqueCount,
    rows,
    entropy,
    rawFixedBits,
    ceilFixedBits,
    redundancy,
    avgHuffmanLength,
    originalBitsPerSymbol,
    originalTotalBits,
    compressedTotalBits,
    compressionRatioPct,
    encodedSample,
    root,
    layoutNodes,
    layoutEdges,
    svgWidth,
    svgHeight,
  };
}
