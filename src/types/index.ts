export interface Word {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export interface QuranRef {
  readonly surah: number;
  readonly ayahStart: number;
  readonly ayahEnd: number;
}

export interface Segment {
  readonly id: string;
  readonly start: number;
  readonly end: number;
  readonly arabicText: string;
  readonly englishText: string | null;
  readonly words: readonly Word[];
  readonly quranRef: QuranRef | null;
  readonly quranConfident: boolean;
}

export type Theme = 'dark' | 'light' | 'system';
export type HonorificStyle = 'unicode' | 'arabic' | 'transliteration';
export type SubhanStyle = 'arabic' | 'transliteration';
export type WhisperModel = 'large-v3' | 'large-v3-turbo' | 'medium' | 'small' | 'base';
export type ExportFormat = 'txt' | 'srt' | 'json';
export type VideoLanguage = 'arabic' | 'english' | 'both';
export type VideoResolution = '1920x1080' | '1280x720' | '1080x1920' | '1080x1080';
export type VideoBackground = 'white' | 'black' | 'cream';

export interface WordOverride {
  readonly from: string;
  readonly to: string;
  readonly learned: boolean;
}

export interface UserPreferences {
  readonly theme: Theme;
  readonly arabicFont: string;
  readonly arabicFontSize: number;
  readonly defaultModel: WhisperModel;
  readonly defaultSourceLang: string;
  readonly defaultTranslateTo: string;
  readonly useDiacritics: boolean;
  readonly honorificStyle: HonorificStyle;
  readonly subhanStyle: SubhanStyle;
  readonly addHarakat: boolean;
  readonly customWordOverrides: readonly WordOverride[];
  readonly keyboardPosition: { readonly x: number; readonly y: number } | null;
}

export type TranscriptionStatus =
  | 'idle'
  | 'downloading'
  | 'transcribing'
  | 'cleaning'
  | 'translating'
  | 'complete'
  | 'error';

export interface TranscriptionProgress {
  readonly status: TranscriptionStatus;
  readonly percent: number;
  readonly estimatedRemaining: number | null;
  readonly message: string;
}

export interface TimelineSegment {
  readonly segmentId: string;
  readonly start: number;
  readonly end: number;
  readonly enabled: boolean;
  readonly order: number;
}
