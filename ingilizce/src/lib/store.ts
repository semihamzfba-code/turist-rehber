import { useSyncExternalStore } from 'react';
import type { State } from './types.ts';
import { emptyState, parseBackup } from './progress.ts';

const KEY = 'ing.state.v1';
let version = 0;
let failed = false;
const subs = new Set<() => void>();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return parseBackup(JSON.stringify({ app: 'ingilizcem', state: JSON.parse(raw) }));
  } catch {
    // Bozuk kayıt silinmez, kenara alınır.
    try { localStorage.setItem(KEY + '.bozuk', localStorage.getItem(KEY) ?? ''); } catch { /* alan yok */ }
  }
  return emptyState();
}
export let state: State = load();

export function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(state)); failed = false; } catch { failed = true; }
}
/** Durumu değiştirir, kaydeder ve ekranı yeniler. */
export function update<T>(fn: (s: State) => T): T {
  const r = fn(state);
  save();
  version++;
  subs.forEach((f) => f());
  return r;
}
export function replaceState(s: State): void { state = s; update(() => {}); }
export const saveFailed = () => failed;
export function useStore(): State {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => version);
  return state;
}
export const backupText = () => JSON.stringify({ app: 'ingilizcem', date: new Date().toISOString(), state }, null, 1);
navigator.storage?.persist?.().catch(() => {});
