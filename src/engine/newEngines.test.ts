import test from 'node:test';
import assert from 'node:assert/strict';
import { applyMistakeVaultUpdate, type MistakeVaultMap } from './mistakeVault.ts';
import {
  analyzeHuffman,
  calculateBinaryOp,
  convertBaseValue,
  countSymbolsFromString,
} from './computingLab.ts';

test('Mistake Vault: miss adds, resets streak, and 2 consecutive corrects graduate', () => {
  let vault: MistakeVaultMap = {};

  // First miss adds entry with wrongCount=1, streak=0
  const r1 = applyMistakeVaultUpdate(vault, {
    questionId: 'q1',
    subjectId: 'sub1',
    skillId: 'sk1',
    isCorrect: false,
    userAnswer: 'wrong1',
  });
  assert.equal(r1.added, true);
  assert.equal(r1.graduated, false);
  assert.equal(r1.vault.q1.wrongCount, 1);
  assert.equal(r1.vault.q1.consecutiveCorrectAfterMiss, 0);
  vault = r1.vault;

  // One right answer increments streak to 1 (not yet graduated)
  const r2 = applyMistakeVaultUpdate(vault, {
    questionId: 'q1',
    subjectId: 'sub1',
    skillId: 'sk1',
    isCorrect: true,
    userAnswer: 'right',
  });
  assert.equal(r2.graduated, false);
  assert.equal(r2.vault.q1.consecutiveCorrectAfterMiss, 1);
  vault = r2.vault;

  // Missing again resets streak back to 0 and bumps wrongCount to 2
  const r3 = applyMistakeVaultUpdate(vault, {
    questionId: 'q1',
    subjectId: 'sub1',
    skillId: 'sk1',
    isCorrect: false,
    userAnswer: 'wrong2',
  });
  assert.equal(r3.added, false);
  assert.equal(r3.graduated, false);
  assert.equal(r3.vault.q1.wrongCount, 2);
  assert.equal(r3.vault.q1.consecutiveCorrectAfterMiss, 0);
  vault = r3.vault;

  // Two consecutive correct answers graduate and remove the entry
  const r4 = applyMistakeVaultUpdate(vault, {
    questionId: 'q1',
    subjectId: 'sub1',
    skillId: 'sk1',
    isCorrect: true,
    userAnswer: 'right',
  });
  assert.equal(r4.graduated, false);
  const r5 = applyMistakeVaultUpdate(r4.vault, {
    questionId: 'q1',
    subjectId: 'sub1',
    skillId: 'sk1',
    isCorrect: true,
    userAnswer: 'right',
  });
  assert.equal(r5.graduated, true);
  assert.equal(r5.vault.q1, undefined);

  // Correct answer on unvaulted question is a safe no-op
  const r6 = applyMistakeVaultUpdate(r5.vault, {
    questionId: 'q999',
    subjectId: 'sub1',
    skillId: 'sk1',
    isCorrect: true,
    userAnswer: 'right',
  });
  assert.equal(r6.vault, r5.vault);
  assert.equal(r6.graduated, false);
});

test('Base Converter: integers, fractions, BigInt, validation & bit grouping', () => {
  const dec = convertBaseValue('255.625', 10);
  assert.equal(dec.valid, true);
  assert.equal(dec.outputs[2], '11111111.101');
  assert.equal(dec.outputs[8], '377.5');
  assert.equal(dec.outputs[16], 'FF.A');
  assert.equal(dec.binaryToHexGroups.length, 2);
  assert.deepEqual(
    dec.binaryToHexGroups.map((g) => g.digit),
    ['F', 'F']
  );

  // Large BigInt precision check (exceeds Number.MAX_SAFE_INTEGER)
  const big = convertBaseValue('1234567890123456789012345', 10);
  assert.equal(big.valid, true);
  const roundTrip = convertBaseValue(big.outputs[16], 16);
  assert.equal(roundTrip.outputs[10], '1234567890123456789012345');

  // Strict per-base validation
  const badBin = convertBaseValue('1021', 2);
  assert.equal(badBin.valid, false);
  assert.match(badBin.error ?? '', /Invalid digit "2"/);

  const badOct = convertBaseValue('89', 8);
  assert.equal(badOct.valid, false);
});

test('Binary Calculator: bit-width validation, addition overflow, 2s complement subtraction', () => {
  // Exceeds bit width
  const tooWide = calculateBinaryOp('10110', '0011', 'add', 4);
  assert.equal(tooWide.valid, false);
  assert.match(tooWide.error ?? '', /NOT VALID/);

  // Addition with unsigned & signed overflow (0111 + 0101 = 1100 in 4 bits)
  const ovf = calculateBinaryOp('0111', '0101', 'add', 4);
  assert.equal(ovf.valid, true);
  assert.equal(ovf.rawResult, '1100');
  assert.equal(ovf.carryOut, '0');
  assert.equal(ovf.unsignedOverflow, false);
  assert.equal(ovf.signedOverflow, true);
  assert.equal(ovf.decimalResult, 12);

  // Subtraction positive (carry-out = 1 discard): 1011 (11) - 0110 (6) = 0101 (5)
  const posSub = calculateBinaryOp('1011', '0110', 'sub', 4);
  assert.equal(posSub.valid, true);
  assert.equal(posSub.carryOut, '1');
  assert.equal(posSub.isNegativeResult, false);
  assert.equal(posSub.rawResult, '0101');
  assert.equal(posSub.decimalResult, 5);

  // Subtraction negative (carry-out = 0 -> 2s comp magnitude): 0101 (5) - 1010 (10) = -5
  const negSub = calculateBinaryOp('0101', '1010', 'sub', 4);
  assert.equal(negSub.valid, true);
  assert.equal(negSub.carryOut, '0');
  assert.equal(negSub.isNegativeResult, true);
  assert.equal(negSub.magnitudeBits, '0101');
  assert.equal(negSub.decimalResult, -5);
  assert.equal(negSub.hexResult, '-5');
});

test('Entropy & Huffman: AABBCDDDCAD, case-sensitivity, O vs 0, and prefix-free codes', () => {
  const rows = countSymbolsFromString('AABBCDDDCAD', true);
  const res = analyzeHuffman(rows, { rawString: 'AABBCDDDCAD', caseSensitive: true });
  assert.equal(res.valid, true);
  assert.equal(res.totalCount, 11);
  assert.equal(res.uniqueCount, 4);
  assert.equal(res.ceilFixedBits, 2);
  assert.ok(res.entropy > 1.8 && res.entropy < 2.0);
  assert.ok(res.avgHuffmanLength >= res.entropy - 1e-9);
  assert.equal(res.layoutNodes.length, 7); // 4 leaves + 3 internal nodes
  assert.equal(res.layoutEdges.length, 6);

  // Letter O vs Digit 0 stay strictly distinct
  const oZero = countSymbolsFromString('O0OO0', true);
  assert.equal(oZero.length, 2);

  // Verify prefix-free property
  const codes = res.rows.map((r) => r.code);
  for (let i = 0; i < codes.length; i += 1) {
    for (let j = 0; j < codes.length; j += 1) {
      if (i !== j) {
        assert.equal(
          codes[j].startsWith(codes[i]),
          false,
          `Code ${codes[i]} should not prefix ${codes[j]}`
        );
      }
    }
  }
});
