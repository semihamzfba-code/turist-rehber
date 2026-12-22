/** "Kontrol et" düğmesi ve cümle cümle sonuç. Kontrolün nasıl yapıldığını bilmez; `lib/writing` kapısını kullanır. */
import { useEffect, useRef, useState } from 'react';
import { checkWriting, errorsAsQuestions, type SentenceReport, type WritingReport, type WritingTask } from '../lib/writing/index.ts';
import { addWritingErrors } from '../lib/progress.ts';
import { update } from '../lib/store.ts';
import { today } from '../lib/util.ts';
import { ClaudeButton, Say } from './bits.tsx';

const TITLE = { ok: 'Doğru görünüyor', error: 'Düzeltilecek yer var', unsure: 'Bundan emin değilim' };

function Sentence({ r, sample }: { r: SentenceReport; sample?: string }) {
  const show = r.status === 'unsure' || (r.status === 'error' && !r.fixedSure);
  return (
    <div className={'sent ' + r.status} data-status={r.status}>
      <p className="mine" lang="en">{r.text}</p>
      <b>{TITLE[r.status]}</b>
      {r.issues.map((x, i) => x.level === 'error'
        ? <p key={i} className="fix"><span><s lang="en">{x.wrong}</s> <span className="arrow" aria-label="doğrusu">→</span> <strong lang="en">{x.right[0]}</strong>{x.right.length > 1 && <> ya da <strong lang="en">{x.right[1]}</strong></>}</span><small>{x.why}</small></p>
        : x.level === 'note'
          ? <p key={i} className="warn">Küçük uyarı: {x.rule !== 'nokta' && <><span lang="en">{x.wrong} → {x.right[0]}</span> · </>}{x.why}</p>
          : <p key={i} className="fix"><small>{x.rule !== 'zaman' && x.rule !== 'fiil-yok' && <><span lang="en">“{x.wrong}”</span>{x.right.length > 0 && <>, belki <strong lang="en">{x.right.join(' / ')}</strong></>}: </>}{x.why}</small></p>)}
      {r.status === 'error' && <p>Cümlenin düzgün hâli: <span lang="en">{r.fixed[0]}</span> <Say text={r.fixed[0]} /></p>}
      {r.status === 'error' && !r.fixedSure && <p className="sub">Bu hatayı düzelttim, ama cümlenin kalanından emin değilim.</p>}
      {r.status === 'unsure' && r.issues.every((x) => x.level !== 'unsure') && <p className="sub">Kesin bir hata bulamadım, ama bu kalıbı tanımıyorum.</p>}
      {show && sample && <p>Örnek: <span lang="en">{sample}</span> <Say text={sample} /></p>}
    </div>
  );
}

export function WritingCheck({ task, ready, onCheck, onDone, doneLabel, claude, note }: {
  task: WritingTask; ready: boolean; onCheck?: () => void; onDone: () => void; doneLabel: string; claude: string; note?: string;
}) {
  const [rep, setRep] = useState<{ key: string; r: WritingReport; added: number }>();
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const key = task.lines.join('\n');
  const changed = rep !== undefined && rep.key !== key;
  useEffect(() => { if (rep) { top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }, [rep]);
  const run = async () => {
    setBusy(true); setFail(false); onCheck?.();
    try {
      const r = await checkWriting(task);
      const qs = errorsAsQuestions(r);
      setRep({ key, r, added: qs.length ? (update((s) => addWritingErrors(s, qs, today())), qs.length) : 0 });
    } catch { setFail(true); }
    setBusy(false);
  };
  const r = rep?.r;
  return (
    <>
      {(!rep || changed) && <button className="btn" disabled={!ready || busy} onClick={run}>{busy ? 'Kontrol ediliyor…' : rep ? 'Yeniden kontrol et' : 'Kontrol et'}</button>}
      {fail && <div className="card" role="alert"><p>Kontrol açılamadı. Uygulamayı kapatıp yeniden aç. Yazdıkların duruyor; örnek cevaba bakıp devam edebilirsin.</p>{task.samples.map((x) => <p key={x} lang="en">{x}</p>)}<button className="btn ghost" onClick={onDone}>{doneLabel}</button></div>}
      {rep && r && (
        <div className="report" ref={top} tabIndex={-1} role="status">
          {changed && <p className="note">Yazını değiştirdin. Aşağıdaki sonuç önceki hâline ait.</p>}
          {r.sentences.map((x, i) => <Sentence key={i} r={x} sample={task.samples[i % task.samples.length]} />)}
          {(rep.added > 0 || note) && <p className="note">{note} {rep.added > 0 && `Hatalı ${rep.added} cümle hata defterinde; sonraki derslerde yeniden sorulur.`}</p>}
          {r.checks.length > 0 && <div className="card"><h3>Kendini kontrol et</h3>
            <ul className="auto">{r.checks.map((c) => <li key={c.label} className={c.ok ? 'ok' : ''} data-ok={c.ok}>
              <svg viewBox="0 0 24 24" role="img" aria-label={c.ok ? 'Var' : 'Bulamadım'}><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />{c.ok && <path d="M7 12.5l3.5 3.5L17 8.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}</svg>
              <span>{c.label}{!c.ok && <small className="sub"> (bunu bulamadım)</small>}</span></li>)}</ul></div>}
          {r.picture && <div className="card"><h3>Resimdeki kelimeler</h3>
            <p>{r.picture.used.length ? <>Kullandıkların: <b lang="en">{r.picture.used.join(', ')}</b></> : 'Resimdeki bir şeyin adını bulamadım.'}</p>
            {r.picture.unused.length > 0 && <p className="sub">Bunları da yazabilirsin: <span lang="en">{r.picture.unused.join(', ')}</span></p>}
            {r.picture.notSeen.length > 0 && <p className="warn">Resimde göremediğim, emin değilim: <span lang="en">{r.picture.notSeen.join(', ')}</span></p>}</div>}
          <details className="card"><summary>Örnek cevap</summary>{task.samples.map((x) => <p key={x}><span lang="en">{x}</span> <Say text={x} /></p>)}</details>
          <button className="btn" onClick={onDone}>{doneLabel}</button>
          <ClaudeButton text={claude} small />
        </div>)}
    </>
  );
}
