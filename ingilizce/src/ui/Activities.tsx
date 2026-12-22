/** Uygulamalı etkinlikler. Hepsi hem derste hem "Pratik" menüsünde aynı bileşenle çalışır. */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Picture, Role, Unit } from '../lib/types.ts';
import { content } from '../lib/content.ts';
import { matchOption, normalize } from '../lib/check.ts';
import { dueWords, errorQuestions, recordAnswer } from '../lib/progress.ts';
import { seenUnits, wordQuestion } from '../lib/plan.ts';
import { canRecord, canSpeak, hush, record, speak } from '../lib/speech.ts';
import { update, useStore, state } from '../lib/store.ts';
import { shuffle, today, trDate } from '../lib/util.ts';
import { ClaudeButton, inputProps, Mic, Say } from './bits.tsx';
import { Scene } from './Scene.tsx';
import { Feedback, QuestionView, type Answer } from './Question.tsx';

type Done = { onDone: () => void; doneLabel?: string };

export function RolePlay({ role, onDone, doneLabel = 'Devam' }: { role: Role } & Done) {
  const [at, setAt] = useState('start');
  const [log, setLog] = useState<{ node: string; said: string }[]>([]);
  const [v, setV] = useState('');
  const [help, setHelp] = useState(false);
  const [miss, setMiss] = useState(false);
  const [tr, setTr] = useState(false);
  const [started, setStarted] = useState(false);
  const node = role.nodes[at];
  const who = { garson: 'Garson', doktor: 'Doktor', vize: 'Vize memuru' }[role.role];
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (started) { speak(node.n); endRef.current?.scrollIntoView({ block: 'nearest' }); } }, [at, started]);
  useEffect(() => hush, []);
  const reply = (said: string, i: number) => { setLog([...log, { node: at, said }]); setAt(node.o[i].next); setV(''); setHelp(false); setMiss(false); setTr(false); };
  const send = (text: string) => { const i = matchOption(text, node.o.map((o) => o.t)); if (i < 0) { setMiss(true); setHelp(true); } else reply(text, i); };

  if (!started) return (
    <section className="stack"><span className="tag">{role.level}</span><h2>{role.title}</h2><p>{role.scene}</p>
      <p className="sub">Karşındaki sesli konuşur. Konuşarak, yazarak ya da cevap seçerek ilerlersin.</p>
      <button className="btn" onClick={() => setStarted(true)}>Konuşmayı başlat</button></section>
  );
  const over = node.o.length === 0;
  return (
    <section className="stack" data-role={role.id}>
      <div className="chat">
        {log.map((l, i) => <div key={i}><p className="bubble"><small>{who}</small><span lang="en">{role.nodes[l.node].n}</span></p><p className="bubble me"><small>Sen</small><span lang="en">{l.said}</span></p></div>)}
        <p className="bubble"><small>{who}</small><span lang="en">{node.n}</span>{tr && <em>{node.tr}</em>}</p>
        <div className="row"><Say text={node.n} label="Tekrar dinle" /><button className="link" onClick={() => setTr(!tr)}>{tr ? 'Çeviriyi gizle' : 'Türkçesi'}</button></div>
        <div ref={endRef} />
      </div>
      {!over && (
        <>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (v.trim()) send(v); }}>
            <input {...inputProps} aria-label="Cevabın" placeholder="Cevabını yaz" value={v} onChange={(e) => setV(e.target.value)} />
            <div className="row"><button className="btn small" disabled={!v.trim()}>Söyle</button><Mic onText={(t) => { setV(t); send(t); }} />{!help && <button type="button" className="link" onClick={() => setHelp(true)}>Seçenekleri göster</button>}</div>
          </form>
          {miss && <p className="note" role="status">Karşındaki bunu anlamadı. Aşağıdaki cevaplardan birini söyle, yaz ya da seç.</p>}
          {help && <div className="opts">{node.o.map((o, i) => <button key={i} className="opt" onClick={() => reply(o.t, i)}><span lang="en">{o.t}</span><small>{o.tr}</small></button>)}</div>}
        </>
      )}
      {over && (
        <div className="card">
          <h3>Örnek iyi cevaplar</h3>
          {log.map((l, i) => <div key={i} className="pair"><p className="sub" lang="en">{role.nodes[l.node].n}</p><p>Sen: <span lang="en">{l.said}</span></p>
            {role.nodes[l.node].o.map((o) => <p key={o.t} className="good-line"><span lang="en">{o.t}</span> <Say text={o.t} /></p>)}</div>)}
          <button className="btn" onClick={onDone}>{doneLabel}</button>
        </div>
      )}
    </section>
  );
}

export function correctionPrompt(kind: string, topic: string, lines: string[]): string {
  return `Ben ana dili Türkçe olan, ${state.level ?? 'A1'} seviyesinde İngilizce öğrenen biriyim. Aşağıda ${kind} için yazdığım İngilizce cümleler var. Konu: ${topic}.\n\nLütfen:\n1. Her cümleyi tek tek düzelt; doğruysa "doğru" de.\n2. Her yanlışın nedenini kısa ve basit Türkçeyle açıkla.\n3. Aynı şeyi daha doğal söyleyen, seviyeme uygun bir örnek ver.\n4. Sonunda çalışmam gereken en önemli bir konuyu yaz.\n\nCümlelerim:\n${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`;
}

export function Journal({ unit, onDone, doneLabel = 'Kaydet ve devam et' }: { unit: Unit } & Done) {
  const s = useStore();
  const date = today();
  const old = s.journal.find((j) => j.date === date && j.topic === unit.journal.topic);
  const [lines, setLines] = useState(old?.lines ?? ['', '', '']);
  const [saved, setSaved] = useState(false);
  const full = lines.every((l) => l.trim().split(/\s+/).length >= 2);
  const store = () => update((st) => {
    st.journal = st.journal.filter((j) => !(j.date === date && j.topic === unit.journal.topic));
    st.journal.unshift({ date, topic: unit.journal.topic, lines: lines.map((l) => l.trim()) });
  });
  return (
    <section className="stack">
      <h2>Günlük: {unit.journal.topic}</h2>
      <p className="sub">Bugün için 3 İngilizce cümle yaz. Başlangıç kalıplarını kullanabilirsin.</p>
      {lines.map((l, i) => <label key={i} className="field"><span lang="en">{unit.journal.starters[i]}</span>
        <input {...inputProps} autoCapitalize="sentences" value={l} placeholder={`${i + 1}. cümle`} onChange={(e) => { setSaved(false); setLines(lines.map((x, j) => (j === i ? e.target.value : x))); }} /></label>)}
      {!saved && <button className="btn" disabled={!full} onClick={() => { store(); setSaved(true); }}>Kaydet</button>}
      {!full && <p className="note">Üç cümle de en az iki kelime olunca kaydedebilirsin.</p>}
      {saved && <div className="card"><h3>Örnek cümleler</h3>{unit.journal.samples.map((x) => <p key={x}><span lang="en">{x}</span> <Say text={x} /></p>)}
        <p className="sub">Uygulama serbest cümleleri kendisi düzeltemez. Düzeltme için Claude’a gönder.</p>
        <ClaudeButton text={correctionPrompt('günlüğüm', unit.journal.topic, lines)} />
        <button className="btn" onClick={onDone}>{doneLabel === 'Kaydet ve devam et' ? 'Devam' : doneLabel}</button></div>}
    </section>
  );
}

export function JournalHistory() {
  const s = useStore();
  if (!s.journal.length) return <p className="note">Henüz günlük yazmadın.</p>;
  return <>{s.journal.map((j) => <details key={j.date + j.topic} className="card"><summary>{trDate(j.date)} · {j.topic}</summary>{j.lines.map((l, i) => <p key={i} lang="en">{l}</p>)}<ClaudeButton text={correctionPrompt('günlüğüm', j.topic, j.lines)} /></details>)}</>;
}

export function Shadowing({ unit, onDone, doneLabel = 'Devam' }: { unit: Unit } & Done) {
  const [i, setI] = useState(0);
  const [rate, setRate] = useState(0.6);
  const [rec, setRec] = useState<{ stop: () => Promise<string> }>();
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');
  const [text, tr] = unit.shadow[i];
  const live = useRef(rec);
  live.current = rec;
  useEffect(() => { setUrl(''); const t = setTimeout(() => speak(text, 0.6), 300); return () => clearTimeout(t); }, [i]);
  useEffect(() => () => { hush(); live.current?.stop(); }, []);
  const playMine = () => new Promise<void>((done) => { const a = new Audio(url); a.onended = a.onerror = () => done(); a.play().catch(() => done()); });
  const toggle = async () => {
    if (rec) { setRec(undefined); setUrl(await rec.stop()); return; }
    try { setErr(''); hush(); setRec(await record()); } catch { setErr('Mikrofona ulaşılamadı. Tarayıcıdan mikrofon izni ver ya da kayıt olmadan tekrar et.'); }
  };
  const last = i === unit.shadow.length - 1;
  return (
    <section className="stack">
      <h2>Gölgeleme <small>{i + 1} / {unit.shadow.length}</small></h2>
      <p className="sub">Önce dinle. Sonra sesle aynı anda, onun hızında söyle.</p>
      <p className="ask" lang="en">{text}</p><p className="sub">{tr}</p>
      {!canSpeak && <p className="note">Bu cihazda ses okuma yok. Cümleyi kendin sesli oku.</p>}
      <div className="seg" role="group" aria-label="Hız">
        <button aria-pressed={rate < 1} onClick={() => { setRate(0.6); speak(text, 0.6); }}>Yavaş</button>
        <button aria-pressed={rate === 1} onClick={() => { setRate(1); speak(text, 1); }}>Normal</button>
      </div>
      <button className="btn ghost" onClick={() => speak(text, rate)}>Tekrar çal</button>
      {canRecord && <button className={'btn ghost' + (rec ? ' live' : '')} onClick={toggle}>{rec ? 'Kaydı bitir' : 'Sesimi kaydet'}</button>}
      {url && <div className="row"><button className="btn small" onClick={playMine}>Kendi sesim</button><button className="btn small" onClick={async () => { await speak(text, rate); await playMine(); }}>İkisini karşılaştır</button></div>}
      {err && <p className="note" role="status">{err}</p>}
      <button className="btn" disabled={!!rec} onClick={() => (last ? onDone() : setI(i + 1))}>{last ? doneLabel : 'Sonraki cümle'}</button>
    </section>
  );
}

export function PictureTalk({ pic, onDone, doneLabel = 'Devam' }: { pic: Picture } & Done) {
  const [v, setV] = useState('');
  const [step, setStep] = useState<'write' | 'review'>('write');
  const [checks, setChecks] = useState<number[]>([]);
  const lines = v.split(/\n|(?<=[.!?])\s+/).filter((x) => x.trim());
  return (
    <section className="stack">
      <h2>Resmi anlat</h2>
      <Scene p={pic} />
      <div className="chips">{pic.help.map(([en, tr]) => <button key={en} className="chip" onClick={() => speak(en)}><span lang="en">{en}</span> <small>{tr}</small></button>)}</div>
      <textarea {...inputProps} autoCapitalize="sentences" rows={4} aria-label="Resmi anlatan cümlelerin" placeholder="Resimde gördüklerini 3 cümleyle anlat" value={v} onChange={(e) => setV(e.target.value)} />
      <div className="row"><Mic onText={(t) => setV((x) => (x ? x + '\n' : '') + t[0].toUpperCase() + t.slice(1) + '.')} /></div>
      {step === 'write' ? <button className="btn" disabled={lines.length < 1} onClick={() => setStep('review')}>Bitirdim</button> : (
        <div className="card">
          <h3>Örnek cevap</h3>{pic.samples.map((x) => <p key={x}><span lang="en">{x}</span> <Say text={x} /></p>)}
          <h3>Kendini kontrol et</h3>
          {pic.checks.map((x, i) => <label key={i} className="check"><input type="checkbox" checked={checks.includes(i)} onChange={() => setChecks(checks.includes(i) ? checks.filter((c) => c !== i) : [...checks, i])} />{x}</label>)}
          <ClaudeButton text={correctionPrompt('resim anlatma çalışmam', `${pic.title} (resimde: ${pic.items.map((x) => x[0]).join(', ')})`, lines)} />
          <button className="btn" onClick={onDone}>{doneLabel}</button>
        </div>)}
    </section>
  );
}

export function SpeedRound({ onDone, doneLabel = 'Devam' }: Done) {
  const s = useStore();
  const words = useMemo(() => { const k = Object.keys(s.words); return k.length >= 4 ? k : content.units[content.program[0].unit].words.map((w) => w[0]); }, []);
  const [left, setLeft] = useState<number>();
  const [n, setN] = useState(0);
  const [seq, setSeq] = useState(0);
  const [flash, setFlash] = useState('');
  const best = useRef(s.speed);
  const deck = useRef<string[]>([]);
  const q = useMemo(() => {
    if (!deck.current.length) { const due = new Set(dueWords(state, today())); const mix = shuffle(words); deck.current = [...mix.filter((w) => !due.has(w)), ...mix.filter((w) => due.has(w))]; }
    const wq = wordQuestion(content, deck.current.pop()!, Math.random() < 0.5 ? 'mean' : 'en', Math.random);
    return { q: wq, order: shuffle('o' in wq ? wq.o.map((_, i) => i) : []) };
  }, [seq]);
  const running = left !== undefined && left > 0;
  useEffect(() => { if (!running) return; const t = setTimeout(() => setLeft(left! - 1), 1000); return () => clearTimeout(t); }, [left]);
  useEffect(() => { if (left === 0) update((st) => { if (n > st.speed) st.speed = n; }); }, [left]);
  if (left === undefined) return <section className="stack"><h2>Hız turu</h2><p>60 saniyede bilebildiğin kadar kelime bil.</p><p className="sub">Rekorun: {s.speed}</p><button className="btn" onClick={() => setLeft(60)}>Başla</button><button className="link" onClick={onDone}>Atla</button></section>;
  if (!running) return <section className="stack center"><h2>Süre bitti</h2><p className="huge">{n}</p><p>{n > best.current ? 'Yeni rekor!' : `Rekorun: ${best.current}`}</p><button className="btn" onClick={onDone}>{doneLabel}</button><button className="link" onClick={() => { best.current = Math.max(best.current, n); setN(0); setLeft(60); }}>Bir tur daha</button></section>;
  const cq = q.q as Extract<typeof q.q, { t: 'choose' }>;
  return (
    <section className={'stack ' + flash}>
      <div className="row between"><b className="clock">{left} sn</b><b>{n} doğru</b></div>
      <p className="ask">{cq.q}</p>
      <div className="opts">{q.order.map((i) => <button key={seq + '-' + i} className="opt" onClick={() => {
        const ok = i === cq.a;
        update((st) => recordAnswer(st, cq, ok, today()));
        if (ok) setN(n + 1);
        setFlash(ok ? 'f-ok' : 'f-no'); setSeq(seq + 1);
      }}>{cq.o[i]}</button>)}</div>
    </section>
  );
}

export function ErrorTest({ onDone }: Done) {
  const list = useMemo(() => shuffle(errorQuestions(state).slice(0, 15)), []);
  const [i, setI] = useState(0);
  const [a, setA] = useState<Answer>();
  const [right, setRight] = useState(0);
  if (i >= list.length) return <section className="stack center"><h2>Test bitti</h2><p className="huge">{right} / {list.length}</p><p className="sub">Bir soru, farklı günlerde 3 kez doğru bilince defterden çıkar.</p><button className="btn" onClick={onDone}>Tamam</button></section>;
  return <><p className="sub">{i + 1} / {list.length}</p><QuestionView key={list[i].id} q={list[i]} onAnswer={(x) => { setA(x); if (x.ok) setRight(right + 1); update((s) => recordAnswer(s, list[i], x.ok, today())); }} />
    {a && <Feedback q={list[i]} a={a} onNext={() => { setA(undefined); setI(i + 1); }} />}</>;
}

export function OwnSentence({ unit, i, onDone }: { unit: Unit; i: number } & Done) {
  const o = unit.own[i];
  const [v, setV] = useState('');
  const [show, setShow] = useState(false);
  const okForm = new RegExp(o.must, 'i').test(normalize(v));
  return (
    <section className="stack">
      <h2>Kendi cümleni kur</h2><p className="ask small">{o.prompt}</p><p className="sub" lang="en">{o.hint}</p>
      <textarea {...inputProps} autoCapitalize="sentences" rows={3} aria-label="Cümlen" value={v} onChange={(e) => { setV(e.target.value); setShow(false); }} />
      <div className="row"><Mic onText={(t) => setV((x) => (x ? x + ' ' : '') + t[0].toUpperCase() + t.slice(1) + '.')} /></div>
      {!show ? <button className="btn" disabled={v.trim().split(/\s+/).length < 2} onClick={() => setShow(true)}>Örneklerle karşılaştır</button> : (
        <div className="card">
          {!okForm && <p className="warn">{o.mustNote}</p>}
          {!/^[A-ZÇĞİÖŞÜ]/.test(v.trim()) && <p className="warn">Cümle büyük harfle başlar.</p>}
          {!/[.!?]$/.test(v.trim()) && <p className="warn">Cümlenin sonuna nokta koy.</p>}
          <h3>Örnek cevaplar</h3>{o.samples.map((x) => <p key={x}><span lang="en">{x}</span> <Say text={x} /></p>)}
          <ClaudeButton text={correctionPrompt('cümle kurma çalışmam', o.prompt, [v])} />
          <button className="btn" onClick={onDone}>Devam</button>
        </div>)}
    </section>
  );
}

export const journalUnit = (): Unit => seenUnits(content, state).at(-1) ?? content.units[content.program[0].unit];
