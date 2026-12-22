import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

/** Derleme çıktısındaki tüm dosyaları önbelleğe alan servis çalışanını üretir. */
function serviceWorker(): Plugin {
  return {
    name: 'ing-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const hash = createHash('sha256');
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      for (const f of files) {
        const b = bundle[f];
        hash.update(f).update(b.type === 'chunk' ? b.code : b.source);
      }
      const pub = readdirSync('public');
      for (const f of pub) hash.update(f).update(readFileSync(`public/${f}`));
      const assets = ['./', ...new Set([...files.filter((f) => f !== 'index.html'), ...pub])];
      const source = readFileSync('scripts/sw.template.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__ASSETS__', JSON.stringify(assets));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({ base: './', plugins: [react(), serviceWorker()], build: { chunkSizeWarningLimit: 1500 } });
