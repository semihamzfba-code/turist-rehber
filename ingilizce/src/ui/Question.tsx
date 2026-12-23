import { useEffect, useMemo, useRef, useState } from 'react';
import type { Question } from '../lib/types.ts';
import { check, normalize } from '../lib/check.ts';
import { canSpeak, speak } from '../lib/speech.ts';
import { shuffle } from '../lib/util.ts';
import { inputProps, Mic, Say } from './bits.tsx';

export function answerText(q: Question): string {
  switch (q.t) {
    case 'fill': return q.q.includes('(') || !/[a-z]/i.test(q.q) ? q.a[0] : fillIn(q.q, q.a[0]);
    case 'spell': case 'order': case 'tr': case 'dict': case 'fix': case 'neg': return q.a[0];
    case 'choose': return q.q.includes('___') ? fillIn(q.q.split('\n')[0], q.o[q.a]) : q.o[q.a];
    case 'dialog': case 'read': case 'listen': return q.o[q.a];
    case 'error': return q.q.split(' ').map((w) => { const c = w.replace(/[.,?!]/g, ''); return c === q.wrong ? w.replace(q.wrong, /^[A-Z]/.test(q.wrong) ? cap(q.fix[0]) : q.fix[0]) : w; }).join(' ');
    case 'match': return q.pairs.map((p) => `${p[0]} = ${p[1]}`).join(', ');
  }
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const fillIn = (s: string, a: string) => { const t = a === '—' ? s.replace('___ ', '') : s.replace('___', a); return cap(t.replace(/ '(ll|m|re|s)\b/g, "'$1").replace(/\s*\((üstünde|altında|içinde|yakında|uzakta)\)/, '')); };

const TITLES: Record<Question['t'], string> = {
  fill: 'Boşluğu doldur', spell: 'İngilizcesini yaz', choose: 'Doğru olanı seç', order: 'Kelimeleri sıraya koy', tr: 'İngilizceye çevir',
  match: 'Kelimeleri eşleştir', dict: 'Dinle ve yaz', error: 'Hatalı kelimeyi bul', fix: 'Kendi cümleni düzelt', neg: 'Cümleyi olumsuz yap', dialog: 'Konuşmayı tamamla', read: 'Oku ve cevapla', listen: 'Dinle ve cevapla',
};

export interface Answer { ok: boolean; given: string; notes: string[]; near: boolean }

/** Tek soruyu gösterir. Sınavda ipucu ve doğru/yanlış bilgisi vermez. */
export function QuestionView({ q, exam, onAnswer }: { q: Question; exam?: boolean; onAnswer: (a: Answer) => void }) {
  const [done, setDone] = useState(false);
  const submit = (ok: boolean, given: string, notes: string[] = [], near = false) => { if (done) return; setDone(true); onAnswer({ ok, given, notes, near }); };
  const p = { q, exam: !!exam, done, submit };
  return (
    <section className="q" data-type={q.t} data-id={q.id}>
      <h2 className="qtitle">{TITLES[q.t]}</h2>
      {'o' in q ? <Choice {...p} q={q} /> : q.t === 'order' ? <Order {...p} q={q} /> : q.t === 'match' ? <Match {...p} q={q} /> : q.t === 'error' ? <ErrorFind {...p} q={q} /> : <Typed {...p} q={q} />}
    </section>
  );
}
type P<T extends Question['t']> = { q: Extract<Question, { t: T }>; exam: boolean; done: boolean; submit: (ok: boolean, given: string, notes?: string[], near?: boolean) => void };

function Audio({ text }: { text: string }) {
  useEffect(() => { const t = setTimeout(() => speak(text), 350); return () => clearTimeout(t); }, [text]);
  if (!canSpeak) return <p className="note">Bu cihazda ses okuma yok. Metin: <b lang="en">{text}</b></p>;
  return <div className="row center"><Say text={text} label="Dinle" /><Say text={text} slow label="Yavaş" /></div>;
}

function Choice({ q, exam, done, submit }: P<'choose' | 'dialog' | 'read' | 'listen'>) {
  const order = useMemo(() => shuffle(q.o.map((_, i) => i)), [q]);
  const [sel, setSel] = useState<number>();
  const give = (i: number) => submit(i === q.a, q.o[i]);
  return (
    <>
      {q.t === 'listen' && <Audio text={q.say} />}
      {q.t === 'read' && <p className="passage" lang="en">{q.text}</p>}
      {q.t === 'dialog'
        ? <div className="chat">{q.lines.map(([who, l], i) => <p key={i} className={who === 'Sen' ? 'bubble me' : 'bubble'}><small>{who}</small><span lang="en">{l.includes('___') ? '…' : l}</span></p>)}</div>
        : <p className="ask">{q.q.split('\n').map((l, i) => <span key={i} className={i ? 'sub' : ''}>{l.replace('___', '_____')}</span>)}{q.t === 'choose' && q.say && !exam && <Say text={q.say} />}</p>}
      <div className="opts">
        {order.map((i) => (
          <button key={i} disabled={done} aria-pressed={sel === i}
            className={'opt' + (sel === i ? ' sel' : '') + (done && !exam ? (i === q.a ? ' good' : sel === i ? ' bad' : '') : '')}
            onClick={() => { setSel(i); if (!exam) give(i); }}>{q.o[i]}</button>
        ))}
      </div>
      {exam && <button className="btn" disabled={sel === undefined || done} onClick={() => give(sel!)}>Sonraki soru</button>}
    </>
  );
}

function Typed({ q, exam, done, submit }: P<'fill' | 'spell' | 'tr' | 'dict' | 'fix' | 'neg'>) {
  const [v, setV] = useState('');
  const [hint, setHint] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  const best = q.a[0];
  const send = () => { const r = check(v, q.a); submit(r.ok, v, r.notes, r.near); };
  const long = q.t === 'tr' || q.t === 'dict' || q.t === 'fix' || q.t === 'neg';
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (v.trim()) send(); }}>
      {q.t === 'dict' ? <Audio text={best} /> : <p className="ask" lang={q.t === 'fill' || q.t === 'fix' || q.t === 'neg' ? 'en' : 'tr'}>{q.q.replace('___', '_____')}</p>}
      {q.t === 'fix' && <p className="sub">Bunu sen yazmıştın. İçinde hata var; doğrusunu yaz.</p>}
      {q.t === 'fill' && q.tr && <p className="sub">{q.tr}</p>}
      <input ref={ref} {...inputProps} aria-label="Cevabın" value={v} disabled={done} placeholder={long ? 'Cümleyi yaz' : 'Kelimeyi yaz'} onChange={(e) => setV(e.target.value)} />
      {!exam && !done && (
        <div className="row">
          {q.t === 'tr' && <Mic onText={setV} />}
          <button type="button" className="link" onClick={() => setHint(hint + 1)}>İpucu</button>
          {hint > 0 && <span className="hint" lang="en">{long ? best.split(' ').slice(0, hint).join(' ') : best.slice(0, hint)}…</span>}
        </div>
      )}
      {!done && <div className="row"><button className="btn" disabled={!v.trim()}>{exam ? 'Sonraki soru' : 'Kontrol et'}</button>
        <button type="button" className="link" onClick={() => submit(false, '')}>{exam ? 'Boş bırak' : 'Bilmiyorum'}</button></div>}
    </form>
  );
}

function Order({ q, exam, done, submit }: P<'order'>) {
  const chips = useMemo(() => {
    const ws = q.a[0].replace(/[.?!]$/, '').replace(/,/g, '').split(' ');
    // İlk kelimeyi ele vermemek için büyük harf yalnızca özel adlarda ve I'da kalır.
    if (!/^(I|I'm|I'd|Ali.*|Turkey|Monday|English)$/.test(ws[0])) ws[0] = ws[0].toLowerCase();
    let s = shuffle(ws);
    for (let i = 0; i < 5 && s.join() === ws.join(); i++) s = shuffle(ws);
    return s;
  }, [q]);
  const [picked, setPicked] = useState<number[]>([]);
  const text = picked.map((i) => chips[i]).join(' ');
  return (
    <>
      <p className="ask">{q.q}</p>
      <div className="slots" lang="en" aria-label="Kurduğun cümle">{picked.map((i) => <button key={i} className="chip" disabled={done} onClick={() => setPicked(picked.filter((x) => x !== i))}>{chips[i]}</button>)}</div>
      <div className="chips" lang="en">{chips.map((w, i) => <button key={i} className="chip" disabled={done || picked.includes(i)} onClick={() => setPicked([...picked, i])}>{w}</button>)}</div>
      {!done && <button className="btn" disabled={picked.length !== chips.length} onClick={() => submit(q.a.some((a) => normalize(a) === normalize(text)), text)}>{exam ? 'Sonraki soru' : 'Kontrol et'}</button>}
      {exam && !done && <button className="link" onClick={() => submit(false, text)}>Boş bırak</button>}
    </>
  );
}

function Match({ q, done, submit }: P<'match'>) {
  const right = useMemo(() => shuffle(q.pairs.map((_, i) => i)), [q]);
  const [sel, setSel] = useState<number>();
  const [ok, setOk] = useState<number[]>([]);
  const [bad, setBad] = useState<number>();
  const miss = useRef(0);
  const pick = (r: number) => {
    if (sel === undefined) return;
    if (r === sel) { const n = [...ok, r]; setOk(n); setSel(undefined); setBad(undefined); if (n.length === q.pairs.length) submit(miss.current <= 1, miss.current ? `${miss.current} yanlış eşleştirme` : 'hepsi doğru'); }
    else { miss.current++; setBad(r); }
  };
  return (
    <>
      <p className="sub">Önce İngilizceye, sonra anlamına dokun.</p>
      <div className="match">
        <div>{q.pairs.map(([en], i) => <button key={i} lang="en" disabled={done || ok.includes(i)} className={'opt' + (sel === i ? ' sel' : ok.includes(i) ? ' good' : '')} onClick={() => { setSel(i); setBad(undefined); speak(en); }}>{en}</button>)}</div>
        <div>{right.map((i) => <button key={i} data-pair={i} disabled={done || ok.includes(i)} className={'opt' + (ok.includes(i) ? ' good' : bad === i ? ' bad' : '')} onClick={() => pick(i)}>{q.pairs[i][1]}</button>)}</div>
      </div>
    </>
  );
}

function ErrorFind({ q, exam, done, submit }: P<'error'>) {
  const words = q.q.split(' ');
  const clean = (w: string) => w.replace(/[.,?!]/g, '');
  const [sel, setSel] = useState<number>();
  const [v, setV] = useState('');
  const send = () => {
    const r = check(v, q.fix);
    const w = clean(words[sel!]);
    submit(w === q.wrong && r.ok, `${w} → ${v || '?'}`);
  };
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (sel !== undefined && v.trim()) send(); }}>
      <p className="sub">Yanlış kelimeye dokun, sonra doğrusunu yaz.</p>
      <div className="chips big" lang="en">{words.map((w, i) => <button type="button" key={i} disabled={done} aria-pressed={sel === i} className={'chip' + (sel === i ? ' sel' : '')} onClick={() => setSel(i)}>{w}</button>)}</div>
      {sel !== undefined && <input autoFocus {...inputProps} aria-label="Doğrusu" value={v} disabled={done} placeholder={`“${clean(words[sel])}” yerine`} onChange={(e) => setV(e.target.value)} />}
      {!done && <div className="row"><button className="btn" disabled={sel === undefined || !v.trim()}>{exam ? 'Sonraki soru' : 'Kontrol et'}</button>
        <button type="button" className="link" onClick={() => submit(false, '')}>{exam ? 'Boş bırak' : 'Bilmiyorum'}</button></div>}
    </form>
  );
}

export function Feedback({ q, a, onNext, next = 'Devam' }: { q: Question; a: Answer; onNext: () => void; next?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); ref.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, []);
  const ans = answerText(q);
  const english = !['read', 'listen'].includes(q.t) && !(q.t === 'choose' && q.say);
  return (
    <aside className={'fb ' + (a.ok ? 'ok' : 'no')} role="status">
      <b>{a.ok ? 'Doğru' : 'Yanlış'}</b>
      {!a.ok && a.near && <p>Çok yaklaştın, yazıma dikkat et.</p>}
      {(!a.ok || ['fill', 'dict', 'error', 'choose'].includes(q.t)) && q.t !== 'match' && <p className="ans">{!a.ok && 'Doğrusu: '}<span lang="en">{ans}</span> {english && <Say text={ans} />}</p>}
      {q.tr && q.t !== 'fill' && <p>{q.tr}</p>}
      {!a.ok && q.w && <p>{q.w}</p>}
      {a.notes.map((n) => <p key={n} className="warn">Küçük uyarı: {n}</p>)}
      <button ref={ref} className="btn" onClick={onNext}>{next}</button>
    </aside>
  );
}
