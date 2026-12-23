import { useEffect, useMemo, useRef, useState } from 'react';
import { content } from '../lib/content.ts';
import { dayOf, isExamSlot, LESSONS_PER_DAY, programDone, seenUnits, slotTitles, startExtra, startLesson, startShort, extraLessons } from '../lib/plan.ts';
import { daySize, doneLevels, levelExamSize, makeDayExam, makeExam, makeLevelExam, PASS, SECTION_NAMES } from '../lib/exam.ts';
import { dueWords, emptyState, errorQuestions, learnedCount, parseBackup, streak, week } from '../lib/progress.ts';
import { autoBackups, backupText, joinNewProgram, keepBackup, pending, replaceState, restoreAuto, rewind, saveFailed, state, update, useStore } from '../lib/store.ts';
import { DRILL_UNIT } from '../lib/build.ts';
import type { AutoBackup } from '../lib/backup.ts';
import { englishVoices, hush, speak } from '../lib/speech.ts';
import { addDays, today, trDate } from '../lib/util.ts';
import { go, Page } from './bits.tsx';
import { bandText, band, ieltsName, ieltsOf, MOD_NAMES, overall, SEC_INFO, SEC_NAMES, SEC_TIME, startIelts } from '../lib/ielts.ts';
import { IeltsHome, IeltsPractice, IeltsResultScreen, IeltsScreen, ModuleChoice } from './Ielts.tsx';
import { examName, ExamScreen, ResultScreen } from './Exam.tsx';
import { GrammarCard, LessonScreen } from './Lesson.tsx';
import { DrillRound, ErrorTest, Journal, JournalHistory, journalUnit, PictureTalk, RolePlay, Shadowing, SpeedRound } from './Activities.tsx';
import { answerText, QuestionView } from './Question.tsx';

const route = () => location.hash.replace(/^#\/?/, '').split('/');

export function App() {
  const s = useStore();
  const [r, setR] = useState(route);
  useEffect(() => { const f = () => { hush(); setR(route()); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { document.documentElement.classList.toggle('big', s.settings.big); }, [s.settings.big]);
  const [a, b, c] = r;
  if (pending) return <BackupFirst />;
  if (a === 'ders') return <LessonScreen />;
  if (a === 'sinav') return <ExamScreen />;
  if (a === 'sonuc') return <ResultScreen key={b} no={+b} />;
  if (a === 'ielts') return <IeltsScreen />;
  if (a === 'ielts-sonuc') return <IeltsResultScreen key={b} no={+b} />;
  if (a === 'seviye') return <Placement />;
  if (a === 'pratik' && b) return <PracticeItem key={b + c} kind={b} id={c} />;
  return (
    <>
      {saveFailed() && <p className="over" role="alert">İlerleme kaydedilemiyor. Tarayıcı depolaması dolu ya da kapalı.</p>}
      {a === 'pratik' ? <Practice /> : a === 'ilerleme' ? <Progress /> : a === 'ayarlar' ? <Settings /> : <Home />}
      <nav className="tabs">{[['', 'Bugün'], ['pratik', 'Pratik'], ['ilerleme', 'İlerleme'], ['ayarlar', 'Ayarlar']].map(([p, t]) => <a key={p} href={'#/' + p} aria-current={a === p ? 'page' : undefined}>{t}</a>)}</nav>
    </>
  );
}

function openNext() {
  if (state.exam) return go('sinav');
  if (state.ielts?.run) return go('ielts');
  if (state.session) return go('ders');
  const plan = isExamSlot(content, state) ? dayOf(content, state).ielts : undefined;
  if (plan) { update((s) => startIelts(s, plan.set, plan.secs, false)); return go('ielts'); }
  update((s) => { s.settings.started = true; if (isExamSlot(content, s)) makeDayExam(content, s); else startLesson(content, s, today()); });
  go(state.exam ? 'sinav' : 'ders');
}
const openShort = () => { if (!state.session) update((s) => startShort(content, s, today())); go('ders'); };

function Home() {
  const s = useStore();
  const [more, setMore] = useState(false);
  const date = today();
  const over = programDone(content, s);
  const p = dayOf(content, s);
  const doneToday = s.log[date]?.lessons ?? 0;
  const rest = doneToday >= LESSONS_PER_DAY && !more && !s.session && !s.exam && !s.ielts?.run;
  const examNow = !over && isExamSlot(content, s);
  const canShort = seenUnits(content, s).length > 0;
  const run = s.ielts?.run;
  const label = s.session && !run ? 'Derse kaldığın yerden devam et' : s.exam || run ? 'Denemeye kaldığın yerden devam et' : examNow ? (p.levelExam ? 'Seviye sonu sınavına başla' : 'Bugünkü denemeye başla') : 'Bugünkü derse başla';
  const u = p && content.units[p.unit];
  const size = p && !p.ielts && daySize(content, p);
  const needMod = u?.level === 'IELTS' && !s.ielts?.mod;
  const examInfo = p?.ielts ? `${p.ielts.secs.length > 1 ? '4 bölüm' : SEC_INFO[p.ielts.secs[0]]}, ${Math.round(p.ielts.secs.reduce((n, x) => n + SEC_TIME[x], 0) / 60)} dk` : size ? `${size.count} soru, ${size.sec / 60} dk` : '';
  return (
    <main className="page home">
      {s.notice && <MoveNotice />}
      <p className="streak"><b>{streak(s, date)}</b> günlük seri</p>
      {over ? (
        <><h1>{content.program.length} günlük program bitti</h1><p className="lead">{levelsText()} tamamlandı. Kelimeleri unutmamak için her gün kısa tekrar yap.</p>
          <button className="btn main" onClick={s.exam || run ? openNext : openShort}>{s.exam || run || s.session ? 'Kaldığın yerden devam et' : 'Bugünkü tekrara başla'}</button></>
      ) : (
        <>
          <h1>{p.day}. gün{p.kind === 'sinav' && <span className="tag exam">Sınav günü</span>}</h1>
          <p className="lead">{u.title}</p>
          <ol className="slots3">{slotTitles(p).map((t, i) => {
            const st = i < s.slot ? 'done' : i === s.slot ? 'next' : 'locked';
            return <li key={i} className={st} data-state={st}><span className="mark" aria-hidden="true">{st === 'done' ? '✓' : st === 'next' ? i + 1 : <Lock />}</span><b>{t}</b><small>{st === 'done' ? 'Tamamlandı' : st === 'next' ? (s.session?.kind === 'lesson' || s.exam || run ? 'Yarım kaldı' : 'Sırada') : 'Kilitli'}</small><small>{p.kind === 'sinav' && i === 2 ? examInfo : '25 dk'}</small></li>;
          })}</ol>
          {needMod ? <ModuleChoice /> : rest ? <div className="card center"><h2>Bugünlük bu kadar</h2><p>Bugün {doneToday} ders bitirdin. Sıradaki ders yarın seni bekliyor.</p><button className="link" onClick={() => setMore(true)}>Yine de şimdi devam et</button></div>
            : <button className="btn main" onClick={openNext}>{label}</button>}
          {!s.session && !s.exam && !run && canShort && !rest && <button className="btn ghost" onClick={openShort}>Bugün vaktim az (25 dk)</button>}
          {!s.settings.started && <p className="center"><a href="#/seviye">Önce seviye testi yapmak istiyorum (isteğe bağlı)</a></p>}
        </>
      )}
    </main>
  );
}
/** Uygulamadaki seviyeler: “A1 ve A2” */
const levelsText = (ielts = true) => [...new Set(content.program.map((p) => content.units[p.unit].level))].filter((l) => ielts || l !== 'IELTS').join(', ').replace(/, ([^,]*)$/, ' ve $1');
const Lock = () => <svg viewBox="0 0 24 24" width="18" height="18"><rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" /><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" /></svg>;

const saveFile = (text: string, name: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
/** Cihazda otomatik yedeğe yer yoksa: önce dosya indirilir, sonra kayıt taşınır. */
function BackupFirst() {
  const [ok, setOk] = useState(false);
  return <Page title="Önce yedek al"><p className="lead">Program genişledi. İlerlemen yeni programa taşınmadan önce yedeklenmeli, ama cihazda yedek için yer yok.</p>
    <p>Yedeği dosya olarak indir. İlerlemen o zamana kadar değişmez.</p>
    <button className="btn" onClick={() => { saveFile(backupText(), `ingilizcem-yedek-${today()}.json`); setOk(true); }}>Yedeği indir</button>
    {ok && <button className="btn ghost" onClick={() => { replaceState(state); go(''); }}>Dosya indi, devam et</button>}</Page>;
}
/** Kayıt yeni programa taşındıktan sonra bir kez görünür. */
function MoveNotice() {
  const s = useStore();
  const n = s.notice!;
  const over = programDone(content, s);
  const close = () => update((st) => { delete st.notice; });
  return <aside className="card notice" role="status"><h2>Program genişledi</h2>
    <p>A2 geçmiş zaman bölümü uzadı. {over ? 'Bitirdiğin program bitmiş sayılır.' : n.to !== n.from ? `Kaldığın konu aynı; gün numarası ${n.from + 1} iken ${n.to + 1} oldu.` : 'Kaldığın yer aynı.'} Kelimelerin, serin, günlüğün ve puanların duruyor.</p>
    {n.skipped > 0 && <p>Geçtiğin konulara {n.skipped} pekiştirme günü eklendi. Bunlar <a href="#/pratik/pekistirme">Pratik</a> bölümünde.</p>}
    <p className="sub">Değişiklikten önce ilerlemen yedeklendi. İstersen <a href="#/ayarlar">Ayarlar</a>'dan eski hâline dönebilirsin.</p>
    <button className="btn small" onClick={close}>Tamam</button></aside>;
}

const ROLE_NAMES = { garson: 'Garson', doktor: 'Doktor', vize: 'Vize memuru' };
function Practice() {
  const s = useStore();
  const items: [string, string, string][] = [
    ['rol', 'Rol yapma', 'Garson, doktor ve vize memuruyla konuş'], ['gunluk', 'Günlük', 'Günde 3 cümle ve eski yazıların'], ['golge', 'Gölgeleme', 'Dinle, aynı anda tekrar et'],
    ['resim', 'Resim anlatma', 'Gördüğünü cümleyle anlat'], ['hiz', 'Hız turu', `60 saniye. Rekorun ${s.speed}`], ['hata', 'Hata defteri', `${Object.keys(s.errors).length} soru bekliyor`],
    ['ayrim', "didn't mı, wasn't mı?", 'Karıştırdığın üç olumsuz için kısa tur'], ...(s.skipped?.length ? [['pekistirme', 'Pekiştirme günleri', `Geçtiğin konulardan ${s.skipped.length} yeni gün`] as [string, string, string]] : []),
    ['konu', 'Konu anlatımları', 'Gördüğün gramer konularına dön'], ['deneme', 'Ek deneme sınavı', 'Programı değiştirmez'], ['ielts', 'IELTS', 'Yazma ve konuşma görevleri, denemeler'],
  ];
  return <Page title="Pratik"><div className="list">{items.map(([k, t, d]) => <a key={k} href={`#/pratik/${k}`}><b>{t}</b><small>{d}</small></a>)}</div></Page>;
}

function PracticeItem({ kind, id }: { kind: string; id?: string }) {
  const s = useStore();
  const back = () => go('pratik');
  const [again, setAgain] = useState(0);
  const units = seenUnits(content, s);
  const list = units.length ? units : [content.units[content.program[0].unit]];
  switch (kind) {
    case 'rol': {
      const role = content.roles.find((r) => r.id === id);
      if (role) return <Page title={ROLE_NAMES[role.role]} back="pratik/rol"><RolePlay role={role} onDone={() => go('pratik/rol')} doneLabel="Bitir" /></Page>;
      return <Page title="Rol yapma" back="pratik">{(['garson', 'doktor', 'vize'] as const).map((k) => <section key={k}><h2>{ROLE_NAMES[k]}</h2><div className="list">{content.roles.filter((r) => r.role === k).map((r) => <a key={r.id} href={`#/pratik/rol/${r.id}`}><b>{r.level} · {r.title}</b><small>{r.scene.split('.')[0]}.</small></a>)}</div></section>)}</Page>;
    }
    case 'gunluk': return <Page title="Günlük" back="pratik"><Journal key={again} unit={journalUnit()} onDone={() => setAgain(again + 1)} doneLabel="Tamam" /><h2>Eski yazıların</h2><JournalHistory /></Page>;
    case 'golge': {
      const u = list.find((x) => x.id === id);
      if (u) return <Page title="Gölgeleme" back="pratik/golge"><Shadowing unit={u} onDone={() => go('pratik/golge')} doneLabel="Bitir" /></Page>;
      return <Page title="Gölgeleme" back="pratik"><div className="list">{list.map((x) => <a key={x.id} href={`#/pratik/golge/${x.id}`}><b>{x.title}</b><small>{x.shadow.length} cümle</small></a>)}</div></Page>;
    }
    case 'resim': {
      const p = content.pictures.find((x) => x.id === id);
      if (p) return <Page title={p.title} back="pratik/resim"><PictureTalk pic={p} onDone={() => go('pratik/resim')} doneLabel="Bitir" /></Page>;
      return <Page title="Resim anlatma" back="pratik"><div className="list">{content.pictures.map((x) => <a key={x.id} href={`#/pratik/resim/${x.id}`}><b>{x.title}</b><small>{x.level}</small></a>)}</div></Page>;
    }
    case 'hiz': return <Page title="Hız turu" back="pratik"><SpeedRound onDone={back} doneLabel="Bitir" /></Page>;
    case 'hata': return <ErrorBook />;
    case 'ielts': return id ? <Page title="IELTS alıştırması" back="pratik/ielts"><IeltsPractice id={id} onDone={() => go('pratik/ielts')} doneLabel="Bitir" /></Page> : <IeltsHome />;
    case 'ayrim': return <Page title="didn't mı, wasn't mı?" back="pratik"><DrillRound onDone={back} doneLabel="Bitir" /></Page>;
    case 'pekistirme': return <Page title="Pekiştirme günleri" back="pratik">
      <p className="lead">Yeni gramer yok. Geçtiğin konuları yeni cümle, diyalog ve metinlerle çalışırsın. Programındaki sıra değişmez.</p>
      {s.session && <p className="note">Önce yarım kalan dersini bitir: <a href="#/ders">derse dön</a></p>}
      <div className="list">{(s.skipped ?? []).map((k) => { const p = content.program.find((x) => x.unit === k), n = s.extra?.[k] ?? 0; return p && <button key={k} disabled={!!s.session} onClick={() => { update((st) => startExtra(content, st, k, today())); go('ders'); }}><b>{content.units[k].title}</b><small>{content.units[k].goal}</small><small>{extraLessons(p)} ders{n > 0 && `, ${n} tanesi bitti`}</small></button>; })}</div>
      {!s.skipped?.length && <p>Hepsini bitirdin.</p>}</Page>;
    case 'konu': {
      const list = (units.length ? units : [content.units[content.program[0].unit]]).filter((x) => !x.base || x.id === DRILL_UNIT);
      const u = list.find((x) => x.id === id);
      if (u) return <Page title={u.title} back="pratik/konu">{[...u.grammar.blocks, u.grammar.compare].map((_, i) => <GrammarCard key={i} unit={u.id} b={i} />)}</Page>;
      return <Page title="Konu anlatımları" back="pratik"><div className="list">{list.map((x) => <a key={x.id} href={`#/pratik/konu/${x.id}`}><b>{x.title}</b><small>{x.goal}</small></a>)}</div></Page>;
    }
    default: return <Page title="Ek deneme sınavı" back="pratik">
      {units.length ? <><p className="lead">Gördüğün konulardan yeni bir deneme hazırlanır. Programındaki sıra değişmez.</p>
        <p className="sub">Sorular önce hiç sorulmayanlardan seçilir. Havuz biterse en eski sorular geri gelir.</p>
        <button className="btn" onClick={() => { if (!state.exam) update((st) => makeExam(content, st, true)); go('sinav'); }}>{s.exam ? 'Yarım kalan denemeye devam et' : 'Denemeye başla'}</button></>
        : <p className="lead">Önce ilk dersini bitir. Deneme, gördüğün konulardan hazırlanır.</p>}
      {!s.exam && doneLevels(content, s).map((l) => { const z = levelExamSize(l); return <button key={l} className="btn ghost" onClick={() => { update((st) => makeLevelExam(content, st, l, true)); go('sinav'); }}>{l} sonu sınavını yeniden çöz ({z.count} soru, {z.sec / 60} dk)</button>; })}</Page>;
  }
}

function ErrorBook() {
  const s = useStore();
  const [test, setTest] = useState(false);
  const list = errorQuestions(s);
  if (test) return <Page title="Hata defteri" back="pratik"><ErrorTest onDone={() => setTest(false)} /></Page>;
  return (
    <Page title="Hata defteri" back="pratik">
      {list.length ? <><button className="btn" onClick={() => setTest(true)}>Yanlışlarımdan test yap</button><p className="sub">Farklı günlerde 3 kez doğru bildiğin soru defterden çıkar.</p>
        {list.map((q) => <div key={q.id} className="card"><p>{'q' in q ? q.q : q.t === 'dict' ? q.tr : 'Kelime eşleştirme'}</p><p><b lang="en">{answerText(q)}</b></p><p className="sub">{q.w} Doğru gün: {s.errors[q.id].dates.length}/3</p></div>)}</>
        : <p className="lead">Defterin boş. Yanlış yaptığın her soru buraya kendiliğinden eklenir.</p>}
    </Page>
  );
}

function ScoreChart() {
  const s = useStore();
  const [sel, setSel] = useState<number>();
  const xs = s.exams.slice(-10);
  if (!xs.length) return <p className="note">İlk denemenden sonra puan grafiğin burada görünür.</p>;
  const W = 320, H = 170, base = 140, top = 16, slot = (W - 34) / Math.max(xs.length, 5);
  const y = (v: number) => base - ((base - top) * v) / 100;
  const act = xs.find((e) => e.no === sel) ?? xs.at(-1)!;
  return (
    <figure className="card">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={'Deneme puanları: ' + xs.map((e) => `${e.no}. deneme ${e.score}`).join(', ')}>
        {[0, 50, 100].map((v) => <g key={v}><path d={`M30 ${y(v)}H${W}`} className="grid" /><text x="24" y={y(v) + 4} textAnchor="end">{v}</text></g>)}
        <path d={`M30 ${y(PASS)}H${W}`} className="goal" /><text x={W} y={y(PASS) - 4} textAnchor="end">hedef {PASS}</text>
        {xs.map((e, i) => {
          const x = 34 + slot * i + slot / 2, w = Math.min(24, slot - 6), h = Math.max(base - y(e.score), 1), r = Math.min(4, h);
          return <g key={e.no} className={act.no === e.no ? 'bar on' : 'bar'} tabIndex={0} role="button" aria-label={`${e.no}. deneme, ${e.score} puan`} onClick={() => setSel(e.no)} onMouseEnter={() => setSel(e.no)} onFocus={() => setSel(e.no)}>
            <rect x={x - slot / 2} y={top} width={slot} height={H - top} fill="transparent" />
            <path d={`M${x - w / 2} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} className="fill" />
            {act.no === e.no && <text x={x} y={y(e.score) - 5} textAnchor="middle" className="val">{e.score}</text>}
            <text x={x} y={base + 17} textAnchor="middle">{e.no}</text></g>;
        })}
      </svg>
      <figcaption>{examName(act)}: {act.score} puan, {trDate(act.date)}</figcaption>
      <div className="list">{[...s.exams].reverse().map((e) => <a key={e.no} href={`#/sonuc/${e.no}`}><b>{examName(e)}: {e.score}</b><small>{trDate(e.date)} · ayrıntılar</small></a>)}</div>
    </figure>
  );
}

/** IELTS puanları: her bölüm için ayrı küçük grafik; ölçek 0–9. */
function BandChart() {
  const s = useStore();
  const rs = s.ielts?.results ?? [];
  const W = 270, H = 74, base = 58, top = 14;
  const rows = (['L', 'R', 'W', 'S'] as const).map((sec) => ({ sec, pts: rs.map((r) => ({ no: r.no, b: band(r, sec) })).filter((x) => x.b !== undefined).slice(-8) as { no: number; b: number }[] })).filter((r) => r.pts.length);
  return (
    <figure className="card">
      {rows.map(({ sec, pts }) => {
        const slot = (W - 34) / Math.max(pts.length, 5), y = (v: number) => base - ((base - top) * v) / 9;
        return <div key={sec}><p className="sub">{SEC_NAMES[sec]}</p><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${SEC_NAMES[sec]}: ${pts.map((p) => `${p.no}. deneme ${bandText(p.b)}`).join(', ')}`}>
          {[0, 9].map((v) => <g key={v}><path d={`M30 ${y(v)}H${W}`} className="grid" /><text x="24" y={y(v) + 4} textAnchor="end">{v}</text></g>)}
          {pts.map((p, i) => { const x = 34 + slot * i + slot / 2, h = Math.max(base - y(p.b), 1), r = Math.min(4, h); return <g key={p.no} className="bar on"><title>{`${p.no}. deneme: ${bandText(p.b)}`}</title><path d={`M${x - 11} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${22 - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} className="fill" /><text x={x} y={y(p.b) - 4} textAnchor="middle" className="val">{bandText(p.b)}</text><text x={x} y={base + 14} textAnchor="middle">{p.no}</text></g>; })}
        </svg></div>;
      })}
      {!rows.length && <p className="note">Yazma ve konuşmayı sonuç ekranında değerlendirince puanın burada görünür.</p>}
      <figcaption>Yaklaşık puanlardır, resmî değildir.</figcaption>
      <div className="list">{[...rs].reverse().map((r) => <a key={r.no} href={`#/ielts-sonuc/${r.no}`}><b>{r.no}. {ieltsName(r.secs)}{r.secs.length > 1 ? `: ${bandText(overall(r))}` : `: ${bandText(band(r, r.secs[0]))}`}</b><small>{trDate(r.date)} · {MOD_NAMES[r.mod]} · ayrıntılar</small></a>)}</div>
    </figure>
  );
}

function Progress() {
  const s = useStore();
  const date = today();
  const [off, setOff] = useState(0);
  const w = week(s, addDays(date, off * 7));
  const topics = Object.entries(s.topics).filter(([, [, n]]) => n >= 5).map(([k, [a, n]]) => ({ u: content.units[k], p: Math.round((a / n) * 100) })).filter((x) => x.u).sort((a, b) => a.p - b.p);
  const ieltsResults = s.ielts?.results ?? [];
  const weak = topics.filter((t) => t.p < 80);
  const max = Math.max(75, ...w.days.map((d) => d.min));
  return (
    <Page title="İlerleme">
      <div className="tiles"><p><b>{streak(s, date)}</b>günlük seri</p><p><b>{learnedCount(s)}</b>öğrenilen kelime</p><p><b>{dueWords(s, date).length}</b>tekrar bekleyen</p><p><b>{Object.keys(s.errors).length}</b>hata defterinde</p></div>
      <h2>Haftalık özet</h2>
      <div className="card">
        <div className="row between"><button className="icon" aria-label="Önceki hafta" onClick={() => setOff(off - 1)}>←</button><b>{trDate(w.start)} haftası</b><button className="icon" aria-label="Sonraki hafta" disabled={off === 0} onClick={() => setOff(off + 1)}>→</button></div>
        <div className="week">{w.days.map((d, i) => <div key={d.date} aria-label={`${trDate(d.date)}: ${d.min} dakika`}><small>{d.min || ''}</small><i style={{ height: Math.round((d.min / max) * 80) + 'px' }} /><small>{['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'][i]}</small></div>)}</div>
        <dl><dt>Çalışılan süre</dt><dd>{Math.round(w.sec / 60)} dk</dd><dt>Biten ders</dt><dd>{w.lessons}</dd><dt>Yeni kelime</dt><dd>{w.words}</dd><dt>Deneme puanları</dt><dd>{w.exams.join(', ') || 'yok'}</dd>{w.bands.length > 0 && <><dt>IELTS (tahmini)</dt><dd>{w.bands.join(', ')}</dd></>}</dl>
      </div>
      <h2>Deneme puanları</h2><ScoreChart />
      {ieltsResults.length > 0 && <><h2>IELTS denemeleri</h2><BandChart /></>}
      <h2>Zayıf konular</h2>
      {!topics.length ? <p className="note">Birkaç ders sonra hangi konularda zorlandığın burada görünür.</p> : !weak.length ? <p className="note">Şu an başarısı %80 altında konun yok.</p>
        : <div className="card">{weak.map((t) => <div key={t.u.id} className="meter"><span>{t.u.title}</span><span>%{t.p}</span><i><b style={{ width: t.p + '%' }} /></i></div>)}</div>}
      {s.weak.length > 0 && <p className="note">Sonraki derse eklenecek tekrarlar: {s.weak.map((x) => `${content.units[x.unit]?.title} (${SECTION_NAMES[x.s]})`).join(', ')}</p>}
    </Page>
  );
}

function Settings() {
  const s = useStore();
  const [msg, setMsg] = useState('');
  const [sure, setSure] = useState(false);
  const [voices, setVoices] = useState(englishVoices);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { const f = () => setVoices(englishVoices()); window.speechSynthesis?.addEventListener?.('voiceschanged', f); return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', f); }, []);
  const download = () => { saveFile(backupText(), `ingilizcem-yedek-${today()}.json`); setMsg('Yedek dosyası indirildi.'); };
  return (
    <Page title="Ayarlar">
      <h2>Yedek</h2>
      <p className="sub">İlerlemen yalnızca bu tarayıcıda durur. Ara sıra yedek al.</p>
      <button className="btn" onClick={download}>Yedek al (JSON)</button>
      <button className="btn ghost" onClick={() => file.current?.click()}>Yedeği geri yükle</button>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (!f) return;
        try { const st = parseBackup(await f.text()); keepBackup('yukleme'); replaceState(st); setMsg('Yedek yüklendi.'); } catch (x) { setMsg(x instanceof SyntaxError ? 'Dosya okunamadı. JSON yedeğini seç.' : (x as Error).message); }
      }} />
      {msg && <p className="note" role="status">{msg}</p>}
      <AutoBackups onMsg={setMsg} />
      <h2>Ses</h2>
      <label className="field"><span>Okuma hızı</span><input type="range" min="0.6" max="1.2" step="0.1" value={s.settings.rate} onChange={(e) => update((st) => { st.settings.rate = +e.target.value; })} /></label>
      {voices.length > 1 && <label className="field"><span>İngilizce ses</span><select value={s.settings.voice ?? ''} onChange={(e) => update((st) => { st.settings.voice = e.target.value || undefined; })}><option value="">Otomatik</option>{voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}</select></label>}
      <button className="btn ghost" onClick={() => speak('Hello! Nice to meet you.')}>Sesi dene</button>
      <h2>Görünüm</h2>
      <label className="check"><input type="checkbox" checked={s.settings.big} onChange={(e) => update((st) => { st.settings.big = e.target.checked; })} />Daha büyük yazı</label>
      {s.day >= content.program.findIndex((p) => content.units[p.unit].level === 'IELTS') || s.ielts?.mod ? <><h2>IELTS türü</h2><div className="seg" role="group" aria-label="IELTS türü">{(['A', 'G'] as const).map((m) => <button key={m} aria-pressed={s.ielts?.mod === m} onClick={() => update((st) => { ieltsOf(st).mod = m; })}>{MOD_NAMES[m]}</button>)}</div><p className="sub">Yarım kalan deneme başladığı türle biter.</p></> : null}
      <ProgramSettings onMsg={setMsg} />
      <h2>Seviye testi</h2><p className="sub">{s.level ? `Son sonucun: ${s.level}` : 'İsteğe bağlı. Yaklaşık 5 dakika sürer.'}</p>
      <button className="btn ghost" onClick={() => go('seviye')}>Seviye testini aç</button>
      <h2>Baştan başla</h2>
      {!sure ? <button className="btn ghost danger" onClick={() => setSure(true)}>Tüm ilerlemeyi sil</button>
        : <div className="card"><p>Dersler, kelimeler, günlük ve deneme sonuçları silinir. Geri almak için yedek gerekir; yukarıdaki otomatik yedekler silinmez.</p><div className="row"><button className="btn small danger" onClick={() => { replaceState(emptyState()); setSure(false); setMsg('İlerleme silindi.'); }}>Evet, sil</button><button className="btn small ghost" onClick={() => setSure(false)}>Vazgeç</button></div></div>}
    </Page>
  );
}

const WHY: Record<AutoBackup['why'], string> = { guncelleme: 'Program genişlemeden önce', donus: 'Eski hâline dönmeden önce', yukleme: 'Yedek dosyası yüklenmeden önce', erken: 'Gün değiştirilmeden önce' };
const when = (iso: string) => { const d = new Date(iso); return `${d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} ${d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`; };
function AutoBackups({ onMsg }: { onMsg: (m: string) => void }) {
  useStore();
  const [ask, setAsk] = useState<string>();
  const list = autoBackups();
  if (!list.length) return null;
  return <><h3>Otomatik yedekler</h3><p className="sub">Uygulama ilerlemeni değiştirmeden önce kendisi yedek alır.</p>
    {list.map((b) => <div key={b.at} className="card backup" data-why={b.why}><p><b>{WHY[b.why]}</b></p><p className="sub">{when(b.at)}</p>
      {ask === b.at ? <><p>İlerlemen o andaki hâline döner. Sonra yaptıkların da yedeklenir, istersen geri alırsın.</p><div className="row"><button className="btn small" onClick={() => { const ok = restoreAuto(b); setAsk(undefined); onMsg(ok ? 'İlerlemen o andaki hâline döndü.' : 'Şimdiki ilerlemen yedeklenemedi, bu yüzden dönülmedi. Önce “Yedek al” ile dosya indir.'); window.scrollTo(0, 0); }}>Evet, dön</button><button className="btn small ghost" onClick={() => setAsk(undefined)}>Vazgeç</button></div></>
        : <div className="row"><button className="btn small ghost" onClick={() => setAsk(b.at)}>Bu hâline dön</button><button className="link" onClick={() => saveFile(JSON.stringify({ app: 'ingilizcem', date: b.at, state: JSON.parse(b.text) }, null, 1), `ingilizcem-yedek-${b.at.slice(0, 10)}.json`)}>Dosya olarak indir</button></div>}</div>)}</>;
}
function ProgramSettings({ onMsg }: { onMsg: (m: string) => void }) {
  const s = useStore();
  const [day, setDay] = useState('');
  const fail = 'Yedek alınamadı, değişiklik yapılmadı. Önce “Yedek al” ile dosya indir.';
  const done = (ok: boolean, text: string) => { onMsg(ok ? text : fail); setDay(''); window.scrollTo(0, 0); };
  return <><h2>Program</h2>
    {s.hold && <><p>Eski düzendesin ({content.program.length} gün).</p><button className="btn ghost" onClick={() => done(joinNewProgram(), 'Yeni programa geçtin.')}>Yeni programa geç</button></>}
    {s.day > 0 && <><p className="sub">Bir konuyu baştan çalışmak istersen programı erken bir güne alabilirsin. Kelimelerin, serin ve puanların kalır.</p>
      <label className="field"><span>Gün seç</span><select value={day} onChange={(e) => setDay(e.target.value)}><option value="">Seç</option>{content.program.slice(0, s.day).map((p, i) => <option key={p.unit} value={i}>{p.day}. gün: {content.units[p.unit].title}</option>)}</select></label>
      {day !== '' && <button className="btn ghost" onClick={() => done(rewind(+day), `Program ${+day + 1}. güne alındı.`)}>{+day + 1}. güne dön</button>}</>}</>;
}

/** Seviye testi: bir seviyede soruların dörtte birinden fazlası yanlış olunca durur. */
function Placement() {
  const s = useStore();
  const levels = ['A1', 'A2', 'B1', 'B2'];
  const qs = useMemo(() => content.placement, []);
  const [ans, setAns] = useState<boolean[]>([]);
  const [go1, setGo1] = useState(false);
  const score = (l: string) => { const idx = qs.map((q, i) => (q.level === l ? i : -1)).filter((i) => i >= 0 && i < ans.length); return { all: qs.filter((q) => q.level === l).length, right: idx.filter((i) => ans[i]).length, n: idx.length }; };
  const failed = levels.find((l) => { const x = score(l); return x.n - x.right > x.all * 0.25; });
  const end = !!failed || ans.length === qs.length;
  const level = failed ?? 'B2';
  useEffect(() => { if (end) update((st) => { st.level = level; }); }, [end]);
  if (!go1) return <Page title="Seviye testi" back=""><p className="lead">En çok {qs.length} soru. Bilmediğin yerde test kendiliğinden biter. Süre yok.</p><p className="sub">Hiç İngilizce bilmiyorsan bu testi atlayıp ilk derse başlayabilirsin.</p><button className="btn" onClick={() => setGo1(true)}>Teste başla</button></Page>;
  if (end) {
    const firstWrong = qs.findIndex((q, i) => q.level === level && q.from && !ans[i]);
    const day = firstWrong < 0 ? content.program.findIndex((p) => content.units[p.unit].level === 'IELTS') + 1 : content.program.findIndex((p) => p.unit === qs[firstWrong].from) + 1;
    const fresh = s.day === 0 && s.slot === 0 && !s.session;
    return <Page title="Sonuç" back=""><div className="card center"><p className="sub">Çalışmaya başlaman gereken seviye</p><p className="huge">{level}</p></div>
      <p>Bu kısa bir tahmindir, resmî bir seviye belgesi değildir. Uygulamada {levelsText(false)} dersleri, ardından IELTS hazırlığı var.</p>
      {fresh && day > 1 && <button className="btn" onClick={() => {
        update((st) => { // Atlanan günlerin kelimeleri tekrar listesine seyrek eklenir.
          content.program.slice(0, day - 1).forEach((p, d) => content.units[p.unit].words.forEach((w) => { st.words[w[0]] = { stage: 2, due: addDays(today(), 7 + d), added: today(), right: 0, wrong: 0 }; }));
          st.day = day - 1; st.settings.started = true;
        }); go('');
      }}>{day}. günden başla</button>}
      <button className={'btn' + (fresh && day > 1 ? ' ghost' : '')} onClick={() => go('')}>{fresh ? '1. günden başla' : 'Ana ekrana dön'}</button></Page>;
  }
  const q = qs[ans.length];
  return <main className="page lesson"><header className="top"><button className="icon" aria-label="Çık" onClick={() => go('')}>✕</button><progress max={qs.length} value={ans.length} aria-label="İlerleme" /></header><QuestionView key={ans.length} q={q} exam onAnswer={(x) => setAns([...ans, x.ok])} /><button className="link" onClick={() => setAns([...ans, false])}>Bilmiyorum</button></main>;
}
