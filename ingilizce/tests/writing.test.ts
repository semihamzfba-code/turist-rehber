import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkWriting, errorsAsQuestions, ruleChecker, setChecker, type WritingTask } from '../src/lib/writing/index.ts';
import { addWritingErrors, emptyState, errorQuestions, parseBackup, recordAnswer } from '../src/lib/progress.ts';
import { check } from '../src/lib/check.ts';

const read = (f: string) => readFileSync(new URL(`data/${f}.txt`, import.meta.url), 'utf8').trim().split('\n');
const run = async (line: string, extra: Partial<WritingTask> = {}) => (await checkWriting({ kind: 'gunluk', lines: [line], samples: [], ...extra }));
const one = async (line: string) => { const r = await run(line); assert.equal(r.sentences.length, 1, line); return r.sentences[0]; };

for (const file of ['dogru', 'zor']) test(`doğru cümlelere yanlış denmez (${file})`, async () => {
  const list = read(file), wrong: string[] = [], notes: string[] = [];
  let ok = 0;
  for (const l of list) for (const s of (await run(l)).sentences) { if (s.status === 'error') wrong.push(`${s.text} => ${s.fixed[0]}`); if (s.issues.some((i) => i.level === 'note')) notes.push(s.text); if (s.status === 'ok') ok++; }
  assert.deepEqual(wrong, []); assert.deepEqual(notes, []);
  assert.ok(list.length >= 50);
  assert.ok(ok / list.length > (file === 'dogru' ? 0.93 : 0.7), `yalnızca ${ok}/${list.length} cümleden emin`);
});

test('yanlış cümleler yakalanır ve doğrusu kabul edilen biçimler arasındadır', async () => {
  const list = read('yanlis').map((x) => x.split('\t')), bad: string[] = [];
  assert.ok(list.length >= 50);
  for (const [wrong, right] of list) {
    const s = await one(wrong);
    const all = s.issues.filter((i) => i.level === 'error');
    if (s.status !== 'error' || !check(right, s.fixed).ok || all.some((i) => !i.why || !i.right.length)) bad.push(`${wrong} => ${s.status} ${s.fixed.join(' | ')}`);
  }
  assert.deepEqual(bad, []);
});

test('bilinen eksikler: kesin yakalanmayan yanlışlarda yanıltıcı düzeltme verilmez', async () => {
  for (const l of read('kacan')) assert.notEqual((await one(l)).status, 'error', l);
});

test('düzeltilmiş cümlede yeni hata bulunmaz', async () => {
  for (const [wrong] of read('yanlis').map((x) => x.split('\t'))) for (const f of (await one(wrong)).fixed) assert.notEqual((await run(f)).sentences[0].status, 'error', `${wrong} => ${f}`);
});

test('bozuk ya da tanınmayan cümleye "doğru" denmez', async () => {
  for (const l of ['Dog the big is.', 'The soup is good very.', 'There are packets two.', 'I found a coin the street.', 'She park yesterday the in.', 'Çok güzel bir gün.', 'Asdf qwer zxcv.', 'I was late because I miss the bus.', 'I must work late yesterday.', 'I am a pain in my hand.'])
    assert.notEqual((await one(l)).status, 'ok', l);
});

test('büyük harf, nokta ve kesme işareti yalnızca uyarıdır', async () => {
  for (const l of ['i am a student', 'my name is ali.', 'I dont like tea.', 'She works on monday.', 'Where are you from']) {
    const s = await one(l);
    assert.equal(s.status, 'ok', l); assert.ok(s.issues.length > 0 && s.issues.every((i) => i.level === 'note'), l);
  }
  assert.equal(errorsAsQuestions(await run('i am a student')).length, 0);
});

test('bir cümledeki birden fazla hata birlikte düzelir', async () => {
  const s = await one('my mother have two brother and she go to home');
  assert.ok(check('My mother has two brothers and she goes home.', s.fixed).ok, s.fixed.join(' | '));
  assert.ok(s.issues.filter((i) => i.level === 'error').length >= 3);
});

test('kesin hatalar hata defterine girer, üç ayrı günde doğru bilinince çıkar', async () => {
  const s = emptyState();
  const r = await run('She have a cat. I am happy. Blorp the zint.');
  const qs = errorsAsQuestions(r);
  assert.equal(qs.length, 1);
  assert.equal(addWritingErrors(s, qs, '2026-12-01'), 1);
  assert.equal(addWritingErrors(s, qs, '2026-12-01'), 0, 'aynı gün ikinci kez sayılmaz');
  const q = errorQuestions(s)[0];
  assert.ok(q.t === 'fix' && check('she has a cat', q.a).ok && !check(q.q, q.a).ok && q.w!.includes('has'));
  assert.deepEqual(parseBackup(JSON.stringify({ app: 'ingilizcem', state: s })).errors, s.errors);
  for (const d of ['2026-12-02', '2026-12-03', '2026-12-04']) recordAnswer(s, q, true, d);
  assert.equal(errorQuestions(s).length, 0);
});

test('kontrol maddeleri ve resim kelimeleri', async () => {
  const r = await run('There is a dog under the table. There is a horse.', { kind: 'resim', checks: [{ label: 'a', test: 're:\\bthere is\\b' }, { label: 'b', test: 'sentences:3' }, { label: 'c', test: 'items:2' }], picture: { items: ['dog', 'table', 'cat'], help: [] } });
  assert.deepEqual(r.checks.map((c) => c.ok), [true, false, true]);
  assert.deepEqual(r.picture, { used: ['dog', 'table'], unused: ['cat'], notSeen: ['horse'] });
});

test('emir cümlesi yalnızca istendiği görevde kesin doğrudur', async () => {
  assert.equal((await run('Turn left at the bank.')).sentences[0].status, 'unsure');
  assert.equal((await run('Turn left at the bank.', { kind: 'cumle', samples: ['Go straight and turn left.'] })).sentences[0].status, 'ok');
});

test('başka bir kontrolcü takılabilir; hata verirse kurallı kontrole dönülür', async () => {
  try {
    setChecker({ id: 'deneme', check: async () => ({ by: 'deneme', sentences: [], checks: [] }) });
    assert.equal((await run('I am happy.')).by, 'deneme');
    setChecker({ id: 'bozuk', check: async () => { throw new Error('ağ yok'); } });
    assert.equal((await run('I am happy.')).by, 'kural');
  } finally { setChecker(ruleChecker); }
});
