import { GoogleGenAI } from '@google/genai';
import { AppError } from '../middleware/errorHandler';
import { logger } from './logger';
import { StatusCodes } from 'http-status-codes';

// ─── Client ────────────────────────────────────────────────────────────────────
// Google AI Studio (Gemini) client. Authenticated with GEMINI_API_KEY (set in .env).
const apiKey = process.env.GEMINI_API_KEY ?? '';

export const gemini = new GoogleGenAI({ apiKey: apiKey || 'missing' });

// ─── Model ─────────────────────────────────────────────────────────────────────
// "gemini-2.0-flash" is fast and free-tier friendly.
export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? 'gemini-2.0-flash';

// ─── Helper ────────────────────────────────────────────────────────────────────
/**
 * generateJSON — sends a system + user prompt to Gemini and returns the parsed
 * JSON object.
 *
 * We pass `generationConfig: { responseMimeType: 'application/json' }` so Gemini
 * is constrained to return valid JSON. If that's not honored for any reason, the
 * `parseJson` fallback strips ```json fences before parsing.
 *
 * Handles Gemini free-tier rate limits (429) with a friendly message; any other
 * failure is surfaced via AppError so the caller can respond cleanly.
 */
export async function generateJSON(systemPrompt: string, userPrompt: string): Promise<unknown> {
  if (!apiKey) {
    throw new AppError(
      'GEMINI_API_KEY is not configured on the server.',
      StatusCodes.INTERNAL_SERVER_ERROR,
    );
  }

  try {
    const result = await gemini.models.generateContent({
      model: GEMINI_MODEL,
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
      },
    });

    const text = result.text;
    if (!text) {
      throw new AppError(
        'Gemini returned an empty response.',
        StatusCodes.INTERNAL_SERVER_ERROR,
      );
    }

    return parseJson(text);
  } catch (err) {
    if (err instanceof AppError) throw err;

    // Gemini SDK errors carry a `status` field (e.g. 429 for rate limits).
    const status = (err as { status?: number }).status;
    if (status === 429) {
      throw new AppError(
        'The AI service is rate-limited (free-tier cap reached). Please wait a moment and try again.',
        StatusCodes.TOO_MANY_REQUESTS,
      );
    }

    logger.error('[generateJSON] Gemini request failed:', err);
    throw new AppError(
      'Failed to generate content from the AI service.',
      StatusCodes.INTERNAL_SERVER_ERROR,
    );
  }
}

// ─── JSON parsing fallback ─────────────────────────────────────────────────────
/**
 * Parses a JSON string, stripping ```json / ``` fences if the model wrapped the
 * output in markdown. Throws an AppError with a helpful message on failure.
 */
function parseJson(raw: string): unknown {
  const trimmed = raw.trim();

  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenceMatch ? fenceMatch[1] : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    // Last resort: grab the first {...} block.
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    }
    throw new AppError(
      'The AI service returned a response that was not valid JSON.',
      StatusCodes.INTERNAL_SERVER_ERROR,
    );
  }
}
