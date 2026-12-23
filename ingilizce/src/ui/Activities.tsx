/** Uygulamalı etkinlikler. Hepsi hem derste hem "Pratik" menüsünde aynı bileşenle çalışır. */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Picture, Question, Role, Unit } from '../lib/types.ts';
import { content } from '../lib/content.ts';
import { matchOption } from '../lib/check.ts';
import { dueWords, errorQuestions, recordAnswer } from '../lib/progress.ts';
import { drillQuestions, seenUnits, wordQuestion } from '../lib/plan.ts';
import { canRecord, canSpeak, hush, record, speak } from '../lib/speech.ts';
import { update, useStore, state } from '../lib/store.ts';
import { shuffle, today, trDate } from '../lib/util.ts';
import { ClaudeButton, inputProps, Mic, Say } from './bits.tsx';
import { Scene } from './Scene.tsx';
import { WritingCheck } from './Writing.tsx';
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

export function Journal({ unit, onDone, doneLabel = 'Devam' }: { unit: Unit } & Done) {
  const s = useStore();
  const date = today();
  const old = s.journal.find((j) => j.date === date && j.topic === unit.journal.topic);
  const [lines, setLines] = useState(old?.lines ?? ['', '', '']);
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
        <input {...inputProps} autoCapitalize="sentences" value={l} placeholder={`${i + 1}. cümle`} onChange={(e) => setLines(lines.map((x, j) => (j === i ? e.target.value : x)))} /></label>)}
      {!full && <p className="note">Üç cümle de en az iki kelime olunca kontrol edebilirsin.</p>}
      <WritingCheck task={{ kind: 'gunluk', lines, samples: unit.journal.samples }} ready={full} onCheck={store} onDone={onDone} doneLabel={doneLabel}
        note="Günlüğün kaydedildi." claude={correctionPrompt('günlüğüm', unit.journal.topic, lines)} />
    </section>
  );
}

export function JournalHistory() {
  const s = useStore();
  if (!s.journal.length) return <p className="note">Henüz günlük yazmadın.</p>;
  return <>{s.journal.map((j) => <details key={j.date + j.topic} className="card"><summary>{trDate(j.date)} · {j.topic}</summary>{j.lines.map((l, i) => <p key={i} lang="en">{l}</p>)}<ClaudeButton text={correctionPrompt('günlüğüm', j.topic, j.lines)} small /></details>)}</>;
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
  const lines = v.split('\n').filter((x) => x.trim());
  return (
    <section className="stack">
      <h2>Resmi anlat</h2>
      <Scene p={pic} />
      <div className="chips">{pic.help.map(([en, tr]) => <button key={en} className="chip" onClick={() => speak(en)}><span lang="en">{en}</span> <small>{tr}</small></button>)}</div>
      <textarea {...inputProps} autoCapitalize="sentences" rows={4} aria-label="Resmi anlatan cümlelerin" placeholder="Resimde gördüklerini 3 cümleyle anlat" value={v} onChange={(e) => setV(e.target.value)} />
      <div className="row"><Mic onText={(t) => setV((x) => (x ? x + '\n' : '') + t[0].toUpperCase() + t.slice(1) + '.')} /></div>
      <WritingCheck task={{ kind: 'resim', lines, samples: pic.samples, checks: pic.checks.map(([label, test]) => ({ label, test })), picture: { items: pic.items.map((x) => x[0]), help: pic.help.map((x) => x[0]) } }}
        ready={lines.length > 0} onDone={onDone} doneLabel={doneLabel} claude={correctionPrompt('resim anlatma çalışmam', `${pic.title} (resimde: ${pic.items.map((x) => x[0]).join(', ')})`, lines)} />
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
  return (
    <section className="stack">
      <h2>Kendi cümleni kur</h2><p className="ask small">{o.prompt}</p><p className="sub" lang="en">{o.hint}</p>
      <textarea {...inputProps} autoCapitalize="sentences" rows={3} aria-label="Cümlen" value={v} onChange={(e) => setV(e.target.value)} />
      <div className="row"><Mic onText={(t) => setV((x) => (x ? x + ' ' : '') + t[0].toUpperCase() + t.slice(1) + '.')} /></div>
      <WritingCheck task={{ kind: 'cumle', lines: v.split('\n'), samples: o.samples, checks: [{ label: o.mustNote, test: 're:' + o.must }] }} ready={v.trim().split(/\s+/).length >= 2}
        onDone={onDone} doneLabel="Devam" claude={correctionPrompt('cümle kurma çalışmam', o.prompt, [v])} />
    </section>
  );
}

export const journalUnit = (): Unit => seenUnits(content, state).at(-1) ?? content.units[content.program[0].unit];

const FORMS = [['d', "didn't"], ['s', "wasn't"], ['r', "weren't"]] as const;
/** didn't / wasn't / weren't turu: 10 soru; en çok karıştırılan tür önce gelir. */
export function DrillRound({ onDone, doneLabel = 'Devam' }: Done) {
  const s = useStore();
  const [list, setList] = useState<Question[]>([]);
  const [i, setI] = useState(0);
  const [a, setA] = useState<Answer>();
  const [hit, setHit] = useState<Record<string, [number, number]>>({});
  const start = () => { setList(drillQuestions(state, content.drill.practice, 10, Math.random)); setI(0); setHit({}); setA(undefined); window.scrollTo(0, 0); };
  const rows = (by: Record<string, [number, number]>) => <ul className="drill">{FORMS.map(([k, f]) => <li key={k}><b lang="en">{f}</b><span>{by[k] ? `${by[k][0]} / ${by[k][1]} doğru` : 'henüz soru yok'}</span></li>)}</ul>;
  if (!list.length) return <section className="stack">
    <p className="lead">Tek soru sor: cümlede asıl fiil var mı?</p>
    <div className="card"><p><b>Fiil var</b> → <b lang="en">didn't</b> + yalın fiil</p><p className="sub"><span lang="en">I didn't go.</span> Gitmedim.</p>
      <p><b>Fiil yok, I / he / she / it</b> → <b lang="en">wasn't</b></p><p className="sub"><span lang="en">I wasn't tired.</span> Yorgun değildim.</p>
      <p><b>Fiil yok, you / we / they ve çoğul</b> → <b lang="en">weren't</b></p><p className="sub"><span lang="en">They weren't at home.</span> Evde değillerdi.</p></div>
    {s.drill && <><h2>Şimdiye kadar</h2>{rows(s.drill.by)}</>}
    <button className="btn" onClick={start}>10 soruya başla</button></section>;
  if (i >= list.length) { const n = Object.values(hit).reduce((t, x) => t + x[0], 0); return <section className="stack center"><h2>Tur bitti</h2><p className="huge">{n} / {list.length}</p>{rows(hit)}<p className="sub">Yanlışların hata defterine eklendi.</p><button className="btn" onClick={start}>Bir tur daha</button><button className="btn ghost" onClick={onDone}>{doneLabel}</button></section>; }
  const q = list[i], k = q.id.split(':')[1];
  return <><p className="sub">{i + 1} / {list.length}</p><QuestionView key={q.id} q={q} onAnswer={(x) => { setA(x); setHit((h) => { const [r, t] = h[k] ?? [0, 0]; return { ...h, [k]: [r + (x.ok ? 1 : 0), t + 1] }; }); update((st) => recordAnswer(st, q, x.ok, today())); }} />
    {a && <Feedback q={q} a={a} onNext={() => { setA(undefined); setI(i + 1); }} />}</>;
}
