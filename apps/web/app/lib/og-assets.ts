import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const assetDirectory = join(process.cwd(), 'app', 'lib', 'og-assets');
const manrope = readFile(join(assetDirectory, 'manrope-600.woff'));
const newsreader = readFile(join(assetDirectory, 'newsreader-500.woff'));

export async function getOgFonts() {
  const [manropeData, newsreaderData] = await Promise.all([manrope, newsreader]);

  return [
    {
      name: 'Manrope',
      data: manropeData,
      style: 'normal' as const,
      weight: 600 as const,
    },
    {
      name: 'Newsreader',
      data: newsreaderData,
      style: 'normal' as const,
      weight: 500 as const,
    },
  ];
}
