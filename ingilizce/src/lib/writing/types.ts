/** Yazı kontrolünün dışarıya açık tipleri. Ekranlar yalnızca bunları ve `index.ts`i bilir. */

export interface WritingTask {
  kind: 'resim' | 'gunluk' | 'cumle';
  /** Öğrencinin yazdığı satırlar; bir satırda birden fazla cümle olabilir. */
  lines: string[];
  /** Emin olunmayınca gösterilecek örnek cevaplar. */
  samples: string[];
  /** Uygulamanın kendisinin işaretleyeceği maddeler. */
  checks?: AutoCheck[];
  /** Resimde görünen şeylerin İngilizce adları (yalnızca resim anlatmada). */
  picture?: { items: string[]; help: string[] };
}
/** `test`: `tasks.ts` içindeki kısa kural dili ("re:…", "items:3" gibi). */
export interface AutoCheck { label: string; test: string }

export interface Issue {
  /** error: kesin hata. note: büyük harf, nokta, kesme işareti (yanlış sayılmaz). unsure: emin değilim. */
  level: 'error' | 'note' | 'unsure';
  /** Hatanın türü; testlerde ve ileride istatistikte kullanılır. */
  rule: string;
  wrong: string;
  /** Doğrusu; birden fazlaysa ilki gösterilir, diğerleri de kabul edilir. */
  right: string[];
  why: string;
}
export interface SentenceReport {
  text: string;
  /** ok: yapısını tanıdım ve doğru. error: en az bir kesin hata var. unsure: karar veremiyorum. */
  status: 'ok' | 'error' | 'unsure';
  issues: Issue[];
  /** Kesin hataları düzeltilmiş cümle (ve kabul edilen diğer biçimleri). */
  fixed: string[];
  /** Düzeltilmiş cümlenin kalanından da emin miyim? */
  fixedSure: boolean;
}
export interface WritingReport {
  /** Raporu üreten kontrolcü ("kural", ileride "yapay-zeka" gibi). */
  by: string;
  sentences: SentenceReport[];
  checks: { label: string; ok: boolean }[];
  picture?: { used: string[]; unused: string[]; notSeen: string[] };
}
/** Yeni bir kontrolcü (örneğin yapay zekâ) bu arayüzü uygular ve `setChecker` ile takılır. */
export interface WritingChecker { id: string; check(task: WritingTask): Promise<WritingReport> }
