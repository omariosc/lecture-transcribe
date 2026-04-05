import fs from 'fs';
import path from 'path';

interface QuranData {
  [surah: string]: {
    [ayah: string]: { arabic: string; english: string };
  };
}

async function fetchQuranData(): Promise<void> {
  const data: QuranData = {};

  for (let surah = 1; surah <= 114; surah++) {
    const [arRes, enRes] = await Promise.all([
      fetch(`https://api.alquran.cloud/v1/surah/${surah}/ar.alafasy`),
      fetch(`https://api.alquran.cloud/v1/surah/${surah}/en.hilali`),
    ]);

    const arJson = await arRes.json() as {
      data: { ayahs: Array<{ numberInSurah: number; text: string }> };
    };
    const enJson = await enRes.json() as {
      data: { ayahs: Array<{ numberInSurah: number; text: string }> };
    };

    data[surah.toString()] = {};
    for (let i = 0; i < arJson.data.ayahs.length; i++) {
      const ar = arJson.data.ayahs[i]!;
      const en = enJson.data.ayahs[i]!;
      data[surah.toString()]![ar.numberInSurah.toString()] = {
        arabic: ar.text,
        english: en.text,
      };
    }
    console.log(`Fetched surah ${surah}/114`);
    await new Promise((r) => setTimeout(r, 200));
  }

  const outPath = path.join(process.cwd(), 'data', 'quran-muhsin-khan.json');
  fs.writeFileSync(outPath, JSON.stringify(data, null, 2));
  console.log(`Written to ${outPath}`);
}

fetchQuranData().catch(console.error);
