import {
  draftPayloadSchema,
  type DraftPayloadInput,
  type GenerateQuestionsInput,
} from '@eduquest/shared';
import { z } from 'zod';
import type { LoadedAppEnv } from '../config/env.js';
import { AppError } from '../errors/app-error.js';

export const PROMPT_VERSION = 'v1.0-az-curriculum';

const aiResponseEnvelopeSchema = z.object({
  questions: z.array(draftPayloadSchema).min(1),
});

export interface AiGenerationContext {
  input: GenerateQuestionsInput;
  subjectNameAz: string;
  topicTitleAz: string;
  learningObjectiveAz?: string;
}

export interface AiGenerationResult {
  provider: string;
  model: string;
  promptVersion: string;
  questions: DraftPayloadInput[];
  durationMs: number;
}

export interface AiQuestionProvider {
  readonly name: string;
  generate(ctx: AiGenerationContext): Promise<AiGenerationResult>;
}

function buildSystemPrompt(ctx: AiGenerationContext): string {
  const { input, subjectNameAz, topicTitleAz, learningObjectiveAz } = ctx;
  const langLabel =
    input.language === 'az'
      ? 'Azərbaycan dili (düzgün ə, ı, ö, ü, ş, ç, ğ hərfləri ilə)'
      : input.language === 'ru'
        ? 'Rus dili'
        : 'İngilis dili';

  return [
    `Sən Azərbaycan məktəbləri üçün təhsil sualları hazırlayan peşəkar metodistsən.`,
    `Heç bir halda şagird şəxsi məlumatları istəmə və yaratma.`,
    `Sinif: ${input.gradeLevel}, Fənn: ${subjectNameAz}, Mövzu: ${topicTitleAz}.`,
    learningObjectiveAz ? `Təlim nəticəsi: ${learningObjectiveAz}.` : '',
    input.subtopicAz ? `Alt mövzu: ${input.subtopicAz}.` : '',
    `Çətinlik səviyyəsi (1-5): ${input.difficulty}.`,
    `Sual növü: ${input.questionType}.`,
    `Dil: ${langLabel}.`,
    `Dəqiq ${input.count} ədəd sual yarat və YALNIZ JSON qaytar: { "questions": [ ... ] }.`,
    `Hər sual obyekti: promptAz, options (mcq üçün A/B/C/D; true_false üçün true/false), correctOptionId, numericValue (numeric üçün), tolerance, booleanValue (true_false üçün), acceptedAnswers (short_answer üçün), explanationAz, mathExpression (riyazi suallarda yoxlanıla bilən ifadə, məs: "1/2 + 1/4" və ya "2/4 = 1/2"), estimatedTimeSec.`,
  ]
    .filter(Boolean)
    .join('\n');
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  try {
    return JSON.parse(candidate) as unknown;
  } catch {
    throw new AppError(
      'ERR_AI_SCHEMA_INVALID',
      502,
      'AI provayderindən gələn cavab etibarlı JSON formatında deyil.'
    );
  }
}

async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      if (res.status >= 500 && attempt === 0) {
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new AppError(
          'ERR_AI_TIMEOUT',
          504,
          'AI sual yaratma sorğusu vaxt aşımına uğradı. Yenidən cəhd edin.'
        );
      }
      if (attempt === 0) continue;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error
    ? new AppError('ERR_AI_UNAVAILABLE', 503, 'AI provayderinə qoşulmaq mümkün olmadı.')
    : new AppError('ERR_AI_UNAVAILABLE', 503, 'AI provayderi hazırda əlçatan deyil.');
}

class ConfiguredHttpAiProvider implements AiQuestionProvider {
  readonly name: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(
    providerName: 'openai' | 'gemini' | 'anthropic',
    apiKey: string,
    model: string | undefined,
    timeoutMs: number
  ) {
    this.name = providerName;
    this.apiKey = apiKey;
    this.timeoutMs = timeoutMs;
    this.model =
      model && model.trim().length > 0
        ? model.trim()
        : providerName === 'openai'
          ? 'gpt-4o-mini'
          : providerName === 'gemini'
            ? 'gemini-2.0-flash'
            : 'claude-3-5-haiku-latest';
  }

  async generate(ctx: AiGenerationContext): Promise<AiGenerationResult> {
    const startedAt = Date.now();
    const prompt = buildSystemPrompt(ctx);
    let rawContent = '';

    if (this.name === 'openai') {
      const res = await fetchWithTimeoutAndRetry(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: this.model,
            temperature: 0.4,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: 'Return valid JSON only.' },
              { role: 'user', content: prompt },
            ],
          }),
        },
        this.timeoutMs
      );
      if (!res.ok) {
        throw new AppError('ERR_AI_UNAVAILABLE', 503, 'AI provayderi sorğunu emal edə bilmədi.');
      }
      const body = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      rawContent = body.choices?.[0]?.message?.content ?? '';
    } else if (this.name === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`;
      const res = await fetchWithTimeoutAndRetry(
        url,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-goog-api-key': this.apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: 'application/json',
            },
          }),
        },
        this.timeoutMs
      );
      if (!res.ok) {
        throw new AppError('ERR_AI_UNAVAILABLE', 503, 'AI provayderi sorğunu emal edə bilmədi.');
      }
      const body = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      rawContent = body.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    } else {
      const res = await fetchWithTimeoutAndRetry(
        'https://api.anthropic.com/v1/messages',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: this.model,
            max_tokens: 4096,
            messages: [{ role: 'user', content: prompt }],
          }),
        },
        this.timeoutMs
      );
      if (!res.ok) {
        throw new AppError('ERR_AI_UNAVAILABLE', 503, 'AI provayderi sorğunu emal edə bilmədi.');
      }
      const body = (await res.json()) as {
        content?: { text?: string }[];
      };
      rawContent = body.content?.[0]?.text ?? '';
    }

    if (!rawContent || rawContent.length > 64_000) {
      throw new AppError(
        'ERR_AI_SCHEMA_INVALID',
        502,
        'AI cavabı boşdur və ya icazə verilən ölçünü aşır.'
      );
    }

    const parsedJson = extractJsonObject(rawContent);
    const validated = aiResponseEnvelopeSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new AppError(
        'ERR_AI_SCHEMA_INVALID',
        502,
        'AI provayderinin qaytardığı sual strukturu tələblərə uyğun deyil.'
      );
    }

    return {
      provider: this.name,
      model: this.model,
      promptVersion: PROMPT_VERSION,
      questions: validated.data.questions.slice(0, ctx.input.count),
      durationMs: Date.now() - startedAt,
    };
  }
}

export function resolveAiProvider(env: LoadedAppEnv): AiQuestionProvider {
  if (env.AI_PROVIDER === 'none' || !env.AI_API_KEY || env.AI_API_KEY.trim().length === 0) {
    throw new AppError(
      'ERR_AI_NOT_CONFIGURED',
      503,
      'AI sual yaratma provayderi konfiqurasiya edilməyib. AI_PROVIDER və AI_API_KEY dəyişənlərini təyin edin.'
    );
  }
  return new ConfiguredHttpAiProvider(
    env.AI_PROVIDER,
    env.AI_API_KEY.trim(),
    env.AI_MODEL,
    env.AI_REQUEST_TIMEOUT
  );
}
