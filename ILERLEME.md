# İLERLEME

## GÜNCELLEME GÖRÜNMEME SORUNU (2026-12-10)
- Yemek yenilemesi (PR #21) yayındaydı: canlı sitede `data/antalya/food.json` yeni kimlikleri içeriyor, eski yemek fotoğrafları 404. Eski içeriğin görünmesi servis çalışanı (service worker) önbelleğindendi: önbellek-öncelikli çalıştığı için yeni sürümden sonraki ilk açılış eski kopyayı gösteriyordu.
- Düzeltme: yeni servis çalışanı devreye girince sayfa bir kez otomatik yenilenir (yönetim panelindeyken yenilenmez). Eski sürümü gören kullanıcı: sayfayı bir kez kapatıp açın ya da yenileyin.

## FAZ 18 – ALANYA ŞEHRİ (2026-12-10)
- Alanya ayrı şehir olarak eklendi (8 dil, aynı yapı); kapak ve tüm içerik fotoğrafsız ("Fotoğraf yakında"), fotoğrafları panelden yükleyeceksiniz. Veri `public/data/alanya/`, üretim betikleri `tools/alanya/` (yinelenebilir: `python3 tools/alanya/build.py`).
- İçerik: **36 yer** (tarih 10 + müze 2, mağara 3, doğa 4, plaj 7, liman/semt 1, aktivite 9), **8 rota**, **5 yemek/içecek/yöresel ürün** (gülüklü çorba, fıstıklı limonata, badem kahvesi Antalya ile *aynı kayıt* – `ref`; muz ve avokado yeni), 6 pratik bilgi, 4 ulaşım, 4 acil, 7 sağlık rehberi, kültür/ücret/sezon (Antalya'dan uyarlandı).
- Yeni ekranlar: **Sağlık ve acil durum** (`#/health`: büyük 112, devlet hastanesi için yalnızca yol tarifi araması, "Yakınımdaki hastaneler", panelden eklenen kuruluşlar, rehber); Acil durum ekranından erişilir. Aktivite sayfalarında **"Önerilen turlar"** (şehrin anlaşmalı tur işletmeleri). Antalya↔Alanya bağlantı kartı. Yerlerde "İpuçları ve güvenlik" kutusu; Alanya Kalesi'nde alt bölümler.
- Admin: yeni **Sağlık** ekranı (ad, tür devlet/özel/diş/eczane, adres, telefon, WhatsApp, diller, 7/24, konum, aktif/pasif); Alanya tüm şehir menülerinde ve "Fotoğraf yok" filtresinde.
- **SQL:** `supabase/guncelleme-006.sql` (veri silmez, tekrar çalıştırılabilir): `sehir_ayarlari`'na Alanya (yayında) + `saglik_kuruluslari` tablosu (RLS: herkes aktifleri okur, yalnızca yönetici yazar). Ham link: https://raw.githubusercontent.com/semihamzfba-code/turist-rehber/main/supabase/guncelleme-006.sql
- Yayın (PR #26, doğrulandı): https://semihamzfba-code.github.io/turist-rehber/ — `data/alanya/*` 200, şehir listesi 6 şehir, `views/health.js` ve `admin-health.js` yayında, Pages yayını başarılı (birleştirme d205b11).
- Eklenmeyenler: Ulaş ve Fuğla plajları (konum doğrulanamadı). Telefon/adres/ücret/saat yazılmadı; belirsiz her şey `DOGRULANACAK.md` → "Alanya".
- Testler: `npm test` 71/71, yeni `scripts/check-alanya.mjs` (8 dil, 360px; CI'ya eklendi), check-cities/food/admin/places/biz/flows/rtl/offline/links OK.
- **BENDEN BEKLENEN:** (1) `guncelleme-006.sql`'i Supabase'te çalıştırın. (2) Özel hastane/klinik/eczaneleri Yönetim → Sağlık'tan ekleyin. (3) Alanya fotoğraflarını İçerik ve fotoğraf → "Fotoğraf yok" listesinden yükleyin. (4) `DOGRULANACAK.md` Alanya maddeleri. (5) pl/uk/ar/nl çevirileri anadili konuşanca gözden geçirilmeli.

## FAZ 17 – YERLER VE ROTALARDAKİ FOTOĞRAFLARIN KALDIRILMASI (2026-12-10)
- Silinen: **63 yer fotoğrafı + 63 küçük sürümü = 126 dosya** (`public/img/places/` klasörü tamamen gitti). Rotalar kendi fotoğrafı olmadığı için ilk durağın yer fotoğrafını kullanıyordu; onlar da gitti. `KAYNAKLAR.md` "Yerler (0)", `tools/photo-credits.json`, `manifest.json` (`places: []`) temizlendi. **Şehir kapak fotoğrafları (5) olduğu gibi kaldı.**
- Her yerde "Fotoğraf yakında" kartı (konu ikonu + yazı, 4+ dil): yer listesi, yer detayı (galeri), rota kartı/detayı, anasayfa "Öne çıkan yerler" ve "Hazır rotalar", haritadaki yer önizlemesi (yeni küçük kart), arama sonuçları (yeni küçük kart). Kırık görsel görünmez.
- Admin → İçerik ve fotoğraf: her yer ve her rota için yükleme/sıralama/kapak/açıklama/kaynak (yemeklerdeki gibi). Yüklenen fotoğraf yer tutucunun yerine geçer. Yeni büyük düğme **"Fotoğraf yok"**: yer/rota/yemek/içecek, şehir ve tür filtreli (`#/admin/photos/missing/<şehir>/<tür>`).
- Rota kapağı: rotanın kendi fotoğrafı → ilk durağın (yüklenmiş) fotoğrafı → yer tutucu.
- **Rota fotoğraf kimliği:** rota kimlikleri şehirler arasında tekrarlandığından (`one-day` gibi) rota fotoğrafları `şehir-rotakimliği` (örn. `antalya-one-day`) ile saklanır. Yeni SQL gerekmedi (`icerik_fotograflari` zaten `yer` ve `rota` türünü destekliyor).
- Testler: `npm test` 71/71, check-biz/flows/rtl/cities/food/admin/**places** (yeni, 4 dil, 360px)/offline/links OK; CI'ya `check-places` eklendi.
- Yayın (PR #24, doğrulandı): https://semihamzfba-code.github.io/turist-rehber/ — `img/places/*` 404, `manifest.json` `places: []`, şehir kapakları 200, sw sürümü 2792e9b2a94a.
- Boyut: `dist` 38224 KB → 33040 KB (**−5184 KB, ≈%13,6**); dosya sayısı 350 → 174.

## FAZ 16 – YEMEK VE İÇECEK BÖLÜMÜNÜN YENİLENMESİ (2026-12-10)
- Yayın: https://semihamzfba-code.github.io/turist-rehber/ (PR #21, birleştirme 579d0b9, Pages yayını başarılı)
**BENDEN BEKLENEN:** (1) İsterseniz Supabase'te `supabase/kontrol-eski-yemekler.sql` (yalnızca okur): eski yemeklere panelden eklenmiş fotoğraf/metin var mı gösterir; varsa silinmedi, uygulamada gizli. Ham link: https://raw.githubusercontent.com/semihamzfba-code/turist-rehber/main/supabase/kontrol-eski-yemekler.sql (2) Yemek fotoğraflarını panelden yükleyin (İçerik ve fotoğraf → şehir → Yemekler/İçecekler; fotoğrafsızlar en üstte "Fotoğraf yok" etiketiyle). (3) `DOGRULANACAK.md` → "Yemek ve içecek" başlığındaki 16 madde.
**Yapılanlar**
- Eski tüm şehir yemekleri/içecekleri (26 kayıt) silindi: metinler, çeviriler, 50 fotoğraf dosyası (25 fotoğraf + küçük sürümleri), `KAYNAKLAR.md` kayıtları, araç dosyalarındaki kayıtlar. Menü çevirisi sözlüğü, "Garsona göster" kartları, anlaşmalı restoranlar ve işletme kayıtları değişmedi.
- Yalnızca istenen liste eklendi: 34 kayıt (Antalya 6, İstanbul 10, Bodrum 6, Kapadokya 4, İzmir 8), her biri 8 dilde ad + özet (≤110 karakter) + 2–4 cümle açıklama, kategori, etiket, alerjen. Kimlikler kalıcı ve okunaklı: `antalya-piyaz`, `istanbul-hunkar-begendi`, … Fiyat yok.
- Yeni kategoriler: çorba, meyve (diğerleri: ana yemek, sokak lezzeti, meze, tatlı, kahvaltı, içecek); yemek kartında kategori etiketi; yeni alerjenler: yer fıstığı, yumuşakçalar.
- Fotoğraf yok: kırık görsel yerine nötr yer tutucu kart (yemek ikonu + "Fotoğraf yakında", 8 dilde). Panelden fotoğraf yüklenince otomatik yerine geçer.
- Admin → İçerik ve fotoğraf → Fotoğraflar → şehir → Yemekler/İçecekler: önce "Fotoğraf yok" grubu, sonra kategoriye göre gruplar; kimlik gösterilir ve kimlikle aranabilir.
- Eski yemek kimlikleriyle panelden girilmiş içerik/fotoğraf uygulamada görünmez (kimlik artık yok), silinmez. Panelden eklenmiş YENİ yemekler (`x-…`) görünmeye devam eder; sorgu 3. sonuç tablosunda listeler.
- Eski yemek referansı: rotalarda, yerlerde, "Şu an ne yapsam?" ve aramada yoktu (tarandı); puanlar ve favoriler yalnızca gezi yerleri içindir.
- Testler: `check:data` (8 dil zorunlu, özet ≤110, 2–4 cümle, kimlik öneki, fiyat yok), `scripts/check-food.mjs` (`npm run check:food`; 5 dil × 5 şehir, 360px, yer tutucu, panel listesi).

## FAZ 15 – İKİ ŞEHRİN KALDIRILMASI + ADMİN "ŞEHİR YÖNETİMİ" (2026-12-10)
- Yayın: https://semihamzfba-code.github.io/turist-rehber/ (PR #19, birleştirme 0c9f859, Pages yayını başarılı)
**SQL durumu: UYGULANDI.** `guncelleme-005.sql` Success. `kontrol-sehir-kaldirma.sql` çalıştırıldı: 8 tablonun hepsi 0; Pamukkale ve Fethiye'den veritabanında iz kalmadı (kullanıcı teyidi).
**Yapılanlar**
- Pamukkale ve Fethiye (Ölüdeniz, Kelebekler Vadisi, Saklıkent, Tlos vb. dahil) uygulamadan tamamen kaldırıldı: şehir seçimi, 2 şehrin tüm veri dosyaları (yer, rota, yemek, pratik bilgi, mevsim, kültür, güvenlik, acil durum, ulaşım, fiyat, ücret), fotoğraflar (dosya + küçük sürüm), `KAYNAKLAR.md` kayıtları, taksi tarifesi araması, "Şu an ne yapsam?" kural listeleri, araç dosyaları (`tools/`), `DOGRULANACAK.md` ve `YAPILACAKLAR.md` satırları. Başka şehirlerin metinlerinde bu iki şehre referans yoktu (tarandı). Çeviri anahtarları: şehir içeriği şehir dosyalarında durduğu için dil dosyalarında bu şehirlere ait anahtar yoktu; kullanılmayan anahtar kalmadı (`check:i18n` geçer).
- Veritabanında bu şehirlere ait kayıt olsa bile uygulama göstermez: şehir listesi yalnızca uygulamadaki şehirlerden oluşur; etkinlik "tüm şehirler" listesi, panelde işletme/etkinlik/puan/istatistik/içerik listeleri bilinmeyen şehir ve yerleri süzer. Sorgu: `supabase/kontrol-sehir-kaldirma.sql`.
- Admin → **Şehirler** (`#/admin/cities`): şehir listesi, Yayında/Gizli anahtarı, ▲▼ sıra, gizleme öncesi onay ("Bu şehre ait X yer, Y yemek, Z işletme gizlenecek"; içerik silinmez, tekrar açılınca geri gelir). Gizli şehir uygulamada, haritada, aramada, önerilerde, favori/rota listelerinde ve panel formlarında görünmez. Son yayındaki şehir gizlenemez.
- Ayar `sehir_ayarlari` tablosunda (RLS: herkes okur, yalnızca yönetici yazar). İnternet yoksa uygulama son bilinen listeyi (cihazda saklanır), o da yoksa uygulamayla gelen listeyi kullanır.
- Ek düzeltme: panelde etkinlik formu 360px'te yana taşıyordu (tarih alanları), düzeltildi.
- Testler: `tests/cities.test.mjs` (birim), `scripts/check-cities.mjs` (`npm run check:cities`, sahte Supabase, 360px, 4 dil; CI'a eklendi).

## FAZ 14 – ADMİN: İÇERİK VE FOTOĞRAF YÖNETİMİ (2026-12-10)
**SQL durumu: UYGULANDI (kullanıcı teyidi: `guncelleme-004.sql` ve `guncelleme-005.sql` Success).** Tüm SQL dosyaları (kurulum, geri_bildirim, 001–005) uygulandı.
1. `supabase/guncelleme-004.sql` – tek dosya, 82 satır (150 satırı geçmediği için 004a/004b'ye bölünmedi). Ham link: https://raw.githubusercontent.com/semihamzfba-code/turist-rehber/main/supabase/guncelleme-004.sql
**Panelin kullanımı (5 adım):** (1) Uygulamada Daha fazla → Üyelik → yönetici e-postasıyla giriş → Yönetim → "İçerik ve fotoğraf". (2) Fotoğraf: Fotoğraflar → şehir → tür (yer/yemek/içecek/rota) → öğe; "+ Fotoğraf ekle" ile kamera/galeriden yükle (otomatik küçülür, WebP, en çok 5 MB). (3) Her fotoğrafa Türkçe+İngilizce açıklama (zorunlu), kaynak türü ve izin durumu (zorunlu) gir; sırayı ↑ ↓ ya da tutaçtan sürükleyerek değiştir (ilk fotoğraf kapak); sil ya da varsayılanı gizle/geri getir. (4) Yeni yemek/içecek/yer: Yemek, içecek ve yer metinleri → şehir → tür → "+ Yeni ekle"; mevcut öğeye dokunarak metnini düzenle; "Önizle" ile telefon görünümünü gör, "Varsayılana dön" ile eskiye dön. (5) "Kontrol edilecek fotoğraflar" ekranı telif/konu şüphesi olan fotoğrafları tek listede toplar; düzeltince izin durumunu "İzinli" ya da "Serbest lisans" yap.
- Fotoğraflar: öğe başına çok fotoğraf, galeride kaydırınca her fotoğrafın kendi açıklaması (okuyucunun dilinde, yoksa İngilizce), "Yapay zekâ" kaynağında köşede otomatik "Temsili görsel" etiketi (8 dilde), fotoğrafçı adı küçük yazıyla (yerleşik Wikimedia fotoğraflarında da).
- Yeni/düzenlenmiş içerik: `icerik_ogeleri`; yalnızca değişen alanlar saklanır, silinince varsayılana döner; yeni öğeler `x-` önekli kimlik alır ve asla "doğrulandı" sayılmaz. Çevrimdışıyken son kaydedilen hal gösterilir (önbellek), Supabase kapalıyken uygulama yerleşik içerikle çalışır.
- Teknik: yeni dosyalar `public/js/lib/content.js`, `public/js/views/admin-content.js`, `scripts/check-admin.mjs` (sahte Supabase ile tarayıcı testi, `npm run check:admin`), `scripts/gen-photo-sources.mjs`; yemeklere `category` alanı eklendi (check-data doğrular).
- Kararlar: admin paneli Türkçe kalır (mevcut yönetim ekranları gibi); yeni yemek/yer metinlerini 8 dilde ben yazmadım, yalnızca TR+EN zorunlu, boş diller İngilizceye düşer; fotoğraf başına en çok 5 MB hem istemcide hem depolama kovasında zorunlu.

## FAZ 13c – PAKET ADI VE YENİ DİLLERDE İÇERİK (2026-12-09)
- Yayın: https://semihamzfba-code.github.io/turist-rehber/ (PR #16, birleştirme ff6e469, Pages yayını başarılı)
- Paket adı **com.semihamzfba.turistrehber** (kesin); YERTUTUCU her yerden kalktı, Android klasörü `com/semihamzfba` oldu.
- Şehir içeriği (yerler, özetler, rotalar, pratik bilgi, kültür, güvenlik, mevsim, acil durum, ulaşım, yemek) 7 şehir için pl/uk/ar/nl'ye çevrildi. Özel adlar (en=de=tr) çevrilmedi; aynı İngilizce metinler tekrar kullanıldı (`tools/ctx.py`, `tools/ctxfill.py`). Şehir dosyaları büyüdü (tüm diller tek dosyada, önbelleğe alınıyor) – kabul edildi.
- Sözlük okunuşları pl/uk/ar/nl için eklendi (yaklaşık yazım). `store/` metinleri (başlık, kısa, tam, anahtar kelime) 4 yeni dilde yazıldı; görseller yalnızca en/de/ru/tr'de (Play varsayılan dil görselini kullanır). `check-store` 8 dil denetler.
- **BENDEN BEKLENEN:** (1) Play Console'da uygulamayı com.semihamzfba.turistrehber paket adıyla oluştur (ilk yüklemeden sonra paket adı değişmez); (2) çevirilerin anadili konuşanlarca gözden geçirilmesi (`DOGRULANACAK.md`); (3) Supabase SQL'lerinin hepsi uygulandı (kurulum, geri_bildirim, 001, 002, 003 – hepsi Success); bu konuda bekleyen iş yok.

## FAZ 13b – TURİSTE KOLAYLIK (2026-12-09)
**Supabase SQL'leri – HEPSİ UYGULANDI (kullanıcı teyidi: kurulum, geri_bildirim, 001, 002, 003 Success).** Sıfırdan kurulum gerekirse sırası ve adımlar `supabase/README.md`'de:
1. `supabase/kurulum.sql` – ilk kurulum (çalıştırıldı).
2. `supabase/geri_bildirim.sql` – eski değerlendirme tablosunu kurar (3. dosya buna dayanır).
3. `supabase/guncelleme-001.sql` – güvenlik sıkılaştırması (yetkisiz fonksiyon erişimi, doğrulanmış admin, sınırlar).
4. `supabase/guncelleme-002.sql` – çok başlıklı puan sistemi (`puanlar`, ortalama fonksiyonları, hız sınırı).
5. `supabase/guncelleme-003.sql` – `etkinlikler` tablosu + `profiller.otel` sütunu; herkes yalnızca aktif etkinlikleri okur, yalnızca admin yazar; 2 pasif "örnek" kayıt.
(Sıfırdan kurulumda `kurulum.sql` hepsini içerir.)
Diğer: Arapça/Lehçe/Ukraynaca/Felemenkçe metinleri için anadili konuşan gözden geçirmesi (`DOGRULANACAK.md`); Antalya düzenli etkinliklerinin tarihleri `DOGRULANACAK.md`'de.

**Yapılanlar**
1. "Şu an ne yapsam?" (`#/now`): saat + Open-Meteo hava + mevsim + konum (izin verilirse, yoksa otel/şehir merkezi) kurallarıyla 3 öneri; her birinde tek cümle gerekçe, mesafe, yol tarifi; ≥5 puanlı yerlere bonus; ücretli API yok.
2. Otelim (`#/hotel`): haritaya dokun / mevcut konum / adres yaz; cihazda + üyeyse profilde; her ekranda "Otelime dön" düğmesi → Google Haritalar yol tarifi, tam ekran büyük Türkçe taksi adres kartı, yaklaşık taksi ücreti (tarife girilmediyse **ücret uydurulmaz**, yalnızca km); yer listelerinde "otelden X km".
3. Menü çevirisi (`#/menu`): kamera/galeri → cihazda Tesseract.js (Türkçe dil paketi yalnızca bu ekran açılınca indirilir) → kendi sözlüğümüzde eşleştirme (yemek, ne olduğu, içindekiler, alerjen, vejetaryen/helal etiketi) + kelime kelime sözlük; fotoğraf sunucuya gitmez (ekranda yazıyor); olmazsa elle yemek adı yazma. Sözlük: 150+ yemek, 150+ menü kelimesi, 8 dilde.
4. Etkinlik takvimi (`#/events`): Supabase'ten; Bugün/Bu hafta/Bu ay, kategori süzgeci, .ics ile takvime ekle, paylaş, geçmişler otomatik gizli; admin → Etkinlikler formu (telefona uygun, fotoğraf yükleme); uydurma etkinlik yok.
5. Yeni diller: Polski, Українська, العربية (RTL), Nederlands; arayüz 528 metin, sözlük, "garsona göster", yemek listesi, menü sözlüğü; dil dosyaları yalnızca seçilince yüklenir ve önbelleğe alınmaz (uygulama boyutu büyümedi); Arapçada mantıksal CSS özellikleri, ok simgeleri ters, harita/telefon/Türkçe metin soldan sağa.
Gizlilik metni (4 dil) otel, menü fotoğrafı (cihazda okunur) ve etkinlikler için güncellendi.

**Aldığım kararlar**
- Yeni dillerde uzun şehir içeriği (yer/rota/kültür/güvenlik/yasal) İngilizce görünür; arayüz, sözlük, yemek ve menü sözlüğü tam çevrilidir.
- "Pazartesi kapalı" kuralı uygulanmadı: doğrulanmış açık/kapalı gün verisi yok (uydurma yok).
- Örnek etkinlikler pasif (`aktif=false`, `ornek=true`, 2099) eklendi, istersen admin panelinden etkinleştirirsin.
- Otel adres araması yalnızca ücretsiz Nominatim; taksi tarifesi boş, ücret girilmeden tahmin gösterilmez.
- Okunuş artık yeni dillerde de var (Antalya sözlüğü, 23 ifade; yaklaşık yazım).

**Test:** `npm test` 48 geçti, `check:i18n` (8 dil), `check:data`, `check:translations`, `check-biz`, `check-flows`, `check-mobile` (1176 ekran, 8 dil, 360px), `check-rtl` temiz. Lighthouse (mobil, yerel): ana sayfa 96/100/96/100, Şu an 99 (CLS 0,18 → 0,05 düzeltildi), Menü 99/100/100/100, Etkinlikler 99/100/96/100.

## ÇOK BAŞLIKLI PUAN SİSTEMİ (2026-12-09) – SQL'LER (HEPSİ UYGULANDI)
Supabase → SQL Editor → New query → dosyanın içeriğini yapıştır → Run. Hepsi tekrar çalıştırılabilir ve veri silmez.
1. `supabase/kurulum.sql` – ilk kurulum: tablolar, güvenlik kuralları, fotoğraf kovası (**zaten çalıştırdın, tekrar gerekmez**).
2. `supabase/geri_bildirim.sql` – eski tek yıldız tablosunu (`degerlendirmeler`) oluşturur; 3. dosya ona dayandığı için, daha önce çalıştırmadıysan **gerekli**.
3. `supabase/guncelleme-001.sql` – güvenlik sıkılaştırması: yetkisiz fonksiyon erişimini kapatır, admin kontrolünü e-posta doğrulamasına bağlar, tıklama/fotoğraf/indirim kodu sınırları ekler.
4. `supabase/guncelleme-002.sql` – **yeni puan sistemi**: `puanlar` tablosunu, herkese açık ortalama fonksiyonunu, admin ortalama/sıfırlama fonksiyonlarını ve hız sınırını kurar; eski yorum verisini silmez ama herkese kapatır.
(Sıfırdan kurulumda yalnızca `kurulum.sql` yeterli: hepsini içerir.) Telefondan adımlar: `supabase/README.md` bölüm 1, 7, 8. SQL çalışana kadar uygulamada puan bölümü gizli kalır, hata vermez.

**Yapılanlar:** 5 başlık (Manzara, Fiyat/değer – ücretsiz giriş olan yerlerde sorulmaz, Temizlik, Ulaşım, Sakinlik 5=çok sakin); tek ekranlı form, tek "Gönder", en az 1 başlık, sonradan değiştirilebilir, seçili yıldıza tekrar dokununca silinir; yer sayfasında büyük genel ortalama ("★ 4,6 · 23 puan") + başlık çubukları; yer listesinde "En güzel manzara / En iyi fiyat/değer / En temiz / En sakin" sıralaması (≥5 puanlı yerler); admin → Puanlar: başlık bazında ortalama + sayı, onaylı "Puanları sıfırla"; metin yorum kaldırıldı (UI + gizlilik metni 4 dil). RLS: kullanıcı yalnızca kendi satırını görür/değiştirir, herkes yalnızca `yer_puan_ozeti()` ile ortalama ve sayıları görür; aynı yerde 10 sn içinde tekrar değişiklik ve dakikada 20+ yeni puan engellenir.
**Aldığım kararlar:** genel ortalama = kişilerin kendi doldurduğu başlıklarının ortalamasının ortalaması; genel ve başlık ortalamaları sunucuda ≥5 puan olmadan gizlenir (eşik eski 3'ten 5'e çıktı); sıralama sunucudan gelen bu eşikli değerlerle yapılır.

## SON KONTROL RAPORU (2026-12-09)
**Güvenlik – bulunan açıklar ve düzeltmeler** (hepsi `supabase/guncelleme-001.sql`, veri silmez, tekrar çalıştırılabilir)
- `istatistik / genel_ozet / hesabimi_sil` fonksiyonları anonim kullanıcıya açıktı → `anon` yetkisi kaldırıldı.
- Admin kontrolü (`ben_admin`) yalnızca e-posta eşleşmesine bakıyordu → artık e-postası **doğrulanmış** hesap şartı var.
- İndirim kodunu kullanıcı kendi silebiliyordu (kullanılmış olsa bile) → yalnızca kullanılmamış kodu silebilir.
- `tiklamalar` tablosuna keyfi/spam ekleme → yalnızca var olan işletme için, işletme+olay başına dakikada 60 sınırı.
- Fotoğraf deposu: boyut (5 MB) ve tür (webp/jpeg/png) sınırı eklendi.
- (Faz 13 öncesi; yorumlar sonradan kaldırıldı) Yorumlar: ham tablo yerine yalnızca onaylı yorumları gösteren `yorumlar` görünümü; kullanıcı başına 300 değerlendirme sınırı; kod/yer_id biçim kısıtları.
- Gizli anahtar / kişisel veri taraması temiz (repoda yalnızca herkese açık anon anahtar var; PIXABAY_API_KEY yalnızca ortam değişkeni). Admin olmayan biri `/admin`'de yalnızca "yönetici listesinde değil" görür, veri sızmaz (test: `npm run test:biz`).

**Düzeltilen hatalar / iyileştirmeler**
- RU, büyük yazı + karanlık modda ana sayfada "Смотреть все" bağlantısı 11px taşıyordu → başlık satırı sarılabilir yapıldı (CI yakaladı).
- Mağaza metinleri "hesap yok" diyordu; isteğe bağlı üyelik ve hesap silme ile uyumlu hale getirildi (4 dil).
- Paylaşım önizlemesi: Open Graph başlık/açıklama/görsel (`icons/og.png`), PNG favicon.
- Yeni otomatik test `npm run check:flows`: 4 dilde 360px; arama, favori, rota+paylaşım linki içe aktarma, döviz, bahşiş, sözlük (sesli okuma tr-TR + Göster), 112 linki, işletme Ara/Yol tarifi, WhatsApp rezervasyon metni (4 dil), konsol hatası yok; derlenmiş sürümde çevrimdışı ve Supabase kapalıyken çökmeme.
- Android derleme iş akışı (android.yml) son çalışmalarda başarılı; ek düzeltme gerekmedi.
- Sonraki iyileştirmeler `YAPILACAKLAR.md` → "Sonraki iyileştirmeler" (10 madde, 5'i yapıldı).
- Lighthouse (mobil): Faz 12 ölçümü geçerli — performans 92–99, erişilebilirlik 98–100, en iyi uygulamalar 96–100, SEO 100 (önce: ana sayfa 89, yer sayfası erişilebilirlik 98). Bu turda yalnızca meta/CSS değişti; yeniden ölçüm bir sonraki turda.

**BENDEN BEKLENEN (telefondan)**
1. Supabase → SQL Editor: önce (çalıştırmadıysan) `supabase/geri_bildirim.sql`, sonra `supabase/guncelleme-001.sql` → Run. Adımlar: `supabase/README.md` bölüm 7–8.
2. Google Play: geliştirici hesabı (25 $), yeni uygulama, mağaza metinleri `store/<dil>/`, gizlilik politikası adresi `https://semihamzfba-code.github.io/turist-rehber/#/privacy`, Veri güvenliği formu için `store/veri-guvenligi.md`, ekran görüntüleri `store/<dil>/screenshots`. Keystore + 4 GitHub Secret ve paket adı (`com.semihamzfba.turistrehber` yerine kendi adın – yapıldı) için `ANDROID.md`. Yeni kişisel hesaplarda 12 test kullanıcısı / 14 gün kapalı test şartı: `store/kapali-test-davet.md`.
3. Gerçek WhatsApp/telefon/e-posta bilgilerini işletmeleri admin panelinden sen gir (uydurma veri yok).

## SABAH RAPORU (2026-12-09)
**Yayın:** https://semihamzfba-code.github.io/turist-rehber/ (Faz 10+11 PR #11 ile canlıda, adı "Türkiye Cep Rehberi")

**Bitenler**
- Faz 10: Chrome çeviri engeli, telefon diline göre açılış + bayraklı dil menüsü, 79 yer için `ozet` kart özetleri, tek config'ten uygulama adı, iskelet yükleme, yeni ana sayfa (şehir fotoğraflı hero + arama, hızlı erişim, yatay bölümler), fotoğraflı kartlar ve yer detayı (Google Haritalar yol tarifi, Kaydet, Paylaş), yeni sözlük (okunuşlu, sesli okuma tr-TR, tam ekran Göster), anında hesaplayan döviz çevirici (10/50/100/500), bugünün havası (Open-Meteo), taksi tahmini, paylaşılabilir rota linki, yazı boyutu/karanlık mod "Daha fazla"da, Lucide ikon seti. Fotoğraflar 117 adet (Wikimedia/Pixabay), kaynaklar `KAYNAKLAR.md`.
- Faz 11: `supabase/kurulum.sql`, önerilen restoran ve turlar (alt menü + ana sayfa), WhatsApp rezervasyon formu (Türkçe + turist dili), Ara/Yol tarifi/Bilgi al, e-posta ile giriş, favori/rota senkronu, indirim kodu, profil + hesap silme, 4 dilli güncel gizlilik politikası, `/admin` paneli (liste/filtre, ekle-düzenle, fotoğraf yükleme, harita konumu, önizleme, istatistik, aylık rapor, kod doğrulama). Tablolar yokken uygulama çökmez (test: `npm run test:biz`).
- Faz 12: 572 ekran × 4 dil 360px taraması temiz; Lighthouse (mobil, yerel): performans 92–99, erişilebilirlik 98–100, en iyi uygulamalar 96–100, SEO 100 (96: Supabase tabloları yokken tek 404 konsol hatası — SQL çalışınca düzelir).

**BENDEN BEKLENEN (sırayla, telefondan)**
1. **SQL çalıştırma:** Supabase panelinde SQL Editor → `supabase/kurulum.sql` içeriğini yapıştır → Run. Adımlar: `supabase/README.md` bölüm 1.
2. **Admin e-postası:** SQL Editor'da `insert into public.adminler (email) values ('adresiniz') on conflict do nothing;` → Run; sonra uygulamada Daha fazla → Üyelik → e-postayla giriş → "Yönetim paneli". Bölüm 2.
3. **Giriş bağlantısı adresi:** Supabase → Authentication → URL Configuration → Site URL ve Redirect URLs'e yayın adresini ekle. Bölüm 3 (bu yapılmazsa e-posta linki çalışmaz).
4. **Google girişi (isteğe bağlı):** `supabase/README.md` bölüm 4; sonra `public/js/config.js` → `GOOGLE_LOGIN_ENABLED = true`.
5. **WhatsApp numarası, e-posta, veri sorumlusu adı:** `public/js/config.js` içindeki `YER_TUTUCU` değerleri. İşletme WhatsApp numaralarını panelden girersiniz.
6. **Paket adı:** `com.semihamzfba.turistrehber` olarak değiştirildi (kesin).
7. **Taksi tarifesi:** resmî tarife değerlerini `public/data/taxi.json`'a girmek (doğrulanmış rakamı siz verin).
8. **Fotoğrafları gözle kontrol:** otomatik seçildi; 8'i genel Pixabay görseli (DOGRULANACAK.md). Yanlışsa dosyayı silin → yer tutucu çıkar.
9. Play/App Store hesapları, keystore + 4 Secret, iOS Apple hesabı ve Secret'ları, 12 test kullanıcısı (önceki "BENDEN BEKLENEN" maddeleri aşağıda aynen duruyor). Mağaza "Veri güvenliği" cevapları üyelik nedeniyle güncellendi (`store/veri-guvenligi.md`).
10. Gizlilik/şartlar için avukat gözden geçirmesi; Supabase proje bölgesi politikaya eklenmeli.

- **Tarih:** 2026-12-09
- **Şu an yapılan:** Faz 10 (fotoğraf indirme sürüyor) ve Faz 11 kodu bitti; Faz 12 son kontrol sırada
- **Yayın linki:** https://semihamzfba-code.github.io/turist-rehber/ (son birleşen: Faz 9)

## Aldığım kararlar
- **Yer değerlendirmeleri (kullanıcı isteği, 2026-12-09):** yalnızca üyeler 1–5 yıldız verir, yorum isteğe bağlı ve admin onayından sonra isimsiz görünür; ortalama ≥3 oyda gösterilir. SQL: `supabase/geri_bildirim.sql` (sizin çalıştırmanız gerekir). Anlaşmalı restoran/turlarda puan/yorum yine yok. Hiçbir puan uydurulmadı; veri yokken bölüm gizli.
- **Ad:** "Türkiye Cep Rehberi", `public/js/config.js` → `APP_NAME`; `npm run sync:name` manifest, index.html, Capacitor, Android/iOS adı ve mağaza başlıklarını eşitler. Paket adı (`com.semihamzfba.turistrehber`) değişmedi.
- **Fotoğraflar:** önce Wikimedia Commons (CC lisanslı, yazar `KAYNAKLAR.md`'de), bulunamazsa Pixabay. Otomatik seçim olduğu için yanlış eşleşme olabilir (DOGRULANACAK.md). Her görselin 800 px ve 420 px (kart) WebP sürümü var; fotoğrafı olmayan yerde yer tutucu çıkar. Fotoğraflar çevrimdışı ön yüklemeye alınmaz (yalnızca görüldükçe önbelleğe girer).
- **Kart özetleri:** `ozet` alanı (≤110 karakter) elle yazıldı; `check:data` uzunluğu ve 4 dili doğrular.
- **Alt menü:** 6 sekme (Ana sayfa, Yerler, Harita, Restoran, Turlar, Daha fazla). "Rotalar" Ana sayfa bölümüne ve "Daha fazla" listesine taşındı.
- **Taksi ücreti:** doğrulanmış tarife verisi olmadığından fiyat uydurmadım; `public/data/taxi.json` boş, ekran rakamları kullanıcıdan alıp (mesafe × km ücreti + açılış) hesaplıyor ve resmî tarifeyi aramaya yönlendiriyor. Tarife girilince hazır gelir.
- **Üyelik altyapısı:** supabase-js yerine küçük bir `fetch` istemcisi (`lib/supa.js`); yalnızca herkese açık publishable anahtar kodda. Tablolar yokken uygulama 404'ü 2 saat hatırlayıp tekrar sormaz, önerilenler son kaydedilen listeden gösterilir.
- **İndirim kodu:** QR görseli yerine kısa kod (TCR-XXXXXX); admin panelinde kod doğrulanıp "kullanıldı" işaretlenir.
- **Yönetim paneli** yalnızca Türkçe (site sahibi kullanıyor); uygulamanın geri kalanı 4 dilli.
- **Google girişi** `GOOGLE_LOGIN_ENABLED=false` ile gizli; `supabase/README.md` adımlarından sonra true yapılacak.
- **Faz 10 ve 11 tek PR'da** birleştirildi (aynı dalda iç içe geliştirildi).

## Faz özeti
- Faz 9: Lighthouse düzeltmeleri (başlık sırası, geç yüklenen Leaflet CSS/kitaplıkları, tek şehirlik yer detayı, CSS harita işaretçileri), `check-translations.mjs` (npm test içinde), `check-links.mjs` (kırık link/görsel/kurulabilirlik; CI'da yalnız İngilizce). Mekan fotoğrafı yok, dış bağlantılar elle kontrol edilmeli (`DOGRULANACAK.md`).
- Faz 8: çok şehirli veri yapısı (`cities.json`, `data.js` şehir seçimi, ortak `shared` dosyaları, anasayfada şehir seçici, mekan kimlikleri tüm şehirlerde tekil); 6 yeni şehir toplam 55 mekan/18 rota. Yerelde `build`, `test`, mobil test (572 ekran, her şehir için ayrı geçiş) ve çevrimdışı harita testi geçti. Antalya dışı şehirlerde harita OSM raster; PR #8 ile main'e birleşti, canlıda.
- Faz 1 (PR #1): temel uygulama. Faz 2 (PR #2): 24 mekan, 9 rota, mevsim/kültür/güvenlik. Faz 3 (PR #3): döviz, bahşiş, acil durum, ulaşım, eczane.
- Faz 7: `ios/` Capacitor projesi, ikon/açılış ekranı, konum izni metni, `ios.yml` (imzasız simülatör derlemesi), `ios-release.yml` (hesap gerekli, denenmedi), `IOS.md`.
- Faz 6: Android projesi (`android/`), `.github/workflows/android.yml` (imzalı .aab, yalnızca GitHub Secrets), ikon/açılış ekranı, `store/` (4 dil metin, 20 ekran görüntüsü, 4 öne çıkan grafik, Veri güvenliği taslağı, test davetleri), `ANDROID.md`.
- Faz 5: sponsorlu mekan (`one_cikan` + bitiş tarihi), işletme formu (WhatsApp'a hazır mesaj), ortaklık linki alanı, premium yer tutucusu, gizlilik/şartlar/iletişim (4 dil). Veriler boş, hiçbir şey uydurulmadı; ayrıntı `docs/SPONSOR_VE_ORTAKLIK.md`.
- Faz 4: arama, favori/Benim rotam, konum izni olmadan çalışan "Yakınımdakiler"; kendi barındırdığımız Antalya PMTiles haritası (internetsizde Cache Storage'dan okunur, lisans/atıf `LISANSLAR.md` ve uygulamada); karanlık mod, 3 yazı boyutu, ekran okuyucu denetimi (`#/settings`).

## BENDEN BEKLENEN
- **Uygulama/mağaza adı kararı:** Uygulama artık birden çok şehri kapsıyor ama adı hâlâ "Antalya Guide / Antalya Rehberi" (Play/App Store metinleri de buna göre). Daha genel bir ad isterseniz söyleyin; `app.name`, `capacitor.config.json` ve `store/` güncellenir. Paket adını yayından önce değiştirmek kolay, sonra zor.
- **iOS simülatör derlemesi sonucu yok:** PR #7'deki macOS kontrolü kuyrukta beklediği için iptal oldu. `ios.yml`'yi GitHub → Actions'tan elle çalıştırıp sonucu bildirirseniz hatayı düzeltirim.
- **iOS için Apple Developer hesabı** (yıllık ücret), sertifika + provisioning profile ve 4 GitHub Secret (`IOS_CERTIFICATE_BASE64`, `IOS_CERTIFICATE_PASSWORD`, `IOS_PROVISIONING_PROFILE_BASE64`, `APPLE_TEAM_ID`). Ayrıntı `IOS.md`. Hesap olmadan iOS tarafında yalnızca imzasız simülatör derlemesi çalışır.
- **Google Play geliştirici hesabı** (tek seferlik ücret) ve uygulamanın Play Console'da oluşturulması — hesap/para gerektirdiği için ben yapamam.
- **Gerçek paket adı:** şimdilik `com.semihamzfba.turistrehber` (kesinleşti).
- **İmza anahtarı (keystore) ve 4 GitHub Secret:** `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Telefondan adım adım anlatım `ANDROID.md`'de (Termux + GitHub tarayıcı). Anahtar/şifre sohbete yazılmamalı, depoya girmemeli.
- **12 test kullanıcısı / 14 gün:** davet metinleri `store/kapali-test-davet.md`; Gmail adreslerini toplayıp Play Console test listesine siz ekleyeceksiniz.
- **WhatsApp numarası, e-posta ve veri sorumlusu adı:** `public/js/config.js` içinde `YER_TUTUCU`. Gerçek değerleri verin (ya da dosyada kendiniz değiştirin); o zamana kadar gönder düğmesi gizli, iletişim sayfası "yakında" diyor.
- **Hukuki gözden geçirme:** Gizlilik politikası ve kullanım şartları şablon bilgisiyle yazıldı; yayına almadan önce avukata gösterin.
- `DOGRULANACAK.md` içindeki maddeler resmî kaynaklardan doğrulanmalı (giriş ücretleri, saatler, ulaşım hat numaraları, konsolosluk bilgisi). Hiçbir fiyat/saat/telefon uydurulmadı.
- İstenirse "bu fiyat makul mü" için sayısal TRY aralıkları: güncel ve doğrulanmış veriyle siz verirseniz `fairprice.json`'a eklerim.

## Bilinen sorunlar
- (Çözüldü 2026-12-09) Yerler listesi ve anasayfa kartlarında özetin ilk cümlesi "6. yüzyıl" gibi sıra sayılarında kesiliyordu (kartta yalnızca "6" görünüyordu); `firstSentence` yardımcısı + birim testi + mobil testte kart metni denetimi eklendi.
- Yerler ve rotalarda uygulamayla gelen fotoğraf yok (Faz 17); fotoğraflar admin panelinden yüklenir, o zamana kadar "Fotoğraf yakında" kartı görünür.
- Harita ekranı Lighthouse performansı 87–91 (vektör harita motoru); Eski Şehir'de üst üste binen işaretçiler erişilebilirlikte 96'ya düşürüyor.
- iOS simülatör derlemesi hiç doğrulanmadı (BENDEN BEKLENEN'e bakın).
- Kurşunlu Şelalesi ve Tünektepe için koordinat bilinmediğinden haritada işaretli değil.

## Ayrı uygulama: İngilizcem
- `ingilizce/` klasöründe; ilerlemesi `ingilizce/ILERLEME.md`. Yayın: https://semihamzfba-code.github.io/turist-rehber/ingilizce/ (`pages.yml` rehber derlendikten sonra alt klasöre kopyalar; Android/iOS paketlerine girmez).
