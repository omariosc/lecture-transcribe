import quranData from '../../data/quran-muhsin-khan.json';

interface AyahResult {
  readonly surah: number;
  readonly ayah: number;
  readonly arabic: string;
  readonly english: string;
}

const data = quranData as Record<string, Record<string, { arabic: string; english: string }>>;

export function lookupAyah(surah: number, ayah: number): AyahResult | null {
  const surahData = data[surah.toString()];
  if (!surahData) return null;
  const ayahData = surahData[ayah.toString()];
  if (!ayahData) return null;
  return { surah, ayah, arabic: ayahData.arabic, english: ayahData.english };
}

export function lookupRange(surah: number, ayahStart: number, ayahEnd: number): readonly AyahResult[] {
  if (ayahStart > ayahEnd) return [];
  const results: AyahResult[] = [];
  for (let ayah = ayahStart; ayah <= ayahEnd; ayah++) {
    const result = lookupAyah(surah, ayah);
    if (!result) break;
    results.push(result);
  }
  return results;
}
