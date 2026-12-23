/** Tarayıcı ses özellikleri: okuma (SpeechSynthesis), dinleme (SpeechRecognition), kayıt (MediaRecorder). */
import { state } from './store.ts';

export const canSpeak = 'speechSynthesis' in window;
export const englishVoices = () => (canSpeak ? speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en')) : []);
if (canSpeak) speechSynthesis.getVoices();

function pickVoice() {
  const vs = englishVoices();
  return vs.find((v) => v.voiceURI === state.settings.voice) ?? vs.find((v) => v.lang.replace('_', '-') === 'en-GB') ?? vs.find((v) => v.lang.replace('_', '-') === 'en-US') ?? vs[0];
}
let current: SpeechSynthesisUtterance | undefined; // çöp toplayıcı onend'i yutmasın
export function speak(text: string, rate = 1): Promise<void> {
  if (!canSpeak) return Promise.resolve();
  speechSynthesis.cancel();
  const u = (current = new SpeechSynthesisUtterance(text));
  const v = pickVoice();
  if (v) u.voice = v;
  u.lang = v?.lang ?? 'en-GB';
  u.rate = rate * 0.9 * state.settings.rate;
  return new Promise((done) => { u.onend = u.onerror = () => { if (current === u) current = undefined; done(); }; speechSynthesis.speak(u); });
}
const WOMEN = /female|woman|samantha|karen|zira|hazel|susan|libby|sonia|victoria|moira|tessa|kate|serena|jenny|aria/i, MEN = /\bmale|\bman\b|daniel|david|george|ryan|alex|fred|mark|james|guy|arthur|oliver/i;
/** Dinleme sınavındaki konuşmacılar: W / M / M2. Cihazda uygun ses yoksa ses tonu değiştirilir. */
function speakerVoice(who: string): { v?: SpeechSynthesisVoice; pitch: number } {
  const main = pickVoice(), vs = englishVoices(), want = who[0] === 'W' ? WOMEN : MEN;
  const fit = vs.filter((v) => want.test(v.name) && (who[0] === 'W' || !WOMEN.test(v.name)));
  const v = fit[who.endsWith('2') ? 1 : 0];
  return v ? { v, pitch: 1 } : { v: main, pitch: who[0] === 'W' ? 1.15 : who.endsWith('2') ? 0.95 : 0.75 };
}
/** Kaydı cümle cümle okur (uzun metinde tarayıcı sesi kesmesin). Dönen işlev okumayı durdurur. */
export function speakScript(lines: [string, string, string][], from: number, rate: number, onLine: (next: number) => void, onEnd: () => void): () => void {
  let stopped = false, timer = 0;
  const sentences = lines.map((l) => l[2].match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) ?? [l[2]]);
  const play = (i: number, j: number) => {
    if (stopped) return;
    if (i >= lines.length) { onEnd(); return; }
    if (j >= sentences[i].length) { onLine(i + 1); timer = window.setTimeout(() => play(i + 1, 0), 350); return; }
    const text = sentences[i][j].trim(), { v, pitch } = speakerVoice(lines[i][0]);
    const u = (current = new SpeechSynthesisUtterance(text));
    if (v) u.voice = v;
    u.lang = v?.lang ?? 'en-GB'; u.pitch = pitch; u.rate = rate * 0.9 * state.settings.rate;
    let gone = false;
    const next = () => { if (gone) return; gone = true; clearTimeout(timer); play(i, j + 1); };
    u.onend = u.onerror = next;
    // Bazı tarayıcılar bitişi bildirmez; ses takılırsa sıradaki cümleye geçilir.
    timer = window.setTimeout(next, 4000 + (text.length * 130) / u.rate);
    speechSynthesis.speak(u);
  };
  speechSynthesis.cancel();
  play(from, 0);
  return () => { stopped = true; clearTimeout(timer); speechSynthesis.cancel(); };
}
/** Uzun konuşmayı yazıya döker: her duraklamadan sonra durdurulana kadar yeniden dinler. */
export function listenLong(onText: (t: string) => void, onEnd: (error?: string) => void): () => void {
  let on = true, stop = () => {};
  const loop = () => { stop = listen(onText, (e) => { if (on && (!e || e.startsWith('Ses duyulmadı'))) { try { loop(); } catch { on = false; onEnd(); } } else { on = false; onEnd(e); } }); };
  loop();
  return () => { on = false; stop(); };
}
export const hush = () => { if (canSpeak) speechSynthesis.cancel(); };

const Rec: any = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
export const canListen = !!Rec;
export function listen(onText: (t: string) => void, onEnd: (error?: string) => void): () => void {
  hush();
  const r = new Rec();
  r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
  let err: string | undefined;
  r.onresult = (e: any) => onText(e.results[0][0].transcript);
  r.onerror = (e: any) => {
    err = e.error === 'not-allowed' ? 'Mikrofon izni yok. Yazarak cevap verebilirsin.'
      : e.error === 'network' ? 'Konuşma tanıma için internet gerekiyor. Yazarak cevap verebilirsin.'
      : e.error === 'no-speech' ? 'Ses duyulmadı. Tekrar dene.' : e.error === 'aborted' ? undefined : 'Konuşma algılanamadı. Yazarak cevap verebilirsin.';
  };
  r.onend = () => onEnd(err);
  r.start();
  return () => r.abort();
}

export const canRecord = !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window;
export async function record(): Promise<{ stop: () => Promise<string> }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => parts.push(e.data);
  rec.start();
  return {
    stop: () => new Promise((done) => {
      rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); done(URL.createObjectURL(new Blob(parts, { type: rec.mimeType }))); };
      if (rec.state === 'inactive') rec.onstop(new Event('stop')); else rec.stop();
    }),
  };
}
