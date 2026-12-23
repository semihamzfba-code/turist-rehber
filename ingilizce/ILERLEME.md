# İngilizcem – İlerleme

**Durum:** 1–4. aşamalar yayında (PR #28, #30, #31, #32, #33). A1–A2 genişletmesinin 1. paketi hazır (23 Aralık 2026), birleştirme onayı bekliyor. İsteklerin, programın ve kararların tam kaydı: kökteki `CLAUDE.md` → "İngilizcem".
**Yayın:** https://semihamzfba-code.github.io/turist-rehber/ingilizce/

## Komutlar
`npm run dev` · `npm test` (içerik denetimi + mantık testleri) · `npm run build` · `npm run test:e2e` (derlemeden sonra; Playwright gerekir)

## Yapı
- `content/`: tüm ders içeriği (JSON). `program.json` günleri, `lessons/` konuları, `roles/` diyalogları, `pictures.json` sahneleri, `placement.json` seviye testini tutar. Yeni konu eklemek için JSON dosyası + `program.json` satırı yeterlidir.
- `src/lib/`: cevap kontrolü, tekrar, plan, sınav (arayüzden bağımsız, testli). `src/ui/`: ekranlar.

## Kararlar
- "Yoğun program" mesajı eski süre/akış/sınav düzeninin yerine geçti: 1. aşama 10 ders/5 deneme yerine 15 ders/3 deneme (6 gün).
- Denemede "son 2 gün" = son iki program gününün konuları; ilk denemede eski konu olmadığı için o pay da son konulardan gelir. Hata defteri soruları dışında aynı soru, havuz bitmeden tekrar sorulmaz.
- Kısa program sırayı ilerletmez; tekrar + hata defteri + bekleyen kelimelerden oluşur.
- Günde 3 dersten sonra mola önerilir ama "Yine de şimdi devam et" ile geçilebilir.
- Veriler `ing.state.v1` anahtarında, yalnızca tarayıcıda. Ses kayıtları saklanmaz.
- Seviye sonu sınavı 14. ve 26. günün 3. dersidir: 30 soru, 30 dk, seviyenin bütün konularından. Geçme puanı 70, program durmaz.
- Uzun programda tekrarlar birikip yeni kelimeleri durduruyordu; tekrar sayısı artırıldı, sınırlar 70/100 oldu. Simülasyonda %80–85 doğruyla bütün kelimeler yetişiyor, %70 doğruyla bir kısmı geriye kalıyor.

## Bilinen sınırlar
- Konuşma tanıma çoğu tarayıcıda internet ister; yoksa yazarak cevap verilir.
- Ses kalitesi telefondaki İngilizce sese bağlıdır. Ses, mikrofon ve konuşma tanıma gerçek telefonda henüz denenmedi.

## Yazı kontrolü (22 Aralık 2026, PR #31, yayında)
- Kural yazarken görülmemiş cümlelerle üç ayrı ölçüm yapıldı (düzeltmelerden önceki ilk sonuçlar): 204 doğru cümlede yanlış alarm 0; 202 yanlış cümlenin 177'si kesin yakalandı, 16'sına "emin değilim", 9'una hatalı "doğru" dendi.
- Bilinen sınırlar: anlam hataları ("I am going to school with my foot"), his/her karışıklığı ve doğal olmayan ama kurallı cümleler yakalanmaz. B1–B2 yapılarında (that'siz ilgi cümlesi, if 3 gibi) çoğunlukla "emin değilim" denir; 3. aşamada genişletilmeli.

## 3. aşama: B1 ve B2 (22 Aralık 2026, PR #32, yayında)
- Program 40 güne çıktı: 100 ders, 16 deneme, 4 seviye sonu sınavı, 560 kelime, 2154 yazılmış soru, 13 rol, 21 resim.
- 26 günü bitirmiş kayıt 27. günden sürer; kayıt biçimi değişmedi.
- 40 günlük simülasyon: 549 kelime öğretiliyor, 11 kelime sırada kalıyor; günde en çok 20 yeni kelime sınırı aşılmıyor.
- Yazı kontrolünün yeni gramerdeki ilk ölçümleri (ayar yapılmadan önce görülmemiş cümleler): 114 doğru cümlede yanlış alarm 0; 110 yanlış cümlenin 82'si yakalandı, 8'ine "emin değilim", 20'sine hatalı "doğru" dendi. Sonra kesin olanlar kurala bağlandı, kalanlar `tests/data/kacan.txt` içinde.
- Bilinen sınırlar: "I had cut my hair" (kestirdim) ve "My car is repairing now" gibi dil bilgisi doğru, anlamı yanlış cümleler yakalanmaz.

## 4. aşama: IELTS (23 Aralık 2026, PR #33, yayında)
- Program 50 güne çıktı: 125 ders, 16 deneme, 4 seviye sonu sınavı, 5 IELTS denemesi, 700 kelime. IELTS içeriği: 230 soru, 12 yazma görevi, 4 konuşma seti; hepsi özgün.
- 40 günü bitirmiş kayıt 41. günden sürer; IELTS verisi kayda `ielts` alanı olarak eklenir, eski yedekler çalışır.
- `scripts/check-content.mjs` her cevabın kanıt cümlesinin metinde birebir geçtiğini, boşluk cevabının kelime sınırına uyduğunu ve setlerin 40 soru olduğunu denetler.
- Yazı kontrolü, sınav metinlerindeki yaklaşık 790 yeni doğru cümlede denendi: ilk ölçümde 6 yanlış alarm çıktı, hepsi düzeltildi; örnekleri `tests/data/zor.txt` içinde.
- Bilinen sınırlar: iki deneme seti var, bitince denemeler aynı sorularla yeniden çözülür. Kayıtlar cihazın sesiyle okunur; gerçek sınavdaki aksan çeşitliliği yoktur. Yazma ve konuşma puanı otomatik verilmez.

## Genişletme, 1. paket (23 Aralık 2026, birleştirme onayı bekliyor)
- Program 68 gün: 170 ders, 25 deneme, 4 seviye sonu sınavı, 5 IELTS denemesi, 808 kelime, 3636 yazılmış soru, 22 diyalog, 30 resim. A2 12 günden 30 güne çıktı; A1, B1, B2 ve IELTS'in içeriği değişmedi, günleri kaydı.
- didn't / wasn't / weren't geçen soru: 538 yazılmış soru + 264 ayrım sorusu.
- Taşıma, yayındaki sürümün kendi koduyla üretilmiş kayıtlarla denendi (`tests/data/eski-kayit/`). Ayrıca yayındaki derleme tarayıcıda açılıp ders 4. soruda bırakıldı, aynı adreste yeni derlemeye geçildi: ders 4. sorudan sürdü, kelimeler, hata defteri, günlük ve puanlar birebir aynı kaldı, yedek eski kayıtla aynıydı.
- Yeni sürüm, eskisi önbellekte olduğu için uygulamanın ikinci ya da üçüncü açılışında gelir.
- 68 günlük simülasyon (%80 doğru): 744 kelime öğretiliyor, 64 kelime sırada kalıyor. A2 sonuna kadar biriken yok; birikme IELTS günlerinde, bekleyen tekrar 70'i geçince yeni kelime azaldığı için oluyor.
- Yazı kontrolü: yaklaşık 4850 doğru cümlede 1 yanlış alarm ("Its name was Banana!", özel ad). Geçmiş zaman yanlışlarından 103 cümlenin 88'i kesin yakalanıyor (kuraldan önce 71).
