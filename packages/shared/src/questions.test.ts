import { describe, expect, it } from 'vitest';
import {
  safeEvaluateMathExpression,
  validateQuestionDraft,
  verifyEqualityExpression,
} from './math-validator.js';
import { AI_QUESTION_MAX_BATCH, generateQuestionsSchema } from './questions.js';

describe('@eduquest/shared Phase 4 Question Schemas & Safe Math Validator', () => {
  it('evaluates arithmetic, fractions, percentages, decimals, and rejects unsafe input without eval()', () => {
    expect(safeEvaluateMathExpression('1/2 + 1/4')).toBeCloseTo(0.75, 6);
    expect(safeEvaluateMathExpression('200 * 25%')).toBeCloseTo(50, 6);
    expect(safeEvaluateMathExpression('3.4 + 2.75')).toBeCloseTo(6.15, 6);
    expect(safeEvaluateMathExpression('(20 - 5) / 3')).toBeCloseTo(5, 6);
    expect(safeEvaluateMathExpression('7^2')).toBeCloseTo(49, 6);
    expect(safeEvaluateMathExpression('process.exit(1)')).toBeNull();
    expect(safeEvaluateMathExpression('10 / 0')).toBeNull();
    expect(verifyEqualityExpression('2/4 = 1/2')).toBe(true);
    expect(verifyEqualityExpression('2/4 = 1/3')).toBe(false);
  });

  it('validates MCQ drafts and catches duplicate options, wrong proposed answers, and multiple correct options', () => {
    const validMcq = validateQuestionDraft('mcq', {
      promptAz: '1/2 + 1/4 cəmini tapın.',
      options: [
        { id: 'A', textAz: '2/6' },
        { id: 'B', textAz: '3/4' },
        { id: 'C', textAz: '1/6' },
        { id: 'D', textAz: '5/4' },
      ],
      correctOptionId: 'B',
      mathExpression: '1/2 + 1/4',
    });
    expect(validMcq.status).toBe('valid');
    expect(validMcq.passed).toBe(true);

    const dupOptions = validateQuestionDraft('mcq', {
      promptAz: '2 + 2 neçədir?',
      options: [
        { id: 'A', textAz: '4' },
        { id: 'B', textAz: '4' },
      ],
      correctOptionId: 'A',
      mathExpression: '2 + 2',
    });
    expect(dupOptions.status).toBe('invalid');

    const equivMultipleCorrect = validateQuestionDraft('mcq', {
      promptAz: '1/2 + 1/4 neçədir?',
      options: [
        { id: 'A', textAz: '3/4' },
        { id: 'B', textAz: '0.75' },
        { id: 'C', textAz: '1/2' },
        { id: 'D', textAz: '1' },
      ],
      correctOptionId: 'A',
      mathExpression: '1/2 + 1/4',
    });
    expect(equivMultipleCorrect.status).toBe('invalid');

    const wrongProposed = validateQuestionDraft('mcq', {
      promptAz: '3 * 4 neçədir?',
      options: [
        { id: 'A', textAz: '10' },
        { id: 'B', textAz: '12' },
      ],
      correctOptionId: 'A',
      mathExpression: '3 * 4',
    });
    expect(wrongProposed.status).toBe('invalid');
  });

  it('validates numeric, true_false, and short_answer drafts', () => {
    expect(
      validateQuestionDraft('numeric', {
        promptAz: '200-ün 25%-i neçədir?',
        numericValue: 50,
        mathExpression: '200 * 25%',
      }).status
    ).toBe('valid');

    expect(
      validateQuestionDraft('numeric', {
        promptAz: '200-ün 25%-i neçədir?',
        numericValue: 40,
        mathExpression: '200 * 25%',
      }).status
    ).toBe('invalid');

    expect(
      validateQuestionDraft('true_false', {
        promptAz: '2/4 və 1/2 bərabər kəsrlərdir.',
        booleanValue: true,
        mathExpression: '2/4 = 1/2',
      }).status
    ).toBe('valid');

    expect(
      validateQuestionDraft('true_false', {
        promptAz: '2/4 və 1/3 bərabər kəsrlərdir.',
        booleanValue: true,
        mathExpression: '2/4 = 1/3',
      }).status
    ).toBe('invalid');

    expect(
      validateQuestionDraft(
        'short_answer',
        {
          promptAz: '"Böyük" sözünün antonimi nədir?',
          acceptedAnswers: ['kiçik'],
        },
        'azerbaijani'
      ).status
    ).toBe('needs_manual_review');
  });

  it('enforces max AI generation batch limit', () => {
    expect(
      generateQuestionsSchema.safeParse({
        gradeLevel: 6,
        subjectSlug: 'mathematics',
        topicId: '00000000-0000-4000-8000-000000000001',
        difficulty: 2,
        count: AI_QUESTION_MAX_BATCH + 1,
        questionType: 'mcq',
        language: 'az',
      }).success
    ).toBe(false);
  });
});
