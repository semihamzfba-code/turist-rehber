import { useEffect, useRef, useState, type ReactNode } from 'react';
import { canListen, canSpeak, listen, listenLong, speak } from '../lib/speech.ts';

export const go = (path: string) => { location.hash = '#/' + path; };

export function Say({ text, slow, label }: { text: string; slow?: boolean; label?: string }) {
  if (!canSpeak) return null;
  return (
    <button type="button" className="say" aria-label={label ?? 'Dinle'} onClick={() => speak(text, slow ? 0.6 : 1)}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
      {label && <span>{label}</span>}
    </button>
  );
}

/** Konuşarak yazdırma düğmesi; desteklenmiyorsa hiç görünmez. */
export function Mic({ onText, long }: { onText: (t: string) => void; /** Durdurulana kadar dinler */ long?: boolean }) {
  const [on, setOn] = useState(false);
  const [err, setErr] = useState('');
  const stop = useRef<(() => void) | undefined>(undefined);
  const latest = useRef(onText); latest.current = onText;
  useEffect(() => () => stop.current?.(), []);
  if (!canListen) return null;
  return (
    <>
      <button type="button" className={'say' + (on ? ' live' : '')} onClick={() => {
        if (on) { stop.current?.(); return; }
        setErr(''); setOn(true);
        try { stop.current = (long ? listenLong : listen)((t) => latest.current(t), (e) => { setOn(false); if (e) setErr(e); }); } catch { setOn(false); setErr('Konuşma tanıma açılamadı. Yazarak cevap verebilirsin.'); }
      }}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
        <span>{on ? (long ? 'Dinliyorum… Bitince dokun' : 'Dinliyorum…') : 'Konuş'}</span>
      </button>
      {err && <p className="note" role="status">{err}</p>}
    </>
  );
}

export function Page({ title, back, children }: { title: string; back?: string; children: ReactNode }) {
  return (
    <main className="page">
      <header className="top">{back !== undefined && <button className="icon" aria-label="Geri" onClick={() => go(back)}>←</button>}<h1>{title}</h1></header>
      {children}
    </main>
  );
}

export async function copy(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = document.createElement('textarea');
    t.value = text; document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove();
    return ok;
  }
}

/** Metni düzeltme talimatıyla panoya kopyalar. */
export function ClaudeButton({ text, small }: { text: string; small?: boolean }) {
  const [msg, setMsg] = useState('');
  return (
    <div>
      <button className={small ? 'link' : 'btn ghost'} disabled={!text.trim()} onClick={async () => setMsg((await copy(text)) ? 'Kopyalandı. Claude’u açıp yapıştır.' : 'Kopyalanamadı. Metni elle seçip kopyala.')}>Claude’a gönder</button>
      {msg && <p className="note" role="status">{msg} <a href="https://claude.ai/new" target="_blank" rel="noreferrer">Claude’u aç</a></p>}
    </div>
  );
}

export const inputProps = { autoCapitalize: 'none', autoCorrect: 'off', autoComplete: 'off', spellCheck: false, lang: 'en' } as const;
