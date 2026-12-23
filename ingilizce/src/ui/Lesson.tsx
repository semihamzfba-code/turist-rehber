import { useEffect, useRef, useState } from 'react';
import type { Session, Step } from '../lib/types.ts';
import { content } from '../lib/content.ts';
import { advance, answerInSession, findWord, finishLesson, LESSON_SEC, PHASE_END, skipToMini } from '../lib/plan.ts';
import { addWord, logOf, recordAnswer } from '../lib/progress.ts';
import { hush, speak } from '../lib/speech.ts';
import { save, state, update, useStore } from '../lib/store.ts';
import { clock, today } from '../lib/util.ts';
import { go, Say } from './bits.tsx';
import { Feedback, QuestionView, type Answer } from './Question.tsx';
import { IeltsPractice } from './Ielts.tsx';
import { Journal, OwnSentence, PictureTalk, RolePlay, Shadowing, SpeedRound } from './Activities.tsx';

const PHASES = (slot: number) => ['Önceki dersin tekrarı', slot === 2 ? 'Isınma ve örnekler' : 'Konu ve kelimeler', 'Alıştırmalar', 'Mini test'];

export function LessonScreen() {
  const s = useStore();
  const ses = s.session;
  const [paused, setPaused] = useState(false);
  const [, tick] = useState(0);
  const [result, setResult] = useState<Session>();
  const doneRef = useRef(false);

  useEffect(() => {
    if (!ses || paused || result) return;
    const t = setInterval(() => {
      if (document.hidden || !state.session) return;
      state.session.elapsed++;
      logOf(state, today()).sec++;
      if (state.session.elapsed % 5 === 0) save();
      tick((n) => n + 1);
    }, 1000);
    const hide = () => { if (document.hidden) { hush(); save(); } };
    document.addEventListener('visibilitychange', hide);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', hide); save(); };
  }, [!!ses, paused, !!result]);

  const finish = () => {
    if (doneRef.current || !state.session) return;
    doneRef.current = true;
    hush();
    setResult(state.session);
    update((st) => finishLesson(content, st, today()));
  };
  const next = () => { update((st) => advance(st.session!)); window.scrollTo(0, 0); if (state.session!.i >= state.session!.steps.length) finish(); };

  useEffect(() => { if (ses && ses.answered === ses.i) update((st) => advance(st.session!)); if (!ses && !result) go(''); else if (ses && ses.i >= ses.steps.length) finish(); }, []);
  if (result) return <Summary ses={result} />;
  if (!ses || ses.i >= ses.steps.length) return null;

  const step = ses.steps[ses.i];
  const left = ses.limit - ses.elapsed;
  const doneEx = ses.steps.slice(0, ses.i).filter((x) => x.ph === 2 && x.k === 'q').length;
  return (
    <main className="page lesson">
      <header className="top">
        <button className="icon" aria-label="Dersten çık, kaldığın yer saklanır" onClick={() => { hush(); go(''); }}>✕</button>
        <div className="phases" aria-hidden="true">{[180, 420, 660, 240].map((w, i) => <i key={i} style={{ flexGrow: w }} className={i < step.ph ? 'past' : i === step.ph ? 'now' : ''} />)}</div>
        <button className="clock" onClick={() => { hush(); setPaused(true); }} aria-label={`Kalan süre ${clock(left)}. Duraklat`}>{clock(left)} <span aria-hidden="true">❚❚</span></button>
      </header>
      <p className="phase">{PHASES(ses.kind === 'short' ? 0 : ses.slot)[step.ph]}{step.rep && ' · yanlışların tekrarı'}</p>
      {left <= 0 && <div className="over" role="status"><p>Süre doldu. İstersen sorunu tamamla.</p><div className="row"><button className="btn small" onClick={finish}>Bitir</button><button className="btn small ghost" onClick={() => update((st) => { st.session!.limit = st.session!.elapsed + 300; })}>5 dk daha</button></div></div>}
      <div hidden={paused}><StepView key={ses.i} step={step} onDone={next} /></div>
      {!paused && step.ph === 2 && step.k === 'q' && (doneEx >= 10 || ses.elapsed > PHASE_END[2]) && <button className="link" onClick={() => { update((st) => skipToMini(st.session!)); window.scrollTo(0, 0); }}>Alıştırmaları bitir, sonraki bölüme geç</button>}
      {paused && <div className="stack center pausebox"><h2>Duraklatıldı</h2><p>Kalan süre {clock(left)}</p><button className="btn" onClick={() => setPaused(false)}>Devam et</button></div>}
    </main>
  );
}

function StepView({ step, onDone }: { step: Step; onDone: () => void }) {
  const [a, setA] = useState<Answer>();
  switch (step.k) {
    case 'q': return <><QuestionView q={step.q} onAnswer={(x) => { setA(x); update((s) => { recordAnswer(s, step.q, x.ok, today()); answerInSession(s.session!, x.ok); }); }} />{a && <Feedback q={step.q} a={a} onNext={onDone} />}</>;
    case 'word': return <WordCard en={step.en} onDone={() => { update((s) => { const n = Object.keys(s.words).length; addWord(s, step.en, today()); s.session!.newWords += Object.keys(s.words).length - n; }); onDone(); }} />;
    case 'grammar': return <GrammarCard unit={step.unit} b={step.b} onDone={onDone} />;
    case 'summary': { const u = content.units[step.unit]; return <section className="stack"><h2>Kısa özet: {u.title}</h2><ul className="sum">{u.grammar.summary.map((x) => <li key={x}>{x}</li>)}</ul><Examples list={u.grammar.blocks.flatMap((x) => x.ex.slice(0, 1))} /><button className="btn" onClick={onDone}>Hatırladım</button></section>; }
    case 'own': return <OwnSentence unit={content.units[step.unit]} i={step.i} onDone={onDone} />;
    case 'journal': return <Journal unit={content.units[step.unit]} onDone={onDone} />;
    case 'shadow': return <Shadowing unit={content.units[step.unit]} onDone={onDone} />;
    case 'role': return <><RolePlay role={content.roles.find((r) => r.id === step.id)!} onDone={onDone} /><button className="link" onClick={onDone}>Bu etkinliği atla</button></>;
    case 'picture': return <><PictureTalk pic={content.pictures.find((p) => p.id === step.id)!} onDone={onDone} /><button className="link" onClick={onDone}>Bu etkinliği atla</button></>;
    case 'ielts': return <><IeltsPractice id={step.id} onDone={onDone} /><button className="link" onClick={onDone}>Bu etkinliği atla</button></>;
    case 'speed': return <SpeedRound onDone={onDone} />;
  }
}

function WordCard({ en, onDone }: { en: string; onDone: () => void }) {
  const [, tr, okunus, ex, exTr] = findWord(content, en)!.word;
  useEffect(() => { const t = setTimeout(() => speak(en), 300); return () => clearTimeout(t); }, [en]);
  return (
    <section className="stack">
      <p className="tag">Yeni kelime</p>
      <div className="word"><p className="en" lang="en">{en}</p><p className="read">okunuşu: {okunus}</p><p className="tr">{tr}</p><div className="row center"><Say text={en} label="Dinle" /><Say text={en} slow label="Yavaş" /></div></div>
      <div className="card"><p><span lang="en">{ex}</span> <Say text={ex} /></p><p className="sub">{exTr}</p></div>
      <button className="btn" onClick={onDone}>Sesli tekrar ettim, devam</button>
    </section>
  );
}
const Examples = ({ list }: { list: [string, string][] }) => <div className="card">{list.map(([e, t]) => <div key={e} className="pair"><p><b lang="en">{e}</b> <Say text={e.replace(/ [=/–·] /g, ', ')} /></p><p className="sub">{t}</p></div>)}</div>;
export function GrammarCard({ unit, b, onDone }: { unit: string; b: number; onDone?: () => void }) {
  const u = content.units[unit];
  const x = u.grammar.blocks[b] ?? u.grammar.compare;
  return <section className="stack"><h2>{x.h}</h2>
    {x.en && <p className="lead en" lang="en">{x.en} <Say text={x.en.replace(/[“”]/g, '')} /></p>}
    {u.level !== 'B1' && x.en ? <details className="card" key={x.h}><summary>Türkçe açıklama</summary><p>{x.p}</p></details> : <p className={x.en ? '' : 'lead'}>{x.p}</p>}
    <Examples list={x.ex} />{onDone && <button className="btn" onClick={onDone}>Anladım</button>}</section>;
}

function Summary({ ses }: { ses: Session }) {
  const [until, setUntil] = useState<number>();
  const [, tick] = useState(0);
  useEffect(() => { if (!until) return; const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, [until]);
  const u = content.units[ses.unit ?? content.program[Math.min(ses.day, content.program.length - 1)].unit];
  const pct = ses.miniAsked ? Math.round((ses.miniRight / ses.miniAsked) * 100) : null;
  const left = until ? Math.ceil((until - Date.now()) / 1000) : 0;
  const more = ses.kind !== 'short' && ses.slot < 2;
  return (
    <main className="page">
      <h1>Ders bitti</h1>
      <div className="tiles"><p><b>{Math.max(1, Math.round(ses.elapsed / 60))}</b>dakika</p><p><b>{ses.right}/{ses.asked}</b>doğru</p><p><b>{pct === null ? '–' : `%${pct}`}</b>mini test</p><p><b>{ses.newWords}</b>yeni kelime</p></div>
      <div className="card"><h3>Bugünün özeti</h3><ul className="sum">{u.grammar.summary.map((x) => <li key={x}>{x}</li>)}</ul></div>
      {more && <div className="card center"><h3>5 dakika mola ver</h3><p className="sub">Kalk, su iç, gözlerini dinlendir. Sonraki dersi günün başka bir saatinde de yapabilirsin.</p>
        {!until ? <button className="btn ghost" onClick={() => setUntil(Date.now() + 300_000)}>Molayı başlat</button> : <p className="huge">{left > 0 ? clock(left) : 'Mola bitti'}</p>}</div>}
      <button className="btn" onClick={() => go('')}>Ana ekrana dön</button>
      {ses.limit > LESSON_SEC && <p className="sub">Bu derse ek süre verdin.</p>}
    </main>
  );
}
