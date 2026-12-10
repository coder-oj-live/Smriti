import type { Prompt } from '../buildPrompt';
import { fetchJson, requireKey } from './shared';

// CLAUDE.md's Stack line says "Groq Llama 3.3 70B" — as of this build, Groq's
// model catalog (GET https://api.groq.com/openai/v1/models) no longer lists
// any Llama 3.3 70B variant at all; it's been retired from the platform.
// openai/gpt-oss-120b is the closest role-equivalent (largest general
// instruction-following model Groq currently hosts) and was verified working
// against this project's actual key. Re-check the model list before changing
// this again.
const MODEL = 'openai/gpt-oss-120b';
const URL = 'https://api.groq.com/openai/v1/chat/completions';

/**
 * Calls Groq directly from the device (fallback when Gemini fails). Same
 * bundled-key tradeoff as Gemini — see CLAUDE.md. The key rides in the
 * Authorization header, which never appears in a thrown error (shared.ts).
 */
export async function callGroq(prompt: Prompt): Promise<string> {
  // Literal property access — required for Metro to inline this at build time.
  const key = requireKey(process.env.EXPO_PUBLIC_GROQ_API_KEY, 'Groq');

  const body = {
    model: MODEL,
    messages: [
      { role: 'system', content: prompt.system },
      { role: 'user', content: prompt.user },
    ],
    temperature: 0.4,
    max_tokens: 200,
  };

  const json = (await fetchJson('Groq', URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
  })) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const text = json.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Groq returned no text');
  return text;
}
