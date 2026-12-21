import type { DraftPayloadInput, QuestionType, ValidationStatus } from './questions.js';

/**
 * Deterministic Safe Mathematical Expression Evaluator (NO eval(), NO Function()).
 * Supports: +, -, *, /, ^, parentheses, unary +/-, integers, decimals,
 * percentages (e.g. "25%"), and fractions (e.g. "1/2 + 1/4").
 */
type Token =
  | { type: 'number'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenize(raw: string): Token[] | null {
  const input = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/,/g, '.')
    .replace(/\s+/g, '');

  if (input.length === 0 || input.length > 200) return null;

  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (!ch) break;

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length) {
        const c = input[i];
        if (!c) break;
        if (c >= '0' && c <= '9') {
          numStr += c;
          i++;
        } else if (c === '.' && dotCount === 0) {
          dotCount++;
          numStr += c;
          i++;
        } else {
          break;
        }
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) return null;
      // Optional trailing '%' converts number to fraction of 100 (e.g. 25% -> 0.25)
      if (input[i] === '%') {
        i++;
        tokens.push({ type: 'number', value: value / 100 });
      } else {
        tokens.push({ type: 'number', value });
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    return null;
  }

  return tokens;
}

export function safeEvaluateMathExpression(expr: string): number | null {
  const tokens = tokenize(expr);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token | undefined => tokens[pos++];

  function parseExpression(): number | null {
    let left = parseTerm();
    if (left === null) return null;

    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const right = parseTerm();
        if (right === null) return null;
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return Number.isFinite(left) ? left : null;
  }

  function parseTerm(): number | null {
    let left = parsePower();
    if (left === null) return null;

    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        consume();
        const right = parsePower();
        if (right === null) return null;
        if (tok.value === '/') {
          if (Math.abs(right) < 1e-12) return null;
          left = left / right;
        } else {
          left = left * right;
        }
      } else {
        break;
      }
    }
    return Number.isFinite(left) ? left : null;
  }

  function parsePower(): number | null {
    let base = parseUnary();
    if (base === null) return null;

    const tok = peek();
    if (tok && tok.type === 'op' && tok.value === '^') {
      consume();
      const exp = parsePower();
      if (exp === null || Math.abs(exp) > 100) return null;
      base = Math.pow(base, exp);
    }
    return Number.isFinite(base) ? base : null;
  }

  function parseUnary(): number | null {
    const tok = peek();
    if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      consume();
      const operand = parseUnary();
      if (operand === null) return null;
      return tok.value === '-' ? -operand : operand;
    }
    return parsePrimary();
  }

  function parsePrimary(): number | null {
    const tok = consume();
    if (!tok) return null;
    if (tok.type === 'number') return tok.value;
    if (tok.type === 'lparen') {
      const val = parseExpression();
      const closing = consume();
      if (val === null || !closing || closing.type !== 'rparen') return null;
      return val;
    }
    return null;
  }

  const result = parseExpression();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) return null;
  return result;
}

/**
 * Evaluates an equality expression like "2/4 = 1/2" or "3*4 = 12".
 * Returns true if both sides match within tolerance, false if mismatch, null if unparseable.
 */
export function verifyEqualityExpression(expr: string, tolerance = 1e-6): boolean | null {
  const parts = expr.split('=');
  if (parts.length !== 2) return null;
  const left = safeEvaluateMathExpression(parts[0] ?? '');
  const right = safeEvaluateMathExpression(parts[1] ?? '');
  if (left === null || right === null) return null;
  return Math.abs(left - right) <= tolerance;
}

/**
 * Parses simple numeric or fraction strings such as "3/4", "0.75", "50%", "-5".
 */
export function parseNumericCandidate(text: string): number | null {
  const cleaned = text.trim();
  if (cleaned.length === 0) return null;
  return safeEvaluateMathExpression(cleaned);
}

export interface QuestionValidationResult {
  passed: boolean;
  status: ValidationStatus;
  notes: string[];
}

export function validateQuestionDraft(
  questionType: QuestionType,
  payload: DraftPayloadInput,
  subjectSlug = 'mathematics'
): QuestionValidationResult {
  const notes: string[] = [];

  if (!payload.promptAz || payload.promptAz.trim().length < 5) {
    return {
      passed: false,
      status: 'invalid',
      notes: ['Sual mətni çox qısadır və ya boşdur.'],
    };
  }

  if (questionType === 'mcq') {
    const options = payload.options ?? [];
    if (options.length < 2) {
      return {
        passed: false,
        status: 'invalid',
        notes: ['Çoxseçimli sualda ən azı 2 variant olmalıdır.'],
      };
    }

    const ids = new Set<string>();
    const texts = new Set<string>();
    for (const opt of options) {
      const idKey = opt.id.trim().toLowerCase();
      const textKey = opt.textAz.trim().toLowerCase();
      if (ids.has(idKey)) {
        return {
          passed: false,
          status: 'invalid',
          notes: [`Təkrarlanan variant ID-si aşkarlandı: "${opt.id}".`],
        };
      }
      if (texts.has(textKey)) {
        return {
          passed: false,
          status: 'invalid',
          notes: [`Təkrarlanan variant mətni aşkarlandı: "${opt.textAz}".`],
        };
      }
      ids.add(idKey);
      texts.add(textKey);
    }

    const correctOpt = options.find((o) => o.id === payload.correctOptionId);
    if (!correctOpt) {
      return {
        passed: false,
        status: 'invalid',
        notes: ['Təklif olunan düzgün cavab variantlar arasında tapılmadı.'],
      };
    }

    if (payload.mathExpression && subjectSlug === 'mathematics') {
      const expected = safeEvaluateMathExpression(payload.mathExpression);
      if (expected === null) {
        notes.push('Riyazi ifadə avtomatik parse edilmədi; müəllim yoxlaması tövsiyə olunur.');
        return { passed: false, status: 'needs_manual_review', notes };
      }

      const matchingOptions = options.filter((opt) => {
        const val = parseNumericCandidate(opt.textAz);
        return val !== null && Math.abs(val - expected) <= 1e-4;
      });

      if (matchingOptions.length > 1) {
        return {
          passed: false,
          status: 'invalid',
          notes: ['Birdən çox variant eyni düzgün riyazi qiymətə bərabərdir.'],
        };
      }

      const proposedVal = parseNumericCandidate(correctOpt.textAz);
      if (proposedVal === null || Math.abs(proposedVal - expected) > 1e-4) {
        return {
          passed: false,
          status: 'invalid',
          notes: [
            `Təklif olunan cavab (${correctOpt.textAz}) hesablanan nəticəyə (${expected}) uyğun gəlmir.`,
          ],
        };
      }

      notes.push(`Riyazi ifadə (${payload.mathExpression}) = ${expected} təsdiqləndi.`);
      return { passed: true, status: 'valid', notes };
    }

    notes.push(
      'Struktur yoxlamadan keçdi; riyazi ifadə olmadığı üçün müəllim yoxlaması tövsiyə olunur.'
    );
    return { passed: true, status: 'needs_manual_review', notes };
  }

  if (questionType === 'true_false') {
    if (typeof payload.booleanValue !== 'boolean' && !payload.correctOptionId) {
      return {
        passed: false,
        status: 'invalid',
        notes: ['Doğru/Yanlış sualında düzgün cavab təyin edilməlidir.'],
      };
    }

    const expectedBool =
      typeof payload.booleanValue === 'boolean'
        ? payload.booleanValue
        : payload.correctOptionId === 'true';

    if (payload.mathExpression && payload.mathExpression.includes('=')) {
      const eq = verifyEqualityExpression(payload.mathExpression);
      if (eq === null) {
        notes.push('Bərabərlik ifadəsi avtomatik yoxlanıla bilmədi.');
        return { passed: false, status: 'needs_manual_review', notes };
      }
      if (eq !== expectedBool) {
        return {
          passed: false,
          status: 'invalid',
          notes: [
            `Bərabərlik yoxlaması "${eq ? 'Doğru' : 'Yanlış'}" verdi, lakin cavab "${expectedBool ? 'Doğru' : 'Yanlış'}" kimi işarələnib.`,
          ],
        };
      }
      notes.push(`Bərabərlik (${payload.mathExpression}) deterministik yoxlamadan keçdi.`);
      return { passed: true, status: 'valid', notes };
    }

    notes.push('Struktur düzgündür; müəllim təsdiqi gözlənilir.');
    return { passed: true, status: 'needs_manual_review', notes };
  }

  if (questionType === 'numeric') {
    if (typeof payload.numericValue !== 'number' || !Number.isFinite(payload.numericValue)) {
      return {
        passed: false,
        status: 'invalid',
        notes: ['Rəqəmsal cavab etibarlı ədəd deyil.'],
      };
    }

    const tolerance = payload.tolerance ?? 0.001;
    if (payload.mathExpression) {
      const expected = safeEvaluateMathExpression(payload.mathExpression);
      if (expected === null) {
        notes.push('Riyazi ifadə parse edilmədi; əl ilə yoxlama lazımdır.');
        return { passed: false, status: 'needs_manual_review', notes };
      }
      if (Math.abs(expected - payload.numericValue) > tolerance) {
        return {
          passed: false,
          status: 'invalid',
          notes: [
            `Hesablanan cavab (${expected}) təklif olunan ədəddən (${payload.numericValue}) fərqlidir.`,
          ],
        };
      }
      notes.push(`Rəqəmsal cavab (${payload.numericValue}) ifadə ilə uyğunlaşır.`);
      return { passed: true, status: 'valid', notes };
    }

    notes.push('Rəqəmsal format düzgündür; riyazi ifadə əlavə edilməyib.');
    return { passed: true, status: 'needs_manual_review', notes };
  }

  // short_answer
  const accepted = payload.acceptedAnswers ?? [];
  if (accepted.length === 0) {
    return {
      passed: false,
      status: 'invalid',
      notes: ['Qısa cavab sualında ən azı 1 qəbul edilən cavab olmalıdır.'],
    };
  }
  notes.push('Qısa cavab strukturu düzgündür; müəllim tərəfindən yoxlanılmalıdır.');
  return { passed: true, status: 'needs_manual_review', notes };
}
