import { spawn } from 'child_process';
import type { Segment, UserPreferences, QuranRef } from '../../src/types';

// ---------------------------------------------------------------------------
// Language name map
// ---------------------------------------------------------------------------

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  fr: 'French',
  tr: 'Turkish',
  ur: 'Urdu',
  fa: 'Persian',
  ms: 'Malay',
  id: 'Indonesian',
  bn: 'Bengali',
  es: 'Spanish',
  de: 'German',
  so: 'Somali',
  sw: 'Swahili',
};

// Tier 3 languages that benefit from Arabic → English → target two-step translation
const TIER3_LANGUAGES = new Set(['so', 'sw']);

// ---------------------------------------------------------------------------
// Honorific / subhan style maps
// ---------------------------------------------------------------------------

const HONORIFIC_STYLE_MAP: Record<string, string> = {
  unicode: 'ﷺ (the Unicode symbol)',
  arabic: 'صلى الله عليه وسلم (Arabic text)',
  transliteration: 'ṣallallāhu ʿalayhi wa sallam (transliteration)',
};

const SUBHAN_STYLE_MAP: Record<string, string> = {
  arabic: 'سبحانه وتعالى (Arabic text)',
  transliteration: 'subḥānahu wa taʿālā (transliteration)',
};

// ---------------------------------------------------------------------------
// Result types
// ---------------------------------------------------------------------------

export interface CleanupResult {
  readonly id: string;
  readonly arabicText: string;
  readonly quranRef: QuranRef | null;
  readonly quranConfident: boolean;
}

export interface TranslationResult {
  readonly id: string;
  readonly englishText: string;
}

// ---------------------------------------------------------------------------
// Quran match type (used in buildTranslationPrompt)
// ---------------------------------------------------------------------------

export interface QuranMatch {
  readonly segmentId: string;
  readonly surah: number;
  readonly ayahStart: number;
  readonly ayahEnd: number;
  readonly english: string;
}

// ---------------------------------------------------------------------------
// Prompt builders
// ---------------------------------------------------------------------------

export function buildCleanupPrompt(segments: readonly Segment[], addHarakat: boolean): string {
  const segmentList = segments
    .map((s) => `  {"id": "${s.id}", "arabicText": ${JSON.stringify(s.arabicText)}}`)
    .join(',\n');

  const harakatInstruction = addHarakat
    ? '- Add full tashkīl (tashkīl/harakat diacritics) to every word in arabicText.\n'
    : '';

  return `You are an expert in Classical Arabic, Quranic studies, and Islamic scholarship.

You will clean up an Arabic transcript produced by the Whisper speech-to-text model. The source is an Islamic lecture, so it may contain Quranic recitation, hadith, du'a, and scholarly Arabic.

## Tasks

For each segment:
1. Fix Whisper transcription errors (wrong words, missing words, run-on segments).
2. Insert Islamic honorifics where appropriate:
   - After the Prophet's name (ﷺ).
   - After a Companion's name (رضي الله عنه / رضي الله عنها).
   - After Allah's name, insert سبحانه وتعالى where contextually appropriate.
3. ${harakatInstruction}Identify whether the segment (or part of it) is a Quranic ayah. If so:
   - Set quranRef to {"surah": <number>, "ayahStart": <number>, "ayahEnd": <number>}.
   - Set quranConfident to true only if you are highly confident in the exact reference.
   - If it is Quranic but you cannot identify the exact reference, set quranRef to null and quranConfident to false.
4. Return corrected arabicText. Preserve the segment's meaning and length — do not merge or split segments.

## Input segments

[
${segmentList}
]

## Response format

Respond with ONLY valid JSON — no markdown fences, no extra commentary:

{
  "segments": [
    {
      "id": "<segment id>",
      "arabicText": "<corrected Arabic text>",
      "quranRef": {"surah": 1, "ayahStart": 1, "ayahEnd": 1} | null,
      "quranConfident": true | false
    }
  ]
}`;
}

export function buildTranslationPrompt(
  segments: readonly Segment[],
  targetLang: string,
  prefs: UserPreferences,
  quranMatches: readonly QuranMatch[],
): string {
  const langName = LANGUAGE_NAMES[targetLang] ?? targetLang;
  const honorificDesc = HONORIFIC_STYLE_MAP[prefs.honorificStyle] ?? HONORIFIC_STYLE_MAP['unicode']!;
  const subhanDesc = SUBHAN_STYLE_MAP[prefs.subhanStyle] ?? SUBHAN_STYLE_MAP['transliteration']!;
  const diacriticsInstruction = prefs.useDiacritics
    ? "Use diacritics/transliteration marks when rendering Arabic proper nouns in the target language (e.g. Mu\u1e25ammad, Qur\u02bcān)."
    : "Do not use special diacritics when rendering Arabic proper nouns — use common English spellings (e.g. Muhammad, Quran).";

  // Build a map of segmentId → Muhsin Khan english text
  const quranMatchMap = new Map<string, QuranMatch>();
  for (const match of quranMatches) {
    quranMatchMap.set(match.segmentId, match);
  }

  const segmentList = segments
    .map((s) => {
      const match = quranMatchMap.get(s.id);
      const quranNote = match
        ? `\n    // Quranic ayah ${match.surah}:${match.ayahStart}${match.ayahEnd !== match.ayahStart ? `-${match.ayahEnd}` : ''} — Muhsin Khan: "${match.english}"`
        : '';
      return `  {"id": "${s.id}", "arabicText": ${JSON.stringify(s.arabicText)}}${quranNote}`;
    })
    .join(',\n');

  // Custom word overrides
  const overrideSection =
    prefs.customWordOverrides.length > 0
      ? `\n## Custom word overrides\n\nAlways use these translations for the following terms:\n${prefs.customWordOverrides.map((o) => `- ${o.from} → ${o.to}`).join('\n')}\n`
      : '';

  return `You are an expert translator specialising in Islamic Arabic texts, Quranic studies, and classical Islamic scholarship.

Translate the following Arabic lecture segments into ${langName}.

## Style guidelines

- ${diacriticsInstruction}
- For the Prophet Muhammad (ﷺ), use: ${honorificDesc}.
- For Allah (subḥānahu wa taʿālā), use: ${subhanDesc}.
- Preserve Islamic terminology where appropriate (e.g. salah, zakat, iman) unless a natural ${langName} equivalent exists.
- Keep the translation faithful to the Arabic — do not paraphrase or summarise.
- For Quranic ayat, prefer the Muhsin Khan reference translation provided (shown in comments below) but adapt naturally to ${langName} if the target is not English.
${overrideSection}
## Input segments

[
${segmentList}
]

## Response format

Respond with ONLY valid JSON — no markdown fences, no extra commentary:

{
  "segments": [
    {
      "id": "<segment id>",
      "englishText": "<${langName} translation>"
    }
  ]
}`;
}

// ---------------------------------------------------------------------------
// Response parsers
// ---------------------------------------------------------------------------

function stripMarkdownFences(text: string): string {
  // Remove ```json ... ``` or ``` ... ``` wrappers
  return text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim();
}

export function parseClaudeCleanupResponse(response: string): readonly CleanupResult[] {
  try {
    const cleaned = stripMarkdownFences(response);
    const parsed: unknown = JSON.parse(cleaned);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !Array.isArray((parsed as Record<string, unknown>)['segments'])
    ) {
      return [];
    }
    const segments = (parsed as { segments: unknown[] }).segments;
    const results: CleanupResult[] = [];
    for (const seg of segments) {
      if (typeof seg !== 'object' || seg === null) continue;
      const s = seg as Record<string, unknown>;
      if (typeof s['id'] !== 'string' || typeof s['arabicText'] !== 'string') continue;
      const quranRef =
        s['quranRef'] != null &&
        typeof s['quranRef'] === 'object' &&
        typeof (s['quranRef'] as Record<string, unknown>)['surah'] === 'number'
          ? (s['quranRef'] as QuranRef)
          : null;
      results.push({
        id: s['id'],
        arabicText: s['arabicText'],
        quranRef,
        quranConfident: s['quranConfident'] === true,
      });
    }
    return results;
  } catch {
    return [];
  }
}

export function parseClaudeTranslationResponse(response: string): readonly TranslationResult[] {
  try {
    const cleaned = stripMarkdownFences(response);
    const parsed: unknown = JSON.parse(cleaned);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !Array.isArray((parsed as Record<string, unknown>)['segments'])
    ) {
      return [];
    }
    const segments = (parsed as { segments: unknown[] }).segments;
    const results: TranslationResult[] = [];
    for (const seg of segments) {
      if (typeof seg !== 'object' || seg === null) continue;
      const s = seg as Record<string, unknown>;
      if (typeof s['id'] !== 'string' || typeof s['englishText'] !== 'string') continue;
      results.push({
        id: s['id'],
        englishText: s['englishText'],
      });
    }
    return results;
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// callClaude — spawns the `claude` CLI
// ---------------------------------------------------------------------------

export function callClaude(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const claudePath = process.env['CLAUDE_PATH'] ?? '/Users/scsoc/.claude/local/claude';
    const proc = spawn(claudePath, ['--dangerously-skip-permissions', '-p', prompt]);

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data: Buffer) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data: Buffer) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(`claude exited with code ${code}: ${stderr.trim()}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to spawn claude: ${err.message}`));
    });
  });
}

// ---------------------------------------------------------------------------
// needsIntermediateEnglish
// ---------------------------------------------------------------------------

export function needsIntermediateEnglish(targetLang: string): boolean {
  return TIER3_LANGUAGES.has(targetLang);
}
