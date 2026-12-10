import type { Prompt } from '../buildPrompt';
import { fetchJson, requireKey } from './shared';

// CLAUDE.md's Stack line says "Gemini 2.5 Flash" — as of this build, this API
// key's account gets HTTP 404 "no longer available to new users" on that
// model; Google's error response points new callers at gemini-3.6-flash,
// which was verified working against this project's actual key. Re-check
// GET https://generativelanguage.googleapis.com/v1beta/models before
// changing this again — the catalog moves fast.
const MODEL = 'gemini-3.6-flash';

/**
 * Calls Gemini directly from the device. The key ships inside the app bundle
 * (EXPO_PUBLIC_* — a deliberate hackathon-scope tradeoff, see CLAUDE.md); it is
 * never logged, and the URL that carries it (as a query param) never appears
 * in a thrown error (see providers/shared.ts).
 */
export async function callGemini(prompt: Prompt): Promise<string> {
  // Literal property access — required for Metro to inline this at build time.
  const key = requireKey(process.env.EXPO_PUBLIC_GEMINI_API_KEY, 'Gemini');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`;
  const body = {
    systemInstruction: { parts: [{ text: prompt.system }] },
    contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
    generationConfig: { temperature: 0.4, maxOutputTokens: 200 },
  };

  const json = (await fetchJson('Gemini', url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Gemini returned no text');
  return text;
}
