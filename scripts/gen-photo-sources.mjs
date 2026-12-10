// Builds public/img/sources.json from KAYNAKLAR.md: the source, author and licence of every bundled photo, used by the admin
// panel ("Kontrol edilecek" filter) and by the app (author credit under CC BY photos). Run: node scripts/gen-photo-sources.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Photos whose subject is doubtful (see ICERIK-LISTESI.md section D): permission status "kontrol" until a person has looked at them.
export const CHECK = new Set(['places/boat-trip', 'places/house-of-virgin-mary', 'places/koprulu-canyon', 'places/izmir-kordon', 'places/kayakoy', 'places/bitez-gumbet', 'places/gumusluk',
  'places/twelve-islands', 'places/kekova', 'places/temple-of-artemis', 'places/sultanahmet', 'places/asansor-konak', 'places/aspendos', 'places/lara', 'places/side', 'places/bodrum-town',
  'places/olimpos', 'places/tunektepe', 'places/galata-tower', 'places/fethiye-harbour', 'places/denizli', 'places/saklikent-gorge', 'places/rose-valley',
  'food/denizli-kebab', 'food/fish-market', 'food/village-breakfast', 'food/mandalina', 'food/ayran-tea', 'food/pine-honey', 'food/hibes', 'food/kumru', 'food/aegean-herbs', 'food/otlar', 'food/grilled-fish', 'food/orange-juice']);

export function parse(md) {
  const out = {};
  for (const line of md.split('\n')) {
    const m = /^\|\s*((?:places|food|cities)\/[\w-]+)\s*\|\s*\[([^\]]+)\]\((.+?)\)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|/.exec(line);
    if (!m) continue;
    const [, key, label, link, author, lic] = m;
    const t = /wikimedia/i.test(label) ? 'wikimedia' : /pixabay/i.test(label) ? 'pixabay' : /unsplash/i.test(label) ? 'unsplash' : /pexels/i.test(label) ? 'pexels' : 'diger';
    out[key] = { t, l: link, a: author.replace(/\s+/g, ' ').trim(), lic: lic.trim(), i: CHECK.has(key) ? 'kontrol' : 'serbest' };
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = parse(readFileSync(path.join(root, 'KAYNAKLAR.md'), 'utf8'));
  writeFileSync(path.join(root, 'public/img/sources.json'), JSON.stringify(out) + '\n');
  console.log(`sources.json: ${Object.keys(out).length} photos, ${Object.values(out).filter((x) => x.i === 'kontrol').length} to check`);
}
