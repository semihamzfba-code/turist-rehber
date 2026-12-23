# Çalışma kuralları (her oturumda geçerli)

Bu depoda birbirinden bağımsız iki uygulama var:
- **Turist rehberi** (depo kökü): aşağıdaki "Turist rehberi" bölümü geçerlidir.
- **İngilizcem** (`ingilizce/`): kişisel İngilizce öğrenme uygulaması. "İngilizcem" bölümü geçerlidir. Biri için çalışırken diğerinin dosyalarına dokunma.

## Turist rehberi

Uygulama: Antalya turist rehberi, 4 dilli (EN varsayılan, DE, RU, TR) statik PWA. Yönetim dosyaları (YAPILACAKLAR.md, ILERLEME.md, DOGRULANACAK.md) Türkçedir.

1. Oturum başında `YAPILACAKLAR.md` ve `ILERLEME.md` okunur; ilk işaretlenmemiş maddeden devam edilir. Biten iş baştan yapılmaz.
2. Her madde bitince: listede işaretle, `ILERLEME.md` güncelle, commit at, dala push et. Push'lanmamış iş bırakma.
3. Her faz bitince: `npm run build && npm test`, PR aç, main'e birleştir, yayın linkini `ILERLEME.md`'ye yaz.
4. Yapılamayan madde (izin, hesap, para, bilgi): `- [!]` işaretle, nedenini `ILERLEME.md` → "BENDEN BEKLENEN"e yaz, sonrakine geç.
5. Uydurma mekan, puan, yorum, telefon, fiyat YOK. Google Haritalar verisi/yorumu/fotoğrafı YOK. Emin olunmayan bilgi → `DOGRULANACAK.md` + uygulamada "yaklaşık / kontrol edin".
6. API anahtarı ve keystore asla commit edilmez; yalnızca ortam değişkeni / GitHub Secrets.
7. Metinleri kendin yaz; dört dilde eksiksiz. `npm run check:i18n` ve `npm run check:data` geçmeli.

## İngilizcem (`ingilizce/`)

Yayın: https://semihamzfba-code.github.io/turist-rehber/ingilizce/
İş listesi `ingilizce/YAPILACAKLAR.md`, durum `ingilizce/ILERLEME.md`. Bu bölüm kullanıcının isteklerinin tam kaydıdır; ayrıntıda bu bölüm esas alınır.

### Çalışma kuralları
1. Oturum başında `ingilizce/YAPILACAKLAR.md` ve `ingilizce/ILERLEME.md` okunur.
2. **Her aşama bitince DUR, kullanıcı denesin.** Onay gelmeden sonraki aşamaya geçme.
3. Boş ya da "yakında" yazan ders bırakma. Her aşamada İngilizce cümleleri, Türkçe çevirileri ve cevap anahtarlarını kontrol et, uygulamayı test et.
4. Rehberin 1., 5. ve 7. kuralları (kök listeler, mekan verisi, dört dil) burada geçerli değildir; arayüz yalnızca Türkçedir. Push, faz sonu PR/yayın ve anahtar gizliliği kuralları (2, 3, 6) geçerlidir.
5. Göndermeden önce `ingilizce/` içinde: `npm test`, `npm run build`, `npm run test:e2e`. Zamanlama hatası aramak için `LAG=200 npm run test:e2e`.
6. **main'e birleştirmeden önce** kullanıcıya PR'ın içeriğini kısaca Türkçe özetle (ne var, hangi dosyalar, rehbere dokunuldu mu) ve onayını bekle. Onaysız birleştirme yok; faz sonu kuralından (3) önce gelir.

### Durum (23 Aralık 2026)
**Yapılan – 1. aşama (PR #28), 2. aşama (PR #30), yazı kontrolü (PR #31) ve 3. aşama (PR #32) yayında. 4. aşama hazır, birleştirme onayı bekliyor:**
- Uygulama iskeleti: React + Vite + TypeScript, PWA, çevrimdışı, JSON yedek alma ve geri yükleme.
- 25 dakikalık ders akışı, geri sayım, duraklatma, "Bitir / 5 dk daha", mola, kaldığı yerden devam, "Bugün vaktim az".
- 10 temel etkinlik; rol yapma (3 rol × 4 seviye + B1 "Kaza sonrası" = 13 diyalog), günlük, gölgeleme, resim anlatma (21 sahne: 8 A1, 6 A2, 4 B1, 3 B2), hız turu, hata defteri.
- Aralıklı tekrar, günlük seri, haftalık özet, zayıf konular, deneme grafiği, isteğe bağlı seviye testi (başlanacak günü önerir).
- A1'den B2'ye programın tamamı: 40 gün, 100 ders, 16 deneme, 4 seviye sonu sınavı, 560 kelime, 2154 yazılmış soru.
- IELTS: 10 gün (41–50), 25 ders, 140 kelime; 4 bölüm denemesi, 1 tam deneme; Academic / General Training; 230 soru, 12 yazma görevi, 4 konuşma seti.

**Kalan:**
- Kullanıcı geri bildirimi. Gerçek telefonda henüz denenmeyenler: İngilizce ses, konuşma tanıma, ses kaydı, 25 dk'nın ve günde 12–16 kelimenin uygunluğu.
- İstenirse yeni IELTS deneme setleri: şu an iki set (T1, T2) ve tek 10 günlük tur var.

### Aşamalar
| Aşama | İçerik | Durum |
|---|---|---|
| 1 | İskelet, tüm etkinlik türleri, A1'in ilk 6 günü (15 ders, 3 deneme) | Bitti, deneniyor |
| 2 | A1'in kalanı ve A2 (7–26. günler), denemeleri ve seviye sonu sınavlarıyla | Bitti, deneniyor |
| 3 | B1 ve B2 (27–40. günler), denemeleriyle | Bitti, deneniyor |
| 4 | IELTS (41–50. günler) | Bitti, birleştirme onayı bekliyor |

### Ders programı
Hazır olan 50 gün (`content/program.json`). Tek günler normal (16 kelime), çift günler sınav günü (12 kelime):

| Gün | Konu | Pratik / sınav |
|---|---|---|
| 1 | Alfabe, zamirler, to be – tanışma | Garson A1, aile resmi |
| 2 | to be olumsuz ve soru, sayılar, yaş – tanışma, telefon | Deneme |
| 3 | İyelik (my, his, 's) – aile | Doktor A1, oda resmi |
| 4 | a/an, çoğul, this/that/these/those – ev, eşyalar | Deneme |
| 5 | there is/are, yer edatları – ev, market | Vize memuru A1, mutfak resmi |
| 6 | can/can't, sipariş – restoran | Deneme |
| 7 | Geniş zaman (I/you/we/they), have – günlük yaşam | Garson A1, bahçe resmi |
| 8 | do/don't, saat ve günler – telefon, randevu | Deneme |
| 9 | Geniş zaman (he/she/it), does, sıklık – iş | Vize memuru A1, ofis resmi |
| 10 | Şimdiki zaman – telefon | Deneme |
| 11 | Geniş / şimdiki zaman farkı, emir, yol tarifi – ulaşım | Garson A1, sokak resmi |
| 12 | How much, some/any – market | Deneme |
| 13 | Ağrı ve şikâyet, me/him/her – sağlık | Doktor A1, hasta resmi |
| 14 | Soru kelimeleri, would like – banka, telefon | **A1 sonu sınavı** |
| 15 | was/were, there was – seyahat | Garson A2, plaj resmi |
| 16 | Geçmiş zaman (düzenli) – seyahat | Deneme |
| 17 | Geçmiş zaman (düzensiz), did – olay anlatma | Doktor A2, kaza resmi |
| 18 | will – telefon | Deneme |
| 19 | going to – seyahat planı | Vize memuru A2, havaalanı resmi |
| 20 | Karşılaştırma (-er, more, than) – ev, şehir | Deneme |
| 21 | En üstünlük, as … as – restoran | Garson A2, restoran resmi |
| 22 | much/many, a few/a little – market | Deneme |
| 23 | should – sağlık | Doktor A2, muayene resmi |
| 24 | must, have to, mustn't – iş | Deneme |
| 25 | because, so, but, when – banka | Vize memuru A2, banka resmi |
| 26 | to / -ing kalıpları, zamanların karışımı – tanışma, aile | **A2 sonu sınavı** |
| 27 | Present perfect: deneyimler (ever, never) – seyahat | Vize memuru B1, kamp resmi |
| 28 | for, since, just, already, yet – iş | Deneme |
| 29 | Past continuous, when / while – olay anlatma | Doktor B1 (kaza), fırtına resmi |
| 30 | used to; present perfect / geçmiş zaman farkı – anılar | Deneme |
| 31 | If 1, unless – sağlık | Doktor B1, hastane resmi |
| 32 | If 2 – ev, para, hayaller | Deneme |
| 33 | who, which, that, where – restoran | Garson B1, şef resmi |
| 34 | Edilgen: is made, was built – ürünler | **B1 sonu sınavı** |
| 35 | If 3, I wish – seyahat | Vize memuru B2, iptal edilen uçuş resmi |
| 36 | Dolaylı anlatım – telefon, haberler | Deneme |
| 37 | must / might / can't / should have – sağlık | Doktor B2, iş kazası resmi |
| 38 | although, despite, however, therefore – iş | Deneme |
| 39 | Phrasal verbs – günlük yaşam | Garson B2, evden çalışma resmi |
| 40 | İleri edilgen, have something done – ev, banka | **B2 sonu sınavı** |
| 41 | IELTS: Listening 1–2, form ve not doldurma | Dinleme alıştırması |
| 42 | IELTS: Listening 3–4, aynı fikir, başka kelime | **Listening denemesi** |
| 43 | IELTS: Reading, hızlı okuma ve başlık | Okuma alıştırması |
| 44 | IELTS: Reading, True / False / Not Given ve özet | **Reading denemesi** |
| 45 | IELTS: Writing Görev 1 (grafik ya da mektup) | Görev 1 yazma |
| 46 | IELTS: Writing Görev 2 (kompozisyon) | **Writing denemesi** |
| 47 | IELTS: Speaking 1–2 | Konuşma alıştırması |
| 48 | IELTS: Speaking 3, fikir belirtme | **Speaking denemesi** |
| 49 | IELTS: cümle çeşitliliği, sık yapılan yanlışlar | Görev 2 yazma |
| 50 | IELTS: sınav günü, süre ve son kontrol | **Tam deneme** |

Müfredat hedefi:
- **Ağırlık:** A1 %35, A2 %30, B1 %20, B2 %15 → toplam 40 gün: A1 14, A2 12, B1 8, B2 6.
- **B1:** present perfect, if 1-2, passive, relative clauses, past continuous.
- **B2:** if 3, reported speech, ileri modallar, bağlaçlar, phrasal verbs.
- **Konular:** tanışma, aile, ev, market, restoran, ulaşım, sağlık, iş, telefon, banka, seyahat.

### Kullanıcının istekleri

**Amaç:** Tek kullanıcı, giriş/üyelik yok. Ana dili Türkçe, seviyesi sıfır. A1'den B2'ye çıkmak, sonunda IELTS'e hazırlanmak.

**Teknik:** React + Vite + TypeScript; sunucu ve ücretli API yok. Önce telefon, PWA, çevrimdışı. İlerleme tarayıcıda, JSON yedek ve geri yükleme. Ders içeriği koddan ayrı JSON dosyalarında. Seslendirme SpeechSynthesis, konuşma SpeechRecognition; desteklenmiyorsa yazarak cevap.

**Tasarım:** Sade, büyük yazılı, her ekranda tek görev. Menü ve açıklamalar Türkçe; B1'den sonra İngilizce açıklamalar artar. Ana ekranda tek büyük buton: "Bugünkü derse başla", sınavda "Bugünkü denemeye başla".

**Yoğun program** (ilk mesajdaki süre, ders akışı ve sınav düzeniyle çelişince bu geçerlidir):
- Her gün 3 ders, her ders 25 dk, toplam 75 dk.
- Normal gün: 1) yeni kelimeler ve gramer 2) yeni konuyla dinleme, okuma, cümle kurma 3) pratik (rol yapma, gölgeleme, resim anlatma, hız turu, hata defteri, günlük 3 cümle).
- Sınav günü (2 günde bir): 1) yeni kelimeler ve gramer 2) tekrar, hata defteri, günlük 3 cümle 3) ders yerine deneme sınavı.
- 25 dk akışı: 3 dk önceki dersin tekrarı, 7 dk konu ya da yeni kelimeler (3. derste ısınma ve örnekler), 11 dk alıştırma, 4 dk mini test ve özet.
- Günde en fazla 20 yeni kelime; tekrarlar birikirse azalt.
- Her derste geri sayım ve duraklatma. Süre bitince dersi kesme; "Bitir" ya da "5 dk daha" sun.
- Dersler arasında 5 dk mola öner; dersler günün farklı saatlerinde yapılabilsin.
- Ana ekranda bugünün 3 dersi kutucuk: tamamlandı, sırada, kilitli.
- Yarım kalan ders kaldığı yerden sürer. Kaçan ders ve sınav birikmez, program kaldığı yerden kayar.
- "Bugün vaktim az": tek derslik 25 dk'lık kısa program.
- Haftalık özet: çalışılan dakika, biten ders, öğrenilen kelime, deneme puanları.

**Ders içeriği:** Yeni kelimede anlam, okunuş, ses, örnek cümle. Kısa Türkçe gramer anlatımı ve Türkçeyle karşılaştırma. Karışık alıştırmalar. Kendi cümleni kur. Mini test %80 altındaysa yanlışlar tekrar edilir.

**Temel etkinlikler:** boşluk doldurma, kelimeyi doğru yazma, doğru kelimeyi işaretleme, karışık kelimelerden cümle kurma, Türkçeden İngilizceye çeviri, kelime-anlam eşleştirme, dinle ve yaz, cümledeki hatayı bul, diyalog tamamlama, kısa metin okuma ve sorular.

**Uygulamalı etkinlikler** (hepsine "Pratik" menüsünden de ulaşılır):
- Rol yapma: garson, doktor, vize memuru; hazır, dallanan diyaloglar; karşı taraf sesli konuşur; konuşarak, yazarak ya da seçerek cevap; her rolün A1, A2, B1, B2 sürümü; sonunda örnek iyi cevaplar.
- Günlük: her gün 3 cümle; o günün gramerine uygun konu ve başlangıç kalıbı; tarihle saklanır, eskiler okunur; "Claude'a gönder" düzeltme talimatıyla kopyalar.
- Gölgeleme: dinlerken aynı anda tekrar; yavaş/normal hız, tekrar butonu, kendi sesini kaydedip karşılaştırma.
- Resim anlatma: SVG sahneler; yardımcı kelimeler, sonra örnek cevap ve kontrol listesi.
- Hız turu: 60 saniyede kelime; rekor saklanır.
- Hata defteri: yanlışlar otomatik kaydolur, yalnızca onlardan test yapılır; farklı günlerde 3 kez doğru bilinen soru çıkar.

**Deneme sınavı:**
- A1–A2: 20 soru, 20 dk. B1–B2: 30 soru, 35 dk.
- Bölümler: kelime, gramer, dinleme, okuma, cümle yazma.
- Soruların %60'ı son 2 günden, %25'i eski konulardan, %15'i hata defterinden.
- Geniş havuz, aynı deneme tekrarlanmaz. Sınavda ipucu ve doğru cevap gösterilmez.
- Sonuçta puan, bölüm başarısı, yanlışların Türkçe açıklaması, önceki denemeye göre değişim.
- %70 altındaysa sonraki derse zayıf konulardan tekrar eklenir. Yanlışlar hata defterine gider; tüm sonuçlar grafikte görünür.

**Genel kurallar:** Yanlışta doğru cevap ve nedeni kısa Türkçeyle açıklanır. Birden fazla doğru cevap kabul edilir (I'm / I am). Büyük harf ve nokta hatası yanlış sayılmaz, uyarılır. Aralıklı tekrar 1, 3, 7, 14, 30 gün; yanlışlar daha sık gelir. Günlük seri, öğrenilen kelime sayısı ve zayıf konular ekranı. Başta isteğe bağlı seviye testi, her seviye sonunda sınav.

**IELTS (B2 sonrası):** Listening, Reading, Writing Task 1-2, Speaking Part 1-2-3. Academic / General Training seçimi, süreli çalışma. 2 günde bir denemeler IELTS formatında: sırayla Listening, Reading, Writing, Speaking; her 4 denemeden sonra 1 tam deneme. Sorular özgün, gerçek sınavlardan kopya yok. Writing'de "Claude'a gönder". Tahmini puanın resmî olmadığı belirtilir.

### Alınan kararlar
Kullanıcı aksini söylerse değiştir.
- **Yer:** depoda rehber olduğu için ayrı `ingilizce/` klasörü. `pages.yml` onu rehber derlendikten sonra `/ingilizce/` altına kopyalar; Android/iOS paketlerine girmez. İki uygulama aynı alan adını paylaştığından kayıt anahtarı `ing.state.v1`, önbellek öneki `ing-`.
- **1. aşama kapsamı:** yoğun program mesajı nedeniyle "10 ders, 5 deneme" yerine 15 ders, 3 deneme.
- **"Son 2 gün":** son iki program gününün konuları. İlk iki günde eski konu olmadığından o pay da bu konulardan gelir.
- **Sınav tekrarı:** hata defteri soruları dışında, havuz bitmeden aynı soru gelmez.
- **Kelime sayısı:** normal günde 16 (10 + 6), sınav gününde 12. Bekleyen tekrar 70'i geçince günlük sınır 10'a, 100'ü geçince 5'e iner; kalan kelimeler sonraki derslere kayar. (İlk sınırlar 20 ve 40'tı; 26 günlük simülasyonda kelimelerin yarısı hiç öğretilmiyordu.)
- **Tekrar yeri:** her dersin başında en çok 12, alıştırmaların sonunda süre kaldıkça en çok 30 kelime daha sorulur. Günün kelimeleri, bekleyen eski kelimelerden önce öğretilir.
- **Seviye sonu sınavı:** seviyenin son gününde denemenin yerine geçer; o seviyenin bütün konularından 30 soru, 30 dk (B1–B2'de 40 soru, 45 dk). Geçme puanı 70; altında kalınca program durmaz, zayıf konular tekrar edilir. Pratik → Ek deneme'den yeniden çözülebilir.
- **Süre:** bir aşamanın süresi dolunca kalan sorular atlanır; cümle kurma, günlük ve rol yapma gibi etkinlikler atlanmaz.
- **Kısa program:** tekrar, hata defteri ve bekleyen kelimelerden oluşur; program sırasını ilerletmez.
- **Günde 3 ders sınırı:** sonrasında "Bugünlük bu kadar" görünür, "Yine de şimdi devam et" ile geçilebilir.
- **Serbest yazı (resim, günlük, kendi cümlen):** "Kontrol et" ile çevrimdışı, kurallı kontrol yapılır. Üç sonuç var: "Doğru görünüyor" (yapısı tamamen tanındı), "Düzeltilecek yer var" (kesin kural; yanlış → doğru + Türkçe neden), "Bundan emin değilim" (örnek cevap gösterilir). Öncelik doğru cümleye yanlış dememek; şüphede kural susar. Büyük harf, nokta ve kesme işareti yalnızca uyarıdır.
- **Yazıdaki kesin hatalar** hata defterine "Kendi cümleni düzelt" sorusu olarak girer; aynı gün yeniden kontrol sayıyı artırmaz. "Kendini kontrol et" maddelerini uygulama işaretler. "Claude'a gönder" isteğe bağlı küçük düğmedir.
- **Ses kayıtları** saklanmaz.
- **B1–B2'de dil:** B1'de gramer açıklaması önce İngilizce, altında Türkçe; B2'de Türkçesi "Türkçe açıklama"ya dokununca açılır. İki seviyede de dinleme ve okuma soruları İngilizcedir. Yanlışların nedeni her seviyede Türkçe kalır.
- **IELTS süresi:** 10 günlük tek tur, her bölüme 2 gün ve son 2 gün genel tekrar. Denemeler 42, 44, 46, 48. günlerde L, R, W, S; 50. gün tam deneme. Süreler: 32, 60, 60, 14 dk; tam denemede bölümler arasında ara verilebilir, uygulama kapanınca kaldığı yerden sürer.
- **IELTS türü** 41. günde sorulur, Ayarlar'dan değişir. General Training okuma ve mektup ayrıdır.
- **Listening:** kayıt cihazın sesiyle, denemede bir kez okunur; konuşmacılar ayrı seslidir. Ses yoksa metin açılabilir. Alıştırmada tekrar ve yavaş okuma vardır.
- **IELTS puanı:** dinleme ve okuma yaklaşık tablodan. Yazma ve konuşmaya uygulama puan vermez; kullanıcı dört ölçütte kendini değerlendirir ya da Claude'un verdiği puanı girer. Her yerde resmî olmadığı yazar.
- **IELTS yanlışları** kanıt cümlesiyle hata defterine girer; boş bırakılanlardan yalnızca ilk 5'i. %70 altında o bölümün konuları sonraki derse eklenir.
- **Çözülmemiş IELTS denemesi** Pratik menüsünde görünmez; biten deneme yeniden çözülebilir.
- **Ek deneme:** Pratik menüsünden açılır, program sırasını değiştirmez.

### Kod yapısı
- `content/`: `program.json` (günler), `lessons/` (konular), `roles/`, `pictures.json`, `placement.json`, `ielts/` (`parts.json` dinleme ve okuma, `writing.json`, `speaking.json`; `set`: T1, T2 deneme, P alıştırma). Yeni gün eklemek için konu JSON'u ve `program.json` satırı yeterlidir; `scripts/check-content.mjs` cevap anahtarlarını denetler.
- `src/lib/`: cevap kontrolü, tekrar, plan, sınav (arayüzden bağımsız, testli). `src/ui/`: ekranlar.
- Konu JSON'unda `texts`: birkaç soruda geçen okuma metni; soruda `"text": "@a"` ile çağrılır. Programda `levelExam: true`: seviye sonu sınavı günü.
- `src/lib/ielts.ts`: IELTS puanı, süre, sonuç (testi `tests/ielts.test.ts`). `src/ui/Ielts.tsx` ekranları, `Chart.tsx` Görev 1 grafikleri.
- `src/lib/writing/`: yazı kontrolü. Ekranlar yalnızca `index.ts`teki `checkWriting`i bilir; yapay zekâ eklemek için `WritingChecker` arayüzünü uygulayıp `setChecker` ile takmak yeterli (hata verirse kurallı kontrole döner). `lexicon.ts` kelime türleri, `spell.ts` yazım, `rules.ts` kesin hatalar, `rules-b.ts` B1–B2 yapılarının kesin hataları, `parse.ts` cümle yapısı, `tasks.ts` maddelerin kural dili (`pictures.json` → `checks`), `words.ts` SCOWL kelime listesi.
- `tests/data/`: yazı kontrolünün sınama cümleleri (`dogru`, `zor`, `yanlis`, `kacan`). Kural eklerken yeni cümleyi buraya da ekle.
- `scripts/e2e.mjs`: tarayıcı testi (`program`, `pratik`, `seviye`, `ileri`, `ielts`, `tam` parçaları). `scripts/sw.template.js`: çevrimdışı çalışma.
