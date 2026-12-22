import { useEffect, useState } from 'react';
import type { ExamResult } from '../lib/types.ts';
import { content } from '../lib/content.ts';
import { finishExam, PASS, SECTIONS, SECTION_NAMES } from '../lib/exam.ts';
import { logOf } from '../lib/progress.ts';
import { hush } from '../lib/speech.ts';
import { save, state, update, useStore } from '../lib/store.ts';
import { clock, today, trDate } from '../lib/util.ts';
import { go, Page, Say } from './bits.tsx';
import { answerText, QuestionView } from './Question.tsx';

export function ExamScreen() {
  const s = useStore();
  const [, tick] = useState(0);
  const e = s.exam;
  const end = () => { hush(); const r = update((st) => finishExam(content, st, today())); go(`sonuc/${r.no}`); };
  useEffect(() => {
    if (!state.exam) { go(''); return; }
    const t = setInterval(() => {
      if (document.hidden || !state.exam) return;
      state.exam.remain--;
      logOf(state, today()).sec++;
      if (state.exam.remain <= 0) { clearInterval(t); end(); return; }
      if (state.exam.remain % 5 === 0) save();
      tick((n) => n + 1);
    }, 1000);
    return () => { clearInterval(t); save(); };
  }, []);
  if (!e) return null;
  const i = e.answers.length;
  if (i >= e.items.length) return null;
  const it = e.items[i];
  return (
    <main className="page lesson">
      <header className="top"><button className="icon" aria-label="Çık, kaldığın yer saklanır" onClick={() => { hush(); go(''); }}>✕</button><progress max={e.items.length} value={i} aria-label="İlerleme" /><b className={'clock' + (e.remain < 60 ? ' red' : '')}>{clock(e.remain)}</b></header>
      <p className="phase">{SECTION_NAMES[it.s]} · Soru {i + 1} / {e.items.length}</p>
      <QuestionView key={i} q={it.q} exam onAnswer={(a) => { hush(); update((st) => { st.exam!.answers.push({ ok: a.ok, given: a.given }); }); window.scrollTo(0, 0); if (state.exam!.answers.length >= state.exam!.items.length) end(); }} />
    </main>
  );
}

export const examName = (r: { no: number; level?: string }) => (r.level ? `${r.level} sonu sınavı` : `Deneme ${r.no}`);
const pct = ([a, b]: [number, number]) => Math.round((a / b) * 100);
function Delta({ now, prev }: { now: number; prev?: number }) {
  if (prev === undefined) return null;
  const d = now - prev;
  return <span className={'delta ' + (d > 0 ? 'up' : d < 0 ? 'down' : '')}>{d > 0 ? `▲ ${d}` : d < 0 ? `▼ ${-d}` : '= aynı'}</span>;
}

export function ResultScreen({ no }: { no: number }) {
  const s = useStore();
  const r = s.exams.find((x) => x.no === no);
  if (!r) return <Page title="Sonuç yok" back="ilerleme"><p>Bu deneme bulunamadı.</p></Page>;
  const prev: ExamResult | undefined = s.exams.filter((x) => x.no < no).at(-1);
  return (
    <Page title={examName(r)} back="">
      <p className="sub">{trDate(r.date)}{r.extra && ' · ek deneme'}</p>
      <div className="card center"><p className="huge">{r.score}</p><p>{r.total} sorudan {r.right} doğru</p>{prev ? <p>Önceki denemeye göre: <Delta now={r.score} prev={prev.score} /></p> : <p className="sub">Bu ilk denemen. Sonraki denemede değişimi burada göreceksin.</p>}</div>
      {r.level && <p className={r.score < PASS ? 'over' : 'note'}>{r.score < PASS ? `${r.level} için hedef ${PASS} puan. Program devam eder; istersen bu sınavı Pratik menüsünden yeniden çözebilirsin.` : `Tebrikler, ${r.level} seviyesini tamamladın.`}</p>}
      {r.score < PASS && <p className="over">Puan %{PASS} altında. Zayıf konuların bir sonraki dersin başında tekrar gelecek.</p>}
      <h2>Bölümler</h2>
      <div className="card">{SECTIONS.map((k) => { const v = r.sections[k]; if (!v) return null; const p = prev?.sections[k]; return <div key={k} className="meter"><span>{SECTION_NAMES[k]}</span><span>{v[0]}/{v[1]} <Delta now={pct(v)} prev={p && pct(p)} /></span><i><b style={{ width: pct(v) + '%' }} /></i></div>; })}</div>
      <h2>Yanlışların ({r.wrong.length})</h2>
      {!r.wrong.length && <p>Hiç yanlışın yok.</p>}
      {r.wrong.map(({ q, given, s: k }, i) => {
        const ans = answerText(q);
        return <div key={i} className="card wrong"><p className="tag">{SECTION_NAMES[k]}</p>
          {q.t === 'read' && <p className="sub" lang="en">{q.text}</p>}{q.t === 'listen' && <p className="sub" lang="en">Metin: {q.say} <Say text={q.say} /></p>}{q.t === 'dialog' && <p className="sub" lang="en">{q.lines[0][1]}</p>}
          {'q' in q && <p>{q.q}</p>}
          <p>Senin cevabın: <span className="bad-text">{given || 'boş'}</span></p><p>Doğrusu: <b>{ans}</b></p>{q.w ? <p>{q.w}</p> : q.tr && <p>Duyduğun cümle: {q.tr}</p>}</div>;
      })}
      <p className="sub">Yanlışların hata defterine eklendi.</p>
      <button className="btn" onClick={() => go('')}>Ana ekrana dön</button>
    </Page>
  );
}
