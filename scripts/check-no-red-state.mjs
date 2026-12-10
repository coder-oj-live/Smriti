#!/usr/bin/env node
/**
 * Backstop for three CLAUDE.md / Phase 4 rules the type system can't fully catch:
 *
 *  1. No red/error/"wrong" state in any game screen. In game code, colours must
 *     come from src/design/tokens.ts (which has no red), and the words
 *     "wrong"/"incorrect" and ✗/❌ must not appear. A red-signalling haptic
 *     (NotificationFeedbackType.Error / AndroidHaptics.Reject) is also flagged.
 *
 *  2. Caregiver-facing copy — including LLM prompts and the local summary
 *     template — never uses clinical framing
 *     (diagnosis / dementia / symptom / clinical / cognitive decline).
 *
 *  3. The Gemini/Groq API keys are read ONLY as EXPO_PUBLIC_GEMINI_API_KEY /
 *     EXPO_PUBLIC_GROQ_API_KEY. The un-prefixed names (GEMINI_API_KEY /
 *     GROQ_API_KEY) must never appear in src/ — Metro doesn't inline those, so
 *     using them silently reads undefined; their presence signals a
 *     copy-paste of the old (pre-rename) names.
 *
 * Run: node scripts/check-no-red-state.mjs   (also `npm run check`)
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();

const GAME_DIRS = ['src/games', 'src/design/game', 'src/app/(elder)'];
const CAREGIVER_DIRS = ['src/app/(caregiver)', 'src/summaries', 'src/design/dashboard'];
const ALL_SRC_DIRS = ['src'];

const GAME_RULES = [
  { re: /#[0-9a-fA-F]{3,8}\b/, msg: 'hardcoded colour in game code — import from src/design/tokens.ts' },
  { re: /\b(wrong|incorrect)\b/i, msg: 'answer-negative wording ("wrong"/"incorrect") in a game screen' },
  { re: /[✗✘❌]/, msg: 'error mark (✗/✘/❌) in a game screen' },
  { re: /NotificationFeedbackType\.Error|AndroidHaptics\.Reject/, msg: 'rejection haptic in a game screen' },
];

const CAREGIVER_RULES = [
  {
    re: /\b(diagnos\w*|dementia|symptom\w*|clinical|cognitive decline)\b/i,
    msg: 'clinical framing in caregiver-facing copy (CLAUDE.md framing guardrail)',
  },
];

/**
 * These two files ARE the banned-word list — the LLM system prompt has to
 * name the words it's forbidding, and the runtime guard has to name the words
 * it's checking for. Excluded by design, not by accident; nowhere else is.
 */
const CAREGIVER_RULES_EXCLUDE = new Set([
  join('src', 'summaries', 'buildPrompt.ts'),
  join('src', 'summaries', 'framingGuard.ts'),
]);

const KEY_HYGIENE_RULES = [
  {
    re: /(?<!EXPO_PUBLIC_)\b(GEMINI_API_KEY|GROQ_API_KEY)\b/,
    msg: 'un-prefixed LLM key name — must be EXPO_PUBLIC_GEMINI_API_KEY / EXPO_PUBLIC_GROQ_API_KEY',
  },
];

function walk(dir) {
  const abs = join(ROOT, dir);
  let entries;
  try {
    entries = readdirSync(abs);
  } catch {
    return [];
  }
  const files = [];
  for (const entry of entries) {
    const full = join(abs, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(join(dir, entry)));
    } else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith('.d.ts')) {
      files.push(full);
    }
  }
  return files;
}

/** Blank out comments (keep line numbers) so rule text in a comment can't trip. */
function stripComments(src) {
  const noBlock = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  return noBlock
    .split('\n')
    .map((line) => line.replace(/\/\/.*$/, ''))
    .join('\n');
}

function scan(dirs, rules, exclude = new Set()) {
  const hits = [];
  for (const dir of dirs) {
    for (const file of walk(dir)) {
      if (exclude.has(relative(ROOT, file))) continue;
      const lines = stripComments(readFileSync(file, 'utf8')).split('\n');
      lines.forEach((line, i) => {
        for (const rule of rules) {
          if (rule.re.test(line)) {
            hits.push(`${relative(ROOT, file)}:${i + 1}  ${rule.msg}\n    ${line.trim()}`);
          }
        }
      });
    }
  }
  return hits;
}

const hits = [
  ...scan(GAME_DIRS, GAME_RULES),
  ...scan(CAREGIVER_DIRS, CAREGIVER_RULES, CAREGIVER_RULES_EXCLUDE),
  ...scan(ALL_SRC_DIRS, KEY_HYGIENE_RULES),
];

if (hits.length > 0) {
  console.error(`✖ no-red-state check failed (${hits.length}):\n`);
  console.error(hits.join('\n\n'));
  process.exit(1);
}
console.log('✔ no-red-state check passed');
