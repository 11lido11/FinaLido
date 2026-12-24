import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLidoWhatsAppUrl,
  buildQuestionIssueMessage,
  LIDO_WHATSAPP_DIGITS,
  stripStemPreview,
} from './whatsapp';

test('buildLidoWhatsAppUrl uses digits-only wa.me path and encodes message', () => {
  assert.equal(LIDO_WHATSAPP_DIGITS, '201552376153');
  const url = buildLidoWhatsAppUrl('Hello & test?');
  assert.equal(url, 'https://wa.me/201552376153?text=Hello%20%26%20test%3F');
});

test('stripStemPreview removes math delimiters and HTML and caps length cleanly', () => {
  const cleaned = stripStemPreview('What is $$\\text{log}_2(8)$$ + <b>1</b>?');
  assert.equal(cleaned, 'What is log_2(8) + 1 ?');

  const long = 'A'.repeat(120);
  const capped = stripStemPreview(long, 80);
  assert.equal(capped.length, 80);
  assert.ok(capped.endsWith('…'));
});

test('buildQuestionIssueMessage includes required context fields and omits blank notes', () => {
  const msgNoNote = buildQuestionIssueMessage({
    context: {
      subjectTitle: 'Computer Programming 1',
      subjectId: 'computer-programming-1',
      questionId: 'cp-q-42',
      location: 'Quiz',
      stem: 'What does `x++` return?',
    },
    issueTypeLabel: 'Wrong answer',
    note: '   ',
  });

  assert.ok(msgNoNote.includes('FINALIDO — Question Issue Report'));
  assert.ok(msgNoNote.includes('Subject: Computer Programming 1 (computer-programming-1)'));
  assert.ok(msgNoNote.includes('Question ID: cp-q-42'));
  assert.ok(msgNoNote.includes('Context: Quiz'));
  assert.ok(msgNoNote.includes('Issue: Wrong answer'));
  assert.ok(msgNoNote.includes('Preview: What does `x++` return?'));
  assert.ok(!msgNoNote.includes('Note:'));

  const msgWithNote = buildQuestionIssueMessage({
    context: {
      subjectTitle: 'Math 1',
      subjectId: 'math-1',
      questionId: 'm1-q-7',
      location: 'Exam Review',
      stem: 'Evaluate $\\int_0^1 x\\,dx$',
    },
    issueTypeLabel: 'إجابة خاطئة',
    note: 'Option B should be 1/2',
  });
  assert.ok(msgWithNote.includes('Note: Option B should be 1/2'));
  assert.ok(msgWithNote.includes('Issue: إجابة خاطئة'));
});
