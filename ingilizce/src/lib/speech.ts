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
