/** IELTS ekranları: deneme, sonuç, alıştırma ve menü. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { IeltsGroup, IeltsPart, IeltsQ, IeltsResult, IeltsSec, IeltsTask } from '../lib/types.ts';
import { content } from '../lib/content.ts';
import { answerOf, asQuestion, band, bandText, countWords, endSection, evidence, finishIelts, ieltsName, ieltsOf, isRight, letter, MOD_NAMES, optionsOf, overall, partsOf, questionsOf, SEC_INFO, SEC_NAMES, SEC_TIME, shown, startIelts, talkOf, talkSteps, tasksOf, textStats } from '../lib/ielts.ts';
import { nextSlot } from '../lib/plan.ts';
import { addWritingErrors, logOf, recordAnswer } from '../lib/progress.ts';
import { canRecord, canSpeak, englishVoices, hush, record, speak, speakScript } from '../lib/speech.ts';
import { save, state, update, useStore } from '../lib/store.ts';
import { clock, today, trDate } from '../lib/util.ts';
import { checkWriting, errorsAsQuestions, type SentenceReport } from '../lib/writing/index.ts';
import { ClaudeButton, go, inputProps, Mic, Page, Say } from './bits.tsx';
import { Task1Chart } from './Chart.tsx';

type Ans = Record<string, string>;
/** Deneme seti (T1, T2) ya da alıştırma kimliği (SP1) */
const talkById = (k: string) => content.ielts.speaking.find((t) => t.id === k) ?? talkOf(content, k);
const NOTE = 'Puanlar yaklaşık bir tahmindir, resmî IELTS sonucu değildir.';
const INS: Record<IeltsGroup['type'], string> = {
  gap: 'Boşlukları kayıttaki ya da metindeki kelimeyle doldur. Kelime sınırına uy.', tfng: 'TRUE: metin aynısını söylüyor. FALSE: tersini söylüyor. NOT GIVEN: metinde yok.', ynng: 'YES: yazar böyle düşünüyor. NO: tersini düşünüyor. NOT GIVEN: görüşü belli değil.',
  mcq: 'Doğru seçeneği işaretle.', match: 'Her soru için listeden bir harf seç.', headings: 'Her paragrafa uygun başlığı seç. Bazı başlıklar açıkta kalır.', paramatch: 'Her soru için bir harf seç.',
};

/* ---------- Sorular ---------- */
function QInput({ g, q, n, value, onChange }: { g: IeltsGroup; q: IeltsQ; n: number; value: string; onChange: (v: string) => void }) {
  if (g.type === 'gap') {
    const [a, b] = q.q.split('___');
    return <div className="iq"><b className="qn">{n}</b><p lang="en">{a}<input {...inputProps} type="text" className="gap" aria-label={`Soru ${n}`} value={value} onChange={(e) => onChange(e.target.value)} />{b}</p></div>;
  }
  const o = optionsOf(g, q);
  if (g.type === 'mcq' || g.type === 'tfng' || g.type === 'ynng') return (
    <fieldset className="iq"><legend lang="en"><b className="qn">{n}</b> {q.q}</legend>
      <div className={g.type === 'mcq' ? 'opts' : 'tri'}>{o.map((x, i) => <button key={x} type="button" lang="en" className={'opt' + (value === String(i) ? ' sel' : '')} aria-pressed={value === String(i)} onClick={() => onChange(String(i))}>{g.type === 'mcq' && <b>{letter(i)} </b>}{x}</button>)}</div></fieldset>
  );
  return <label className="iq pick"><span lang="en"><b className="qn">{n}</b> {q.q}</span>
    <select aria-label={`Soru ${n}`} value={value} onChange={(e) => onChange(e.target.value)}><option value="">Seç</option>{o.map((_, i) => <option key={i} value={i}>{letter(i)}</option>)}</select></label>;
}

function Group({ g, from, ans, set, mark }: { g: IeltsGroup; from: number; ans: Ans; set: (id: string, v: string) => void; mark?: (q: IeltsQ) => ReactNode }) {
  const list = (g.type === 'match' || g.type === 'headings') && g.opts;
  return (
    <section className="group">
      <h3>Soru {from}–{from + g.qs.length - 1}</h3>
      <p lang="en"><b>{g.ins}</b></p><p className="sub">{INS[g.type]}</p>
      {list && <ul className="letters" lang="en">{list.map((x, i) => <li key={x}><b>{letter(i)}</b> {x}</li>)}</ul>}
      {g.qs.map((q, i) => <div key={q.id} data-q={q.id}><QInput g={g} q={q} n={from + i} value={ans[q.id] ?? ''} onChange={(v) => set(q.id, v)} />{mark?.(q)}</div>)}
    </section>
  );
}
const Passage = ({ p }: { p: IeltsPart }) => <div className="passage" lang="en"><h2>{p.title}</h2>{p.text!.map(([l, t], i) => (l === '#' ? <h3 key={i}>{t}</h3> : <p key={i}>{l && <b>{l} </b>}{t}</p>))}</div>;
const Script = ({ p }: { p: IeltsPart }) => <div lang="en" className="script">{p.script!.map(([, who, t], i) => <p key={i}><b>{who}:</b> {t}</p>)}</div>;

/** Kayıt çalar. Denemede bir kez, alıştırmada istendiği kadar. */
function Player({ p, once, played, onPlayed }: { p: IeltsPart; once: boolean; played: number; onPlayed: (n: number) => void }) {
  const [on, setOn] = useState(false);
  const [slow, setSlow] = useState(false);
  const stop = useRef<(() => void) | undefined>(undefined);
  const total = p.script!.length, over = played >= total;
  useEffect(() => () => stop.current?.(), []);
  const start = (from: number) => { setOn(true); stop.current = speakScript(p.script!, from, slow ? 0.75 : 1, onPlayed, () => setOn(false)); };
  const noVoice = !canSpeak || !englishVoices().length;
  return (
    <div className="card player">
      <p>{p.about}</p>
      {canSpeak && (on ? <><progress max={total} value={played} aria-label="Kayıt ilerlemesi" /><p role="status">Kayıt çalıyor…</p>{!once && <button className="btn small ghost" onClick={() => { stop.current?.(); setOn(false); }}>Durdur</button>}</>
        : over && once ? <p role="status"><b>Kayıt bitti.</b> Sınavda olduğu gibi yeniden çalınmaz. Cevaplarını kontrol et.</p>
          : <>{!played && <p className="sub">Önce soruları oku, sonra kaydı başlat.{once && ' Kayıt yalnızca bir kez çalınır.'}</p>}
            <button className="btn" onClick={() => { const from = over ? 0 : played; if (over) onPlayed(0); start(from); }}>{over ? 'Yeniden dinle' : played ? 'Kaydı sürdür' : 'Kaydı başlat'}</button>
            {!once && <label className="check"><input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} />Yavaş oku</label>}</>)}
      {noVoice && <details><summary>Ses yoksa metni aç</summary><p className="sub">Bu cihazda İngilizce ses bulunamadı. Metni okuyarak çözersen dinleme puanı gerçeği göstermez.</p><Script p={p} /></details>}
    </div>
  );
}

/** Okuma: metin ve sorular iki sekmede; her sekme kaldığı yeri hatırlar. */
function ReadPart({ p, children }: { p: IeltsPart; children: ReactNode }) {
  const [tab, setTab] = useState(0);
  const pos = useRef([0, 0]);
  const swap = (t: number) => { if (t === tab) return; pos.current[tab] = window.scrollY; setTab(t); requestAnimationFrame(() => window.scrollTo(0, pos.current[t])); };
  return <><div className="seg sticky" role="group" aria-label="Görünüm"><button aria-pressed={tab === 0} onClick={() => swap(0)}>Metin</button><button aria-pressed={tab === 1} onClick={() => swap(1)}>Sorular</button></div>
    <div hidden={tab !== 0}><Passage p={p} /></div><div hidden={tab !== 1} className="stack">{children}</div></>;
}

/* ---------- Yazma ---------- */
export const TaskPrompt = ({ t }: { t: IeltsTask }) => <>
  <p lang="en">You should spend about {t.kind === '2' ? 40 : 20} minutes on this task.</p>
  <p className="ask small" lang="en">{t.q}</p>
  {t.points.length > 0 && <div lang="en"><p>In your letter:</p><ul className="sum">{t.points.map((x) => <li key={x}>{x}</li>)}</ul></div>}
  <p lang="en"><b>Write at least {t.kind === '2' ? 250 : 150} words.</b></p>
  {t.chart && <Task1Chart c={t.chart} />}</>;
function WriteBox({ t, value, onChange }: { t: IeltsTask; value: string; onChange: (v: string) => void }) {
  const n = countWords(value), min = t.kind === '2' ? 250 : 150;
  return <><textarea {...inputProps} autoCapitalize="sentences" rows={12} aria-label="Yazın" placeholder="Buraya İngilizce yaz. Paragraflar arasında boş satır bırak." value={value} onChange={(e) => onChange(e.target.value)} />
    <p className={n < min ? 'sub' : 'good-line'} role="status">{n} / {min} kelime</p></>;
}
const chartText = (t: IeltsTask) => !t.chart ? '' : t.chart.type === 'process' ? `\nŞemadaki aşamalar: ${t.chart.steps!.join(' → ')}` : `\nGrafikteki sayılar (${t.chart.unit}): ${t.chart.series!.map(([n, v]) => `${n}: ${t.chart!.x!.map((x, i) => `${x} = ${v[i]}`).join(', ')}`).join(' | ')}`;
export const writingPrompt = (t: IeltsTask, text: string) => `Ben ana dili Türkçe olan ve IELTS ${t.kind === '1A' ? 'Academic' : t.kind === '1G' ? 'General Training' : ''} sınavına hazırlanan biriyim. Aşağıda Writing Task ${t.kind[0]} için yazdığım metin var.\n\nGörev: ${t.q}${t.points.length ? `\nMektupta istenenler: ${t.points.join('; ')}` : ''}${chartText(t)}\n\nLütfen:\n1. Resmî dört ölçüte göre (${t.kind === '2' ? 'Task Response' : 'Task Achievement'}, Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy) ayrı ayrı 0–9 arası tahmini puan ver ve nedenini kısa Türkçeyle yaz. Nazik olmak için puanı yükseltme.\n2. En önemli beş yanlışımı "yanlış → doğru" biçiminde göster ve Türkçe açıkla.\n3. Bir paragrafımı, fikrimi değiştirmeden daha iyi bir dille yeniden yaz.\n4. Puanımı en çok yükseltecek tek şeyi söyle.\n\nMetnim (${countWords(text)} kelime):\n${text}`;

/** Kesin dil hataları ve ölçülebilen özellikler. Puan vermez. */
function WritingReview({ t, text }: { t: IeltsTask; text: string }) {
  const [errs, setErrs] = useState<SentenceReport[]>();
  const st = useMemo(() => textStats(text, t.kind, t.q), [text]);
  useEffect(() => {
    let live = true;
    const lines = text.split('\n').filter((l) => l.trim() && !/^(dear|yours|best|kind|regards|sincerely|love|many thanks)\b/i.test(l.trim()));
    checkWriting({ kind: 'cumle', lines, samples: t.sample }).then((r) => { if (!live) return; setErrs(r.sentences.filter((x) => x.status === 'error')); const qs = errorsAsQuestions(r); if (qs.length) update((s) => addWritingErrors(s, qs, today())); }).catch(() => live && setErrs([]));
    return () => { live = false; };
  }, [text]);
  const rows: [boolean, string][] = [
    [st.words >= st.min, `${st.words} kelime (en az ${st.min})`],
    [st.paragraphs >= (t.kind === '1G' ? 3 : 4), `${st.paragraphs} paragraf (${t.kind === '1G' ? '3' : '4'} ve üstü iyi)`],
    ...(t.kind === '1A' ? [[st.overview, st.overview ? 'Genel bakış cümlesi var' : 'Genel bakış (Overall) cümlesi bulamadım'] as [boolean, string]] : []),
    [st.linkers.length >= 4, `Bağlaçlar: ${st.linkers.join(', ') || 'bulamadım'}`],
    ...(st.short.length ? [[false, `Resmî yazıda kısaltma kullanma: ${st.short.join(', ')}`] as [boolean, string]] : []),
    ...(st.repeated.length ? [[false, `Çok tekrar eden: ${st.repeated.map(([w, n]) => `${w} (${n})`).join(', ')}`] as [boolean, string]] : []),
  ];
  return <>
    <ul className="auto">{rows.map(([ok, x]) => <li key={x} className={ok ? 'ok' : ''}><svg viewBox="0 0 24 24" role="img" aria-label={ok ? 'Tamam' : 'Dikkat'}><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />{ok && <path d="M7 12.5l3.5 3.5L17 8.5" fill="none" stroke="currentColor" strokeWidth="2.6" />}</svg><span>{x}</span></li>)}</ul>
    {!errs ? <p className="sub">Dil kontrol ediliyor…</p> : errs.length ? <><h3>Kesin yanlışlar ({errs.length})</h3>{errs.map((r, i) => <div key={i} className="sent error"><p lang="en">{r.text}</p>{r.issues.filter((x) => x.level === 'error').map((x, j) => <p key={j} className="fix"><span><s lang="en">{x.wrong}</s> → <strong lang="en">{x.right[0] || '(silinir)'}</strong></span><small>{x.why}</small></p>)}</div>)}<p className="sub">Bu cümleler hata defterine eklendi.</p></>
      : <p className="sub">Kesin bir dil hatası bulamadım. Bu, metnin hatasız olduğu anlamına gelmez; ayrıntılı değerlendirme için Claude’a gönder.</p>}
    <details><summary>Örnek cevap</summary>{t.sample.map((x) => <p key={x} lang="en" className="pre">{x}</p>)}</details></>;
}

/* ---------- Konuşma ---------- */
function Recorder() {
  const [rec, setRec] = useState<{ stop: () => Promise<string> }>();
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');
  const live = useRef(rec); live.current = rec;
  useEffect(() => () => { live.current?.stop(); }, []);
  if (!canRecord) return null;
  return <><button type="button" className={'say' + (rec ? ' live' : '')} onClick={async () => { if (rec) { setRec(undefined); setUrl(await rec.stop()); return; } try { setErr(''); hush(); setRec(await record()); } catch { setErr('Mikrofona ulaşılamadı.'); } }}>{rec ? 'Kaydı bitir' : 'Sesimi kaydet'}</button>
    {url && <button type="button" className="say" onClick={() => new Audio(url).play().catch(() => {})}>Kaydımı dinle</button>}{err && <p className="note">{err}</p>}</>;
}
function Countdown({ sec, onEnd, label }: { sec: number; onEnd?: () => void; label: string }) {
  const [left, setLeft] = useState(sec);
  useEffect(() => { if (left <= 0) { onEnd?.(); return; } const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  return <p role="timer"><b className="clock">{clock(left)}</b> {left > 0 ? label : 'Süre doldu. Cümleni bitir.'}</p>;
}
/** Sınav görevlisinin sorularını sırayla sorar; cevaplar yazıya dökülür. */
function Talk({ set, ans, put, onDone, samples }: { set: string; ans: Ans; put: (id: string, v: string) => void; onDone: () => void; samples?: boolean }) {
  const t = talkById(set), steps = useMemo(() => talkSteps(t), [set]);
  const posKey = `${t.id}:pos`;
  const i = Math.min(+(ans[posKey] ?? 0), steps.length - 1), q = steps[i];
  const [talk, setTalk] = useState(false);
  const v = ans[q.id] ?? '';
  useEffect(() => { setTalk(false); if (q.cue) { speak("Now I'm going to give you a topic. You have one minute to prepare."); return hush; } const h = setTimeout(() => speak(q.q), 300); return () => { clearTimeout(h); hush(); }; }, [q.id]);
  const last = i === steps.length - 1;
  return (
    <section className="stack">
      <p className="phase">Part {q.part}{q.topic && ` · ${q.topic}`} · Soru {i + 1} / {steps.length}</p>
      {q.cue ? <div className="card cue" lang="en"><p className="ask small">{t.cue.topic}</p><p>You should say:</p><ul className="sum">{t.cue.points.map((x) => <li key={x}>{x}</li>)}</ul><p>{t.cue.end}</p></div>
        : <p className="ask small" lang="en">{q.q} <Say text={q.q} label="Yeniden sor" /></p>}
      {q.cue && !talk ? <>
        <Countdown key="hazir" sec={60} label="hazırlık. Anahtar kelimeler not al." onEnd={() => setTalk(true)} />
        <textarea {...inputProps} rows={4} aria-label="Notların" placeholder="Notların" value={ans[`${q.id}:not`] ?? ''} onChange={(e) => put(`${q.id}:not`, e.target.value)} />
        <button className="btn" onClick={() => setTalk(true)}>Hazırım, konuşmaya başla</button></> : <>
        {q.cue && <><Countdown key="konus" sec={120} label="konuşma. En az bir dakika konuş." />{ans[`${q.id}:not`] && <p className="note pre" lang="en">{ans[`${q.id}:not`]}</p>}</>}
        <div className="row"><Mic key={q.id} long onText={(x) => put(q.id, ((ans[q.id] ?? '') + ' ' + x[0].toUpperCase() + x.slice(1) + '.').trim())} /><Recorder key={'r' + q.id} /></div>
        <textarea {...inputProps} autoCapitalize="sentences" rows={q.cue ? 8 : 4} aria-label="Cevabın" placeholder="Konuş ya da cevabını yaz" value={v} onChange={(e) => put(q.id, e.target.value)} />
        {samples && <details className="card" key={'o' + q.id}><summary>Örnek cevap</summary><p lang="en">{q.sample} <Say text={q.sample} /></p></details>}
        <button className="btn" onClick={() => { hush(); window.scrollTo(0, 0); if (last) onDone(); else put(posKey, String(i + 1)); }}>{last ? 'Konuşmayı bitir' : 'Sonraki soru'}</button></>}
    </section>
  );
}
const talkText = (set: string, ans: Ans) => talkSteps(talkById(set)).map((q) => `Examiner: ${q.q}\nBen: ${ans[q.id]?.trim() || '(cevap yok)'}`).join('\n\n');
export const speakingPrompt = (set: string, ans: Ans) => `Ben ana dili Türkçe olan ve IELTS Speaking sınavına hazırlanan biriyim. Aşağıda bir denemede verdiğim cevapların yazıya dökülmüş hâli var (konuşma tanıma küçük hatalar yapmış olabilir, telaffuzumu duyamazsın).\n\nLütfen:\n1. Fluency and Coherence, Lexical Resource ve Grammatical Range and Accuracy için ayrı ayrı 0–9 arası tahmini puan ver ve nedenini kısa Türkçeyle yaz.\n2. En önemli beş yanlışımı "yanlış → doğru" biçiminde göster.\n3. En zayıf iki cevabımı, fikrimi değiştirmeden daha doğal hâle getir.\n4. Cevaplarımı uzatmak için bir öneri ver.\n\n${talkText(set, ans)}`;

/* ---------- Kendi değerlendirmen ---------- */
type Crit = [string, [number, string][]];
const CRIT: Record<'W' | 'S', Crit[]> = {
  W: [
    ['Görevi yaptım mı?', [[4, 'Sorunun bir kısmına cevap verdim ya da yazım çok kısa'], [5, 'Cevap verdim ama fikirlerim az gelişmiş'], [6, 'Sorunun tamamına değindim, bazı fikirler zayıf'], [7, 'Hepsine açık ve gelişmiş cevap verdim'], [8, 'Her fikir tam gelişmiş, eksik yok']]],
    ['Düzen ve bağlantı', [[4, 'Paragraf yok ya da sıra karışık'], [5, 'Paragraf var, bağlaçlar az ya da hep aynı'], [6, 'Sıra anlaşılır, bağlaçlar bazen yapay'], [7, 'Her paragrafın tek ana fikri var, akış rahat'], [8, 'Okuyan hiç durmadan izler']]],
    ['Kelime', [[4, 'Aynı basit kelimeler, sık yazım hatası'], [5, 'Yeterli ama sınırlı, hatalar göze batıyor'], [6, 'Çeşitli, bazen yanlış kelime'], [7, 'Az bilinen kelimeleri de yerinde kullandım'], [8, 'Zengin ve neredeyse hatasız']]],
    ['Gramer', [[4, 'Çoğunlukla kısa cümle, çok hata'], [5, 'Uzun cümleleri denedim, çoğu hatalı'], [6, 'Kısa ve uzun karışık, hatalar anlamı bozmuyor'], [7, 'Karmaşık cümlelerin çoğu doğru'], [8, 'Cümlelerin büyük bölümü hatasız']]],
  ],
  S: [
    ['Akıcılık', [[4, 'Sık ve uzun durdum'], [5, 'Konuştum ama çok duraksadım, kendimi çok düzelttim'], [6, 'Uzun konuşabildim, bazen takıldım'], [7, 'Zorlanmadan uzun konuştum'], [8, 'Rahat ve akıcıydım, nadiren durdum']]],
    ['Kelime', [[4, 'Yalnızca bildik konularda konuşabildim'], [5, 'Kelime ararken takıldım'], [6, 'Çoğu konuda yetti, bilmediğimi tarif ettim'], [7, 'Çeşitli ve doğal kelimeler kullandım'], [8, 'Her konuda rahatça kelime buldum']]],
    ['Gramer', [[4, 'Basit cümlelerde bile hata'], [5, 'Basit cümleler doğru, uzunlar hatalı'], [6, 'Kısa ve uzun karışık, bazı hatalar'], [7, 'Çoğu cümle hatasız'], [8, 'Neredeyse hepsi hatasız']]],
    ['Telaffuz (kaydını dinleyerek)', [[4, 'Anlaşılması çoğu yerde zor'], [5, 'Bazı kelimeler anlaşılmıyor'], [6, 'Genelde anlaşılır'], [7, 'Kolay anlaşılır, vurgu çoğunlukla doğru'], [8, 'Hep kolay anlaşılır']]],
  ],
};
function SelfRate({ kind, value, onChange }: { kind: 'W' | 'S'; value: number[]; onChange: (v: number[]) => void }) {
  return <div className="stack">{CRIT[kind].map(([name, opts], i) => <label key={name} className="field"><span>{name}</span>
    <select value={value[i] || ''} onChange={(e) => onChange([0, 1, 2, 3].map((j) => (j === i ? +e.target.value : value[j] ?? 0)))}><option value="">Seç</option>{opts.map(([n, d]) => <option key={n} value={n}>{n}: {d}</option>)}</select>{value[i] > 0 && <small>{opts.find(([n]) => n === value[i])?.[1]}</small>}</label>)}</div>;
}
function GivenBand({ r, sec }: { r: IeltsResult; sec: 'W' | 'S' }) {
  return <label className="field"><span>Claude ya da öğretmenin puan verdiyse gir (kendi puanının yerine geçer)</span>
    <select value={r.given[sec] ?? ''} onChange={(e) => update(() => { if (e.target.value) r.given[sec] = +e.target.value; else delete r.given[sec]; })}><option value="">Yok</option>{Array.from({ length: 17 }, (_, i) => 1 + i / 2).map((x) => <option key={x} value={x}>{bandText(x)}</option>)}</select></label>;
}

/* ---------- Deneme ---------- */
export function IeltsScreen() {
  const s = useStore();
  const [, tick] = useState(0);
  const [sure, setSure] = useState(false);
  const run = s.ielts?.run;
  const sec = run?.secs[run.i];
  const end = () => {
    hush(); setSure(false); window.scrollTo(0, 0);
    let no = 0;
    update((st) => { if (endSection(st.ielts!.run!)) no = finishIelts(content, st, today()).no; });
    if (no) { if (!state.ielts!.results[no - 1].extra) update((st) => nextSlot(content, st)); go(`ielts-sonuc/${no}`); }
  };
  useEffect(() => { if (!state.ielts?.run) go(''); }, []);
  useEffect(() => {
    if (!run || run.wait) return;
    const t = setInterval(() => {
      const r = state.ielts?.run;
      if (document.hidden || !r) return;
      r.remain--; logOf(state, today()).sec++;
      if (r.remain <= 0) { clearInterval(t); end(); return; }
      if (r.remain % 5 === 0) save();
      tick((n) => n + 1);
    }, 1000);
    return () => { clearInterval(t); save(); };
  }, [run?.i, run?.wait]);
  if (!run || !sec) return null;
  // Yazılanlar her tuşta ekranda, birkaç saniyede bir kayıtta güncellenir.
  const put = (id: string, v: string) => { run.ans[id] = v; tick((n) => n + 1); };
  const leave = () => { hush(); save(); go(''); };
  const setPart = (n: number) => { hush(); setSure(false); update(() => { run.part = n; }); window.scrollTo(0, 0); };
  if (run.wait) return (
    <main className="page lesson"><header className="top"><button className="icon" aria-label="Çık, kaldığın yer saklanır" onClick={leave}>✕</button><h1>{SEC_NAMES[sec]}</h1></header>
      <p className="sub">{ieltsName(run.secs)} · {MOD_NAMES[run.mod]}{run.secs.length > 1 && ` · Bölüm ${run.i + 1} / 4`}</p>
      <div className="card"><p><b>{SEC_INFO[sec]}, {SEC_TIME[sec] / 60} dakika</b></p>
        <p>{{ L: 'Dört kayıt var. Her kayıt yalnızca bir kez çalınır. Başlatmadan önce soruları oku. Kulaklık iyi olur.', R: 'Üç kısım var. Her birine yaklaşık 20 dakika ayır. Metin ile sorular arasında istediğin kadar geçebilirsin.', W: 'Görev 1 en az 150, Görev 2 en az 250 kelime. Görev 2 iki kat değerli; ona 40 dakika ayır.', S: 'Sorular sesli sorulur. Konuşarak cevap ver ya da yaz. Kart konuşmasından önce bir dakika hazırlanırsın.' }[sec]}</p></div>
      {run.i > 0 && <p className="note">İstersen ara ver. Bu ekrandayken süre işlemez, uygulamayı kapatsan da kaldığın yerden sürer.</p>}
      <button className="btn main" onClick={() => update(() => { run.wait = false; })}>{SEC_NAMES[sec]} bölümünü başlat</button>
      <p className="sub">{NOTE}</p></main>
  );
  const parts = sec === 'L' || sec === 'R' ? partsOf(content, run.set, sec, run.mod) : [];
  const tasks = sec === 'W' ? tasksOf(content, run.set, run.mod) : [];
  const n = sec === 'W' ? 2 : parts.length;
  const p = parts[run.part];
  let from = 1 + parts.slice(0, run.part).reduce((k, x) => k + questionsOf(x).length, 0);
  const empty = parts.flatMap(questionsOf).filter(({ q }) => !run.ans[q.id]?.trim()).length;
  const groups = p?.groups.map((g) => { const f = from; from += g.qs.length; return <Group key={p.id + f} g={g} from={f} ans={run.ans} set={put} />; });
  return (
    <main className="page lesson">
      <header className="top"><button className="icon" aria-label="Çık, kaldığın yer saklanır" onClick={leave}>✕</button><b className="grow">{SEC_NAMES[sec]}</b><b className={'clock' + (run.remain < 300 ? ' red' : '')}>{clock(run.remain)}</b></header>
      {n > 0 && <div className="seg" role="group" aria-label="Kısımlar">{Array.from({ length: n }, (_, i) => <button key={i} aria-pressed={i === run.part} onClick={() => setPart(i)}>{sec === 'W' ? `Görev ${i + 1}` : `${i + 1}. kısım`}</button>)}</div>}
      {sec === 'L' && <><Player key={p.id} p={p} once played={run.played[p.id] ?? 0} onPlayed={(k) => update(() => { run.played[p.id] = k; })} />{groups}</>}
      {sec === 'R' && <ReadPart key={p.id} p={p}>{groups}</ReadPart>}
      {sec === 'W' && <section className="stack" key={run.part}><TaskPrompt t={tasks[run.part]} /><WriteBox t={tasks[run.part]} value={run.ans[tasks[run.part].id] ?? ''} onChange={(v) => put(tasks[run.part].id, v)} /></section>}
      {sec === 'S' ? <Talk set={run.set} ans={run.ans} put={put} onDone={end} />
        : run.part < n - 1 ? <button className="btn ghost" onClick={() => setPart(run.part + 1)}>{sec === 'W' ? 'Görev 2’ye geç' : 'Sonraki kısım'}</button>
          : !sure ? <button className="btn" onClick={() => setSure(true)}>{SEC_NAMES[sec]} bölümünü bitir</button>
            : <div className="over" role="alert"><p>{sec === 'W' ? 'Yazını bitirdin mi?' : empty ? `${empty} soru boş. Yanlış cevap puan götürmez; tahmin etmek ister misin?` : 'Bütün sorular dolu.'} Bitirince geri dönemezsin.</p><div className="row"><button className="btn small" onClick={end}>Evet, bitir</button><button className="btn small ghost" onClick={() => setSure(false)}>Geri dön</button></div></div>}
    </main>
  );
}

/* ---------- Sonuç ---------- */
function Review({ r, sec }: { r: IeltsResult; sec: 'L' | 'R' }) {
  let n = 0;
  return <>{partsOf(content, r.set, sec, r.mod).map((p) => {
    const rows = questionsOf(p).map((x) => ({ ...x, n: ++n, ok: isRight(x.q, r.ans[x.q.id]) }));
    const wrong = rows.filter((x) => !x.ok);
    return <details key={p.id} className="card"><summary>{p.title}: {rows.length - wrong.length}/{rows.length}</summary>
      {!wrong.length && <p>Hepsi doğru.</p>}
      {wrong.map(({ g, q, n: k }) => <div key={q.id} className="pair"><p lang="en"><b>{k}.</b> {q.q}</p><p>Senin cevabın: <span className="bad-text" lang="en">{shown(g, q, r.ans[q.id]) || 'boş'}</span></p><p>Doğrusu: <b lang="en">{answerOf(g, q)}</b></p>{q.ev[0] !== '@' && <p className="sub" lang="en">“{evidence(p, q)}” {p.script && <Say text={q.ev} />}</p>}<p>{q.w}</p></div>)}
      <details><summary>{p.script ? 'Kaydın metni' : 'Metnin tamamı'}</summary>{p.script ? <Script p={p} /> : <Passage p={p} />}</details></details>;
  })}</>;
}
export function IeltsResultScreen({ no }: { no: number }) {
  const s = useStore();
  const all = s.ielts?.results ?? [], r = all.find((x) => x.no === no);
  if (!r) return <Page title="Sonuç yok" back="ilerleme"><p>Bu deneme bulunamadı.</p></Page>;
  const before = (sec: IeltsSec) => all.filter((x) => x.no < no).map((x) => band(x, sec)).filter((x) => x !== undefined).at(-1);
  const o = overall(r);
  const rate = (k: string, v: number[]) => update(() => { r.rate[k] = v; });
  return (
    <Page title={ieltsName(r.secs)} back="">
      <p className="sub">{trDate(r.date)} · {MOD_NAMES[r.mod]}{r.extra && ' · ek deneme'}</p>
      {r.secs.length > 1 && <div className="card center"><p className="sub">Tahmini genel puan</p><p className="huge">{bandText(o)}</p>{o === undefined && <p>Yazma ve konuşmayı aşağıda değerlendirince görünür.</p>}</div>}
      <div className="tiles">{r.secs.map((sec) => { const b = band(r, sec), old = before(sec); return <p key={sec} data-band={sec}><b>{bandText(b)}</b>{SEC_NAMES[sec]}<small>{sec === 'L' || sec === 'R' ? ` ${r.right[sec]}/40` : b === undefined ? ' değerlendirilmedi' : r.given[sec] !== undefined ? ' verilen puan' : ' kendi puanın'}</small>{b !== undefined && old !== undefined && <small className={'delta ' + (b > old ? 'up' : b < old ? 'down' : '')}> {b > old ? `▲ ${bandText(b - old)}` : b < old ? `▼ ${bandText(old - b)}` : '= aynı'}</small>}</p>; })}</div>
      <p className="note">{NOTE}</p>
      {(['L', 'R'] as const).filter((x) => r.secs.includes(x)).map((x) => <section key={x}><h2>{SEC_NAMES[x]}</h2><Review r={r} sec={x} />{(r.right[x] ?? 0) < 28 && <p className="over">Doğrular %70 altında. Bu bölümün konuları sonraki derse tekrar olarak eklendi.</p>}</section>)}
      {r.secs.includes('W') && <section><h2>Writing</h2>{tasksOf(content, r.set, r.mod).map((t, i) => { const text = r.ans[t.id]?.trim() ?? ''; return <div key={t.id} className="card"><h3>Görev {i + 1}: {t.title}</h3>
        {text ? <><details><summary>Yazdığın metin</summary><p className="pre" lang="en">{text}</p></details><WritingReview t={t} text={text} /></> : <><p>Bu görevi boş bıraktın.</p><details><summary>Örnek cevap</summary>{t.sample.map((x) => <p key={x} lang="en" className="pre">{x}</p>)}</details></>}
        <ClaudeButton text={text && writingPrompt(t, text)} /><h3>Kendini değerlendir</h3><p className="sub">Örnek cevapla karşılaştır ve sana en çok uyan satırı seç.</p><SelfRate kind="W" value={r.rate[`W${i + 1}`] ?? []} onChange={(v) => rate(`W${i + 1}`, v)} /></div>; })}<GivenBand r={r} sec="W" /></section>}
      {r.secs.includes('S') && <section><h2>Speaking</h2>
        <details className="card"><summary>Cevapların ve örnekler</summary>{talkSteps(talkOf(content, r.set)).map((q) => <div key={q.id} className="pair"><p lang="en"><b>{q.q}</b></p><p>Sen: <span lang="en">{r.ans[q.id]?.trim() || 'cevap yok'}</span></p><p className="good-line" lang="en">{q.sample} <Say text={q.sample} /></p></div>)}</details>
        <div className="card"><ClaudeButton text={speakingPrompt(r.set, r.ans)} /><h3>Kendini değerlendir</h3><SelfRate kind="S" value={r.rate.S ?? []} onChange={(v) => rate('S', v)} /></div><GivenBand r={r} sec="S" /></section>}
      <button className="btn" onClick={() => go('')}>Ana ekrana dön</button>
    </Page>
  );
}

/* ---------- Alıştırma ---------- */
function PartPractice({ p, onDone, doneLabel }: { p: IeltsPart; onDone: () => void; doneLabel: string }) {
  const [ans, setAns] = useState<Ans>({});
  const [done, setDone] = useState(false);
  const [played, setPlayed] = useState(0);
  let from = 1;
  const all = questionsOf(p), right = all.filter(({ q }) => isRight(q, ans[q.id])).length;
  const mark = (q: IeltsQ) => { if (!done) return null; const g = p.groups.find((x) => x.qs.includes(q))!, ok = isRight(q, ans[q.id]); return <div className={'fb ' + (ok ? 'ok' : 'no')}><b>{ok ? 'Doğru' : <>Doğrusu: <span lang="en">{answerOf(g, q)}</span></>}</b><p className="sub" lang="en">“{evidence(p, q)}”</p><p>{q.w}</p></div>; };
  const body = <>{p.groups.map((g) => { const f = from; from += g.qs.length; return <Group key={f} g={g} from={f} ans={ans} set={(id, v) => !done && setAns({ ...ans, [id]: v })} mark={mark} />; })}
    {!done ? <button className="btn" onClick={() => { hush(); setDone(true); update((s) => all.forEach(({ g, q }) => recordAnswer(s, asQuestion(p, g, q), isRight(q, ans[q.id]), today()))); }}>Cevapları kontrol et</button>
      : <><p className="ask center" role="status">{right} / {all.length} doğru</p>{p.script && <details className="card"><summary>Kaydın metni</summary><Script p={p} /></details>}<button className="btn" onClick={onDone}>{doneLabel}</button></>}</>;
  return <section className="stack"><h2>{p.script ? 'Listening' : 'Reading'} alıştırması</h2>{p.script ? <><Player p={p} once={false} played={played} onPlayed={setPlayed} />{body}</> : <><p className="sub">{p.about}</p><ReadPart p={p}>{body}</ReadPart></>}</section>;
}
function WritePractice({ t, onDone, doneLabel }: { t: IeltsTask; onDone: () => void; doneLabel: string }) {
  const s = useStore();
  const [v, setV] = useState(s.ielts?.draft[t.id] ?? '');
  const [shownText, setShown] = useState('');
  const last = useRef(v); last.current = v;
  const store = () => { ieltsOf(state).draft[t.id] = last.current; save(); };
  useEffect(() => { const h = setTimeout(store, 1500); return () => clearTimeout(h); }, [v]);
  useEffect(() => () => store(), []);
  return <section className="stack"><h2>{t.title}</h2><TaskPrompt t={t} /><details className="card"><summary>Nasıl yazmalıyım?</summary><ul className="sum">{t.tips.map((x) => <li key={x}>{x}</li>)}</ul></details>
    <WriteBox t={t} value={v} onChange={setV} /><button className="btn" disabled={countWords(v) < 20} onClick={() => setShown(v)}>Kontrol et</button>{countWords(v) < 20 && <p className="note">En az 20 kelime yazınca kontrol edebilirsin.</p>}
    {shownText && <div className="card"><WritingReview t={t} text={shownText} /><ClaudeButton text={writingPrompt(t, shownText)} /></div>}<button className="btn ghost" onClick={onDone}>{doneLabel}</button></section>;
}
function TalkPractice({ set, onDone, doneLabel }: { set: string; onDone: () => void; doneLabel: string }) {
  const [ans, setAns] = useState<Ans>({});
  const [end, setEnd] = useState(false);
  if (end) return <section className="stack"><h2>Konuşma bitti</h2><p>Cevaplarını örneklerle karşılaştır.</p>{talkSteps(talkById(set)).map((q) => <div key={q.id} className="card"><p lang="en"><b>{q.q}</b></p><p>Sen: <span lang="en">{ans[q.id] || 'cevap yok'}</span></p><p className="good-line" lang="en">{q.sample} <Say text={q.sample} /></p></div>)}<ClaudeButton text={speakingPrompt(set, ans)} /><button className="btn" onClick={onDone}>{doneLabel}</button></section>;
  return <Talk set={set} ans={ans} put={(id, v) => setAns((a) => ({ ...a, [id]: v }))} onDone={() => setEnd(true)} samples />;
}
const talkSets = () => content.ielts.speaking.filter((t) => t.set === 'P');
/** Ders içinde ve Pratik menüsünde kullanılır. “WP-1” türe göre grafik ya da mektup olur. */
export function IeltsPractice({ id, onDone, doneLabel = 'Devam' }: { id: string; onDone: () => void; doneLabel?: string }) {
  const s = useStore();
  const real = id === 'WP-1' ? `WP-1${s.ielts?.mod ?? 'A'}` : id;
  const p = content.ielts.parts.find((x) => x.id === real && x.set === 'P');
  if (p) return <PartPractice key={real} p={p} onDone={onDone} doneLabel={doneLabel} />;
  const t = content.ielts.writing.find((x) => x.id === real && x.set === 'P');
  if (t) return <WritePractice key={real} t={t} onDone={onDone} doneLabel={doneLabel} />;
  const k = content.ielts.speaking.find((x) => x.id === real && x.set === 'P');
  if (k) return <TalkPractice key={real} set={k.id} onDone={onDone} doneLabel={doneLabel} />;
  return <p>Bu alıştırma bulunamadı.</p>;
}

export function ModuleChoice() {
  return <div className="card"><h2>Hangi IELTS’e gireceksin?</h2><p className="sub">Listening ve Speaking ikisinde aynıdır. Reading ve Writing Görev 1 farklıdır. Sonra Ayarlar’dan değiştirebilirsin.</p>
    <button className="btn" onClick={() => update((s) => { ieltsOf(s).mod = 'A'; })}>Academic<br /><small>Üniversite ya da mesleki kayıt için</small></button>
    <button className="btn ghost" onClick={() => update((s) => { ieltsOf(s).mod = 'G'; })}>General Training<br /><small>Göçmenlik, iş ya da kurs için</small></button></div>;
}
export function IeltsHome() {
  const s = useStore();
  const mod = s.ielts?.mod, run = s.ielts?.run;
  if (!mod) return <Page title="IELTS" back="pratik"><p className="lead">Bu bölüm B2’den sonrası içindir. Daha önce de göz atabilirsin.</p><ModuleChoice /></Page>;
  const link = (id: string, t: string, d: string) => <a key={id} href={`#/pratik/ielts/${id}`}><b>{t}</b><small>{d}</small></a>;
  const parts = content.ielts.parts.filter((p) => p.set === 'P');
  // Programdaki denemeler, çözülmeden önce burada görünmez.
  const solved = content.program.filter((d, i) => d.ielts && i < s.day).map((d) => d.ielts!);
  return <Page title="IELTS" back="pratik">
    <p className="sub">Tür: {MOD_NAMES[mod]} (Ayarlar’dan değişir). {NOTE}</p>
    <h2>Yazma</h2><div className="list">{content.ielts.writing.filter((t) => t.set === 'P' && (t.kind === '2' || t.kind === `1${mod}`)).sort((a, b) => a.kind.localeCompare(b.kind)).map((t) => link(t.id, t.title, `Görev ${t.kind[0]} · ${t.kind === '2' ? '40 dk, 250' : '20 dk, 150'} kelime`))}</div>
    <h2>Konuşma</h2><div className="list">{talkSets().map((t) => link(t.id, t.part1.map((x) => x.topic).join(', '), t.cue.topic))}</div>
    <h2>Dinleme ve okuma</h2><div className="list">{parts.map((p) => link(p.id, p.title, p.sec === 'L' ? 'Listening · 8 soru' : 'Reading · 8 soru'))}</div>
    <h2>Denemeler</h2>
    {run ? <button className="btn" onClick={() => go('ielts')}>Yarım kalan denemeye devam et</button> : !solved.length ? <p className="note">Programdaki denemeleri çözdükçe burada yeniden çözebilirsin.</p>
      : solved.map((d) => <button key={d.set + d.secs.join()} className="btn ghost" onClick={() => { update((st) => startIelts(st, d.set, d.secs, true)); go('ielts'); }}>{ieltsName(d.secs)}: yeniden çöz</button>)}
  </Page>;
}
