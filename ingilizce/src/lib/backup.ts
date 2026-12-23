/** Cihazdaki kayıt ve otomatik yedekler. Depo dışarıdan verilir; tarayıcı olmadan da sınanır. */
import type { Content, State } from './types.ts';
import { emptyState, parseBackup } from './progress.ts';
import { moveState, needsMove, progOf } from './migrate.ts';

export const KEY = 'ing.state.v1', BACKUPS = 'ing.yedek';
export type Why = 'guncelleme' | 'donus' | 'yukleme' | 'erken';
export interface AutoBackup { at: string; why: Why; prog: number; day: number; /** Kaydın o andaki hâli, harfi harfine */ text: string }
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEEP = 3;

export const readState = (raw: string): State => parseBackup(JSON.stringify({ app: 'ingilizcem', state: JSON.parse(raw) }));

export function listBackups(d: Store): AutoBackup[] {
  try { const x = JSON.parse(d.getItem(BACKUPS) ?? '[]'); return Array.isArray(x) ? x : []; } catch { return []; }
}
/** Yedeği yazar ve geri okuyup doğrular. Yer yetmezse eski yedeklerden vazgeçer; o da olmazsa false döner. */
export function addBackup(d: Store, text: string, why: Why, at: string): boolean {
  const s = readState(text), old = listBackups(d);
  if (old[0]?.text === text) return true;
  const b: AutoBackup = { at, why, prog: progOf(s), day: s.day, text };
  // Son güncellemeden önceki kayıt, yenileri eklense de listeden düşmez.
  const main = why === 'guncelleme' ? undefined : old.find((x) => x.why === 'guncelleme');
  for (const keep of [KEEP - 1, 0]) {
    const rest = old.slice(0, keep);
    if (main && !rest.includes(main)) rest.push(main);
    const value = JSON.stringify([b, ...rest]);
    try { d.setItem(BACKUPS, value); if (d.getItem(BACKUPS) === value) return true; } catch { /* yer yok */ }
  }
  return false;
}

/** Uygulama açılırken: kaydı okur; program değiştiyse önce yedek alır, sonra taşır. Yedek alınamazsa taşımaz (pending). */
export function openState(d: Store, c: Content, at: string): { state: State; pending: boolean } {
  let raw: string | null = null;
  try { raw = d.getItem(KEY); } catch { /* depo kapalı */ }
  if (!raw) return { state: emptyState(), pending: false };
  let s: State;
  try { s = readState(raw); } catch {
    // Bozuk kayıt silinmez, kenara alınır.
    try { d.setItem(KEY + '.bozuk', raw); } catch { /* yer yok */ }
    return { state: emptyState(), pending: false };
  }
  if (!needsMove(s)) return { state: s, pending: false };
  if (!addBackup(d, raw, 'guncelleme', at)) return { state: s, pending: true };
  const moved = moveState(c, s);
  // Yazılamazsa eski kayıt yerinde kalır; bir sonraki açılışta taşıma yeniden denenir.
  try { d.setItem(KEY, JSON.stringify(moved)); } catch { /* store.save uyarır */ }
  return { state: moved, pending: false };
}

/** Yedeğe döner. Yedek eski programdansa o programla sürer (hold). */
export function fromBackup(b: AutoBackup, latest: number): State {
  const s = readState(b.text);
  if (progOf(s) < latest) s.hold = true;
  return s;
}
