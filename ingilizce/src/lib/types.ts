/** Soru türleri. `w`: yanlışta gösterilen kısa Türkçe neden. */
export interface QBase { id: string; unit?: string; w?: string; tr?: string; word?: string }
export type Question = QBase & (
  | { t: 'fill'; q: string; a: string[] }
  | { t: 'spell'; q: string; a: string[]; say?: string }
  | { t: 'choose'; q: string; o: string[]; a: number; say?: string }
  | { t: 'order'; q: string; a: string[] }
  | { t: 'tr'; q: string; a: string[] }
  | { t: 'match'; pairs: [string, string][] }
  | { t: 'dict'; a: string[] }
  | { t: 'error'; q: string; wrong: string; fix: string[] }
  /** Öğrencinin kendi yazdığı hatalı cümle; doğrusunu baştan yazar. */
  | { t: 'fix'; q: string; a: string[] }
  /** Olumlu cümleyi olumsuza çevirir. */
  | { t: 'neg'; q: string; a: string[] }
  | { t: 'dialog'; lines: [string, string][]; o: string[]; a: number }
  | { t: 'read'; text: string; q: string; o: string[]; a: number }
  | { t: 'listen'; say: string; q: string; o: string[]; a: number }
);
export type Section = 'kelime' | 'gramer' | 'dinleme' | 'okuma' | 'yazma';

/** [İngilizce, Türkçe, okunuş, örnek, örneğin Türkçesi] */
export type Word = [string, string, string, string, string];
/** `en`: B1'den sonra İngilizce açıklama; B2'de Türkçesi isteyince açılır. */
export interface GrammarBlock { h: string; p: string; en?: string; ex: [string, string][]; /** Yalnız bu IELTS türünde gösterilir. */ mod?: IeltsMod }
export interface Unit {
  id: string; level: string; title: string; topic: string; goal: string;
  /** Pekiştirme günü: yeni gramer getirmez, bu konuyu yeni cümlelerle çalıştırır. */
  base?: string;
  /** İlk `split` kelime 1. derste, kalanı 2. derste öğretilir. */
  split: number;
  words: Word[];
  grammar: { blocks: GrammarBlock[]; compare: GrammarBlock; summary: string[] };
  gram: Question[]; skill: Question[]; mini: Question[];
  own: { prompt: string; hint: string; must: string; mustNote: string; samples: string[] }[];
  exam: { gramer: Question[]; dinleme: Question[]; okuma: Question[]; yazma: Question[] };
  journal: { topic: string; starters: string[]; samples: string[] };
  shadow: [string, string][];
}
export interface RoleOption { t: string; tr: string; next: string }
export interface RoleNode { n: string; tr: string; o: RoleOption[]; best?: string }
export interface Role { id: string; role: 'garson' | 'doktor' | 'vize'; level: string; title: string; scene: string; nodes: Record<string, RoleNode> }
export interface Picture {
  id: string; level: string; title: string; bg: string; /** Sokak sahnesinde asfalt çizer. */ road?: boolean; items: [string, number, number, number?, string?][];
  help: [string, string][]; samples: string[];
  /** [madde, uygulamanın onu nasıl sınayacağı] – kural dili: src/lib/writing/tasks.ts */
  checks: [string, string][];
}
export interface ProgramDay { day: number; kind: 'normal' | 'sinav'; unit: string; role?: string; picture?: string; /** 3. ders seviye sonu sınavıdır. */ levelExam?: boolean; /** 3. dersteki IELTS çalışması */ practice?: string; /** 3. ders IELTS denemesidir. */ ielts?: { set: string; secs: IeltsSec[] } }
export interface Content {
  /** Etkin program. Eski düzende kalan kullanıcı için `programs` içindeki eskilerden biri olabilir. */
  program: ProgramDay[]; programs: ProgramDay[][]; drill: { practice: Question[]; exam: Question[] }; units: Record<string, Unit>; roles: Role[]; pictures: Picture[]; placement: (Question & { level: string; from?: string })[]; ielts: IeltsContent;
}

export type Phase = 0 | 1 | 2 | 3;
export type Step = { ph: Phase; rep?: boolean } & (
  | { k: 'q'; q: Question }
  | { k: 'word'; en: string }
  | { k: 'grammar'; unit: string; b: number }
  | { k: 'summary'; unit: string }
  | { k: 'own'; unit: string; i: number }
  | { k: 'journal'; unit: string }
  | { k: 'shadow'; unit: string }
  | { k: 'role'; id: string }
  | { k: 'picture'; id: string }
  | { k: 'speed' }
  | { k: 'ielts'; id: string }
);
export interface Session {
  /** extra: atlanan bir pekiştirme günü; program sırasını ilerletmez. */
  kind: 'lesson' | 'short' | 'extra'; unit?: string; day: number; slot: number; title: string;
  steps: Step[]; i: number; elapsed: number; limit: number;
  asked: number; right: number; miniAsked: number; miniRight: number; newWords: number; miss?: Step[];
  /** Cevabı kaydedilmiş adım: sayfa yenilenirse aynı soru yeniden sorulmaz. */
  answered?: number;
}
export interface ExamSession { day: number; extra: boolean; items: { s: Section; q: Question }[]; answers: { ok: boolean; given: string }[]; remain: number; no: number; /** Seviye sonu sınavıysa seviyesi */ level?: string }
export interface ExamResult {
  no: number; date: string; day: number; extra: boolean; level?: string; score: number; right: number; total: number;
  sections: Partial<Record<Section, [number, number]>>; wrong: { s: Section; q: Question; given: string }[];
}
export interface WordState { stage: number; due: string; added: string; right: number; wrong: number }
export interface ErrorItem { q: Question; dates: string[]; added: string; wrong: number }
export interface DayLog { sec: number; lessons: number; words: number; exams: number[]; /** IELTS denemeleri: “Listening 6.5” */ bands?: string[] }
export interface State {
  v: 1;
  /** Kaydın bağlı olduğu program sürümü (yoksa 1). */
  prog?: number; hold?: boolean;
  day: number; slot: number;
  /** Program genişleyince geçilmiş kalan pekiştirme günleri ve yapılan dersleri */
  skipped?: string[]; extra?: Record<string, number>;
  notice?: { from: number; to: number; skipped: number };
  /** didn't / wasn't / weren't çalışması: sorulanlar ve tür başına [doğru, toplam] */
  drill?: { seen: string[]; by: Record<string, [number, number]> };
  words: Record<string, WordState>;
  waiting: string[];
  errors: Record<string, ErrorItem>;
  log: Record<string, DayLog>;
  journal: { date: string; topic: string; lines: string[] }[];
  exams: ExamResult[]; used: string[];
  weak: { unit: string; s: Section }[];
  topics: Record<string, [number, number]>;
  speed: number; level?: string;
  session?: Session; exam?: ExamSession; ielts?: IeltsState;
  settings: { rate: number; voice?: string; big: boolean; started: boolean };
}

/** A: Academic, G: General Training */
export type IeltsMod = 'A' | 'G';
/** L: Listening, R: Reading, W: Writing, S: Speaking */
export type IeltsSec = 'L' | 'R' | 'W' | 'S';
/** gap: boşluk · tfng / ynng: doğru-yanlış-yok · mcq: seçenekli · match / headings / paramatch: listeden eşleştirme */
export interface IeltsQ { id: string; q: string; a: string[] | number; o?: string[]; /** Cevabı veren cümle, metindeki hâliyle; başlık sorusunda '@A' = A paragrafı */ ev: string; w: string }
export interface IeltsGroup { type: 'gap' | 'tfng' | 'ynng' | 'mcq' | 'match' | 'headings' | 'paramatch'; ins: string; opts?: string[]; qs: IeltsQ[] }
export interface IeltsPart {
  id: string; /** G: yalnız General Training okuma bölümleri */ sec: 'L' | 'R' | 'G'; set: string; n: number; title: string; about: string;
  /** [ses, konuşan, cümle] */ script?: [string, string, string][]; /** [paragraf harfi ya da '#' (başlık), metin] */ text?: [string, string][]; groups: IeltsGroup[];
}
export interface IeltsChart { type: 'line' | 'bar' | 'table' | 'process'; unit?: string; x?: string[]; series?: [string, number[]][]; steps?: string[] }
export interface IeltsTask { id: string; set: string; kind: '1A' | '1G' | '2'; title: string; q: string; points: string[]; tips: string[]; sample: string[]; chart?: IeltsChart }
export interface IeltsTalk { id: string; set: string; part1: { topic: string; qs: [string, string][] }[]; cue: { topic: string; points: string[]; end: string; sample: string; follow: [string, string] }; part3: [string, string][] }
export interface IeltsContent { parts: IeltsPart[]; writing: IeltsTask[]; speaking: IeltsTalk[] }
export interface IeltsRun {
  day: number; extra: boolean; set: string; mod: IeltsMod; secs: IeltsSec[]; /** Şu anki bölümün sırası */ i: number; /** Bölüm başlamadı: hazırlık ekranı */ wait: boolean;
  remain: number; part: number; /** Dinlemede her kaydın kaçıncı cümlesinde kalındı */ played: Record<string, number>; ans: Record<string, string>;
}
export interface IeltsResult {
  no: number; date: string; day: number; extra: boolean; set: string; mod: IeltsMod; secs: IeltsSec[]; ans: Record<string, string>;
  /** Listening ve Reading doğru sayısı */ right: Partial<Record<IeltsSec, number>>;
  /** Kendi değerlendirmen: W1, W2 ve S için dörder ölçüt */ rate: Record<string, number[]>;
  /** Claude ya da öğretmenin verdiği puan */ given: Partial<Record<'W' | 'S', number>>;
}
export interface IeltsState { mod?: IeltsMod; run?: IeltsRun; results: IeltsResult[]; /** Alıştırmada yazılanlar */ draft: Record<string, string> }
