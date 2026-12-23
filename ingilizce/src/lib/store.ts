import { useSyncExternalStore } from 'react';
import type { State } from './types.ts';
import { content } from './content.ts';
import { PROGRAM_VERSION } from './progress.ts';
import { moveState, needsMove, rewindTo, useProgram } from './migrate.ts';
import { addBackup, fromBackup, KEY, listBackups, openState, type AutoBackup, type Why } from './backup.ts';

let version = 0;
let failed = false;
const subs = new Set<() => void>();
const now = () => new Date().toISOString();

/** Depo kapalıysa (gizli pencere gibi) uygulama yine açılır, yalnızca kaydedemez. */
const disk = (() => { try { localStorage.getItem(KEY); return localStorage; } catch { return { getItem: () => null, setItem: () => { throw new Error('depo kapalı'); } }; } })();
const opened = openState(disk, content, now());
export let state: State = opened.state;
/** Taşımadan önce yedek alınamadı: kullanıcı dosyayı indirene kadar kayda dokunulmaz. */
export let pending = opened.pending;
useProgram(content, state);

export function save(): void {
  if (pending) return;
  try { disk.setItem(KEY, JSON.stringify(state)); failed = false; } catch { failed = true; }
}
/** Durumu değiştirir, kaydeder ve ekranı yeniler. */
export function update<T>(fn: (s: State) => T): T {
  const r = fn(state);
  save();
  version++;
  subs.forEach((f) => f());
  return r;
}
/** Yeni durumu yerleştirir; eski programdan geliyorsa (yedek dosyası gibi) taşır. */
export function replaceState(s: State): void {
  state = needsMove(s) ? moveState(content, s) : s;
  pending = false;
  useProgram(content, state);
  update(() => {});
}
export const saveFailed = () => failed;
export function useStore(): State {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => version);
  return state;
}
export const backupText = () => JSON.stringify({ app: 'ingilizcem', date: now(), state }, null, 1);

export const autoBackups = () => listBackups(disk);
/** Büyük bir değişiklikten önce şimdiki kaydı yedekler. */
export const keepBackup = (why: Why) => addBackup(disk, JSON.stringify(state), why, now());
/** Yedeğe döner; şimdiki kayıt da yedeklenir ki vazgeçilebilsin. Yedeklenemezse dönmez. */
export function restoreAuto(b: AutoBackup): boolean {
  if (!keepBackup('donus')) return false;
  replaceState(fromBackup(b, PROGRAM_VERSION));
  return true;
}
/** Eski düzende kalan kullanıcı yeni programa geçer. */
export function joinNewProgram(): boolean {
  if (!keepBackup('guncelleme')) return false;
  delete state.hold;
  replaceState(state);
  return true;
}
export function rewind(day: number): boolean {
  if (!keepBackup('erken')) return false;
  update((s) => rewindTo(content, s, day));
  return true;
}
navigator.storage?.persist?.().catch(() => {});
