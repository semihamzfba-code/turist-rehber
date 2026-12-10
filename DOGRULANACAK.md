# DOĞRULANACAK BİLGİLER

Emin olunmayan her bilgi (fiyat, saat, telefon, ücret, kural, koordinat) buraya yazılır. Uygulamada bu bilgiler "yaklaşık / kontrol edin" notuyla görünür (mekan sayfalarında "Yerinde kontrol edin" rozeti; `entry.verified: false`).
Biçim: `- [ ] [alan] bilgi — neden belirsiz — nasıl doğrulanır`. Doğrulanınca `- [x]` yapın ve veri dosyasında `verified: true` + `verified_on` girin.

## Genel (tüm mekanlar)
- [ ] [koordinatlar] Tüm mekan koordinatları elle girildi, ~100 m hata payı olabilir — OSM / resmî kaynakla karşılaştırılmalı
- [ ] [giriş ücretleri] Hiçbir giriş ücreti yazılmadı (fiyat uydurmamak için); `fee` alanı yalnızca ücretsiz / ücretli / değişken bilgisini verir — Kültür ve Turizm Bakanlığı / Müze Kart / işletme sitelerinden alınmalı
- [ ] [çalışma saatleri ve kapalı günler] Hiçbir saat yazılmadı — resmî kaynaklardan alınmalı
- [ ] [telefon] Acil durum (112) dışında hiçbir telefon numarası yazılmadı
- [ ] [erişilebilirlik] Erişilebilirlik notları genel gözlemdir; asansör/rampa gibi kesin bilgiler doğrulanmadı

## Mekanlara özel
- [ ] [Antalya Müzesi] Giriş ücreti, kapalı gün, asansör/rampa durumu, Müze Kart geçerliliği
- [ ] [Perge] Giriş ücreti, saatler, Müze Kart geçerliliği, toplu taşıma hattı numaraları
- [ ] [Aspendos] Giriş ücreti, saatler, Müze Kart geçerliliği, toplu taşıma bağlantısı (Serik aktarması), gösteri/konser dönemleri
- [ ] [Yukarı Düden] Giriş ücreti alınıp alınmadığı ve miktarı, otobüs hat numarası
- [ ] [Hıdırlık Kulesi] İçeri girilip girilemediği, saatleri
- [ ] [Yivli Minare] Cami bölümünün ziyaret saatleri ve içeri girme koşulları
- [ ] [Konyaaltı] Şezlong/şemsiye ücretleri; Mavi Bayrak durumu (yazılmadı)
- [ ] [nostaljik tramvay] Müze – Kaleiçi hattının güncel güzergâhı ve işleyişi (mekan metinlerinde "güncel hatları kontrol edin" denildi)
- [ ] [Havalimanı] AYT'nin şehir merkezine ~10–15 km mesafesi yaklaşık; ayrıntılı ulaşım Faz 3'te yazılacak

## Faz 2 mekanları (2026-12 yazımı)
- [ ] [koordinatlar] Faz 2'deki tüm yeni mekanların koordinatı `coords_approx: true` (±1 km olabilir; uygulamada "haritadaki konum yaklaşıktır" uyarısı var)
- [ ] [Kurşunlu Şelalesi] Koordinat bilinmiyor → `coords: null` (haritada işaretlenmedi); giriş ücreti, saatler
- [ ] [Tünektepe Teleferik] Alt istasyon koordinatı bilinmiyor → `coords: null`; bilet fiyatı, çalışma saatleri, rüzgâr/hava kapanmaları, erişilebilirlik
- [ ] [Aşağı Düden] Park/tekne ücreti, parkın tam konumu
- [ ] [Manavgat Şelalesi] Mesafe (~70 km), ücret, toplu taşıma bağlantısı
- [ ] [Side] Mesafe (~65 km), antik alan/müze biletleri ve saatleri, otobüs/minibüs güzergâhı
- [ ] [Termessos] Mesafe (~30 km), giriş ücreti (milli park + ören yeri), saatler
- [ ] [Phaselis] Mesafe (~55 km), giriş ücreti, saatler, ulaşım
- [ ] [Olimpos/Yanartaş] Mesafe (~80 km), Olimpos ve Yanartaş giriş ücretleri/saatleri, ulaşım
- [ ] [Myra/Demre] Mesafe (~140 km), antik alan ve Aziz Nikolaos Kilisesi biletleri/saatleri
- [ ] [Kekova] Tekne turu fiyatları, Demre–Üçağız minibüs hattı, mesafe (~20 km Demre'den)
- [ ] [Köprülü Kanyon] Mesafe (~90 km), milli park ücreti, rafting sezonu, ulaşım
- [ ] [Lara] Halk plajı bölümleri ve ücretleri, otobüs hattı
- [ ] [Kemer] Mesafe (~40 km), Tahtalı teleferiği fiyat/saat, minibüs sıklığı
- [ ] [Kaş] Mesafe (~165 km), müze/tekne/dalış ücretleri
- [ ] [Kaputaş] Merdiven/otopark/şezlong ücretleri, yol kenarında minibüs duruşu uygulaması

## Mevsim rehberi
- [ ] [sıcaklık ve deniz sıcaklığı] `season.json` değerleri (gündüz sıcaklığı, deniz sıcaklığı aralıkları) genel iklim bilgisinden yazıldı, resmî ölçüm değil — MGM (Meteoroloji) iklim normalleri ve deniz sıcaklığı kaynaklarıyla karşılaştırılmalı
- [ ] [kalabalık düzeyleri] Düşük/orta/yüksek sınıflaması genel gözlem — turizm istatistikleriyle teyit edilmeli
- [ ] [kar] "Yakın dağlara kar yağabilir" ifadesi genel — doğrulanmalı

## Kültür ve güvenlik metinleri
- [ ] [Ramazan/Bayram] Tarihler yazılmadı (her yıl ~10–11 gün öne kayar); resmî takvimden güncel yıl için eklenebilir
- [ ] [üstsüz güneşlenme] "Genellikle kabul görmez" ifadesi — yerel düzenleme/belediye plaj kuralları teyit edilmeli
- [ ] [Atatürk/bayrak hukuku] "Suç olabilir" ifadesi genel bilgi — hukuki kaynakla (5816 sayılı Kanun, TCK) teyit edilmeli
- [ ] [plaj bayrakları] Yeşil/sarı/kırmızı anlamları genel uygulama; yerel cankurtaran uygulaması farklı olabilir
- [ ] [dolandırıcılık maddeleri] Bar faturası vb. örnekler genel turist tuzağı bilgisi; resmî uyarılar (ör. turizm polisi/konsolosluk) ile doğrulanmalı
- [ ] [TÜRSAB] Acentelerin "kayıtlı" olması önerisi; kayıt sorgulama yöntemi eklenecekse resmî kaynaktan alınmalı
- [ ] [taksi] "Taksimetre, lütfen" kalıbı ve ücret kuralları belediye tarifesiyle teyit edilmeli
- [ ] [orman yangını / yasaklar] Yerel orman yasakları ve uyarı kanalları resmî kaynaktan eklenebilir

## Faz 3 – pratik araçlar
- [ ] [döviz kuru servisi] open.er-api.com (ücretsiz katman, anahtarsız) kullanılıyor; kullanım şartları (atıf bağlantısı uygulamada var) ve süreklilik teyit edilmeli. Cihaz bu siteye doğrudan istek atar (IP adresi görünür) — gizlilik politikasına (Faz 5) yazılacak
- [ ] [bahşiş oranları] Restoran %5–10, taksi yuvarlama, otel/hamam/rehber bahşişi genel görgü bilgisi; resmî kural değil
- [ ] [makul fiyat] Sayısal fiyat aralığı YAZILMADI (enflasyon nedeniyle güncel resmî/doğrulanmış veri yok); yalnızca kontrol yöntemleri var. İstenirse doğrulanmış güncel fiyatlarla `fairprice.json` genişletilebilir
- [ ] [acil durum] 112 doğru; turizm polisi birimlerinin yeri/telefonu YAZILMADI; "hastane" aramaları `geo:` ve OSM aramasıyla yapılıyor, hastane adı/adres yazılmadı
- [ ] [konsolosluk] Hiçbir ülkenin konsolosluk/büyükelçilik bilgisi yazılmadı (ülkeye göre değişir ve güncellenir) — kullanıcıya kendi dışişleri sayfasına bakması söyleniyor. İstenirse DE/RU/TR/UK vb. için resmî sayfalardan eklenebilir
- [ ] [kayıp eşya] Adımlar genel tavsiye; belediye ulaşım şirketi / havalimanı kayıp eşya birimi iletişimi YAZILMADI
- [ ] [havalimanı ulaşımı] 600 (otogar) ve 800 (Lara/Konyaaltı) otobüs hatları web kaynaklarına göre; kaynaklar fiyat/saat konusunda çelişkili olduğundan fiyat ve saat YAZILMADI. Tramvayın havalimanına gidip gitmediği teyit edilmedi (metinde belirtilmedi)
- [ ] [AntalyaKart] "Kartla ödeme tek biletten ucuz", "bazı sistemlerde birden çok kişi kullanabilir", "temassız banka kartı" bilgileri genel; resmî siteyle teyit edilmeli
- [ ] [tramvay hatları] Modern hat + nostaljik tramvay tarifi genel; hat adları/güzergâh YAZILMADI
- [ ] [taksi uygulaması] BiTaksi'nin Antalya'da çalıştığı teyit edilmedi; metin "uygulama mağazasından kontrol edin" diyor
- [ ] [nöbetçi eczane] Resmî kaynak olarak https://www.antalyaeo.org.tr/nobetci-eczaneler bağlantısı veriliyor (site erişilebilir ve "Antalya Eczacı Odası" başlıklı; sayfa içeriği/URL yapısı teyit edilmeli)
- [ ] [dolmuş] "İnecek var / Müsait bir yerde" kalıpları yaygın kullanım; yerel alışkanlığa göre doğrulanmalı

## Pratik bilgi
- [ ] [musluk suyu] "Şişe/filtre su önerilir" ifadesi genel tavsiyedir; resmî kaynakla doğrulanmalı
- [ ] [vize/giriş] Kurallar uyruğa göre değişir; resmî e-vize sitesine yönlendirme linki eklenecek
- [ ] [saat dilimi] UTC+3 tüm yıl (yaz saati yok) — kural değişirse güncellenmeli

## Yemek
- [ ] [alerjenler] Alerjen listeleri genel tariflere göre yazıldı, garanti değildir; uygulamada uyarı var

## Yemek ve içecek (yenilenen bölüm, 34 kayıt)
- [ ] [alerjenler] Alerjen listeleri genel tariflere göre yazıldı, garanti değildir; uygulamada uyarı var. Gülüklü çorba, Nevşehir tava, ağpakla, testi kebabı, kuru fasulye ve İzmir köftesi için alerjen listesi boş bırakıldı (tarif değişken; gluten/süt/yumurta içerebilir) — restoranda sorulmalı.
- [ ] [helal etiketi] "Helal" etiketi yalnızca et ve alkol içermeyen kayıtlara (çay, ayran, salep, limonata, mandalina, karadut şerbeti, sübye) konuldu; etli yemeklerde kesim/helal sertifikası bilinmediği için etiket yok.
- [ ] [Badem kahvesi] Alanya badem kahvesinin hazırlanışı (sıcak/soğuk, süt/şeker, çekirdek kavurma) doğrulanmadı; metin genel yazıldı ("bademle hazırlanır, hazırlanış yere göre değişir"). Yöresel kaynaktan teyit edilmeli.
- [ ] [Coğrafi işaretler] Antalya piyazı, Alanya gülüklü çorbası, Alanya fıstıklı limonatası, Bodrum çökertme kebabı ve Bodrum mandalinasının coğrafi işaretli olduğu bilgisi komut metninden alındı; Türk Patent ve Marka Kurumu coğrafi işaret kayıtlarından (tescil no/tarih) teyit edilmeli.
- [ ] [TasteAtlas] Çökertme kebabının TasteAtlas "Dünyanın En İyi 100 Yemeği" listesinde yer aldığı bilgisi komuttan alındı; liste yılı ve sırası bilinmiyor, metinde yıl/sıra yazılmadı. Kaynaktan teyit edilmeli.
- [ ] [Acı ot (sarmaşık)] Bodrum "acı ot kavurması" için komutta "(sarmaşık)" yazıyordu; sarmaşığın başka bir ot olabileceği için ad "Acı Ot Kavurması" bırakıldı, otun botanik adı yazılmadı. Yerel kaynaktan hangi otun kullanıldığı doğrulanmalı. Yumurtalı olduğu "genellikle" diye yazıldı.
- [ ] [Bodrum ahtapot pilavı] Bodrum'a özgü olduğu doğrulanmadığı için genel Ege lezzeti olarak anlatıldı.
- [ ] [Kabak çiçeği dolması] "Genellikle pirinçli, zeytinyağlı, soğuk" tarif genel bilgidir; etli yapan yerler olduğu belirtildi, vejetaryen etiketi bu yüzden "içini sorun" uyarısıyla birlikte. Teyit edilmeli.
- [ ] [İzmir söğüş] Etin cinsi (dana/kuzu), servis (dürüm/tabak) ve garnitür yerelden doğrulanmalı; metin genel yazıldı.
- [ ] [İzmir usulü kokoreç] İzmir usulünün İstanbul'dakinden farkı doğrulanamadı; "baharat ve servis satıcıya göre değişir" diye genel yazıldı.
- [ ] [Sübye] Kavun çekirdeğinden yapıldığı dışında hazırlanış (şekerli mi, süt gibi mi, nerede satıldığı) doğrulanmadı; metin genel.
- [ ] [İzmir gevreği] Susamlı, halka biçimli, simide benzer ama sert ve gevrek diye yazıldı; yöresel tarif/ekleme (peynir, çay) doğrulanmadı.
- [ ] [Boyoz] Sefarad Yahudi topluluğuyla ilişkilendirildiği bilgisi genel kültür bilgisidir; kaynakla teyit edilmeli. Kahvaltıda haşlanmış yumurtayla yenmesi geleneksel diye yazıldı.
- [ ] [Hünkâr beğendi] İçindekiler (tereyağı, süt, peynir; geleneksel olarak kuzu) genel tarife göre yazıldı; yerel tarif farklı olabilir. Salep ve boza için içerik/alkol bilgisi de genel: bozanın "çok az alkol içerebileceği", salepin orkide kökünden yapıldığı yazıldı, bugün hazır karışım kullanan yerler olabilir.
- [ ] [Üzüm şırası] Mevsim ve tazelik bilgisi genel; taze/fermente olup olmadığı satıcıya sorulmalı. Bodrum mandalinasının hasat mevsimi (sonbahar-kış) yaklaşık.
- [ ] [Yemek ve içecek fotoğrafları] Yeni yemek/içeceklerde uygulamayla gelen fotoğraf yoktur ("Fotoğraf yakında" kartı). Fotoğrafları admin panelinden (İçerik ve fotoğraf → şehir → Yemekler/İçecekler) yükleyin; kaynak ve izin durumunu girin.
- [ ] [Çeviriler] 34 kaydın pl, uk, ar, nl çevirileri (diğerleri gibi) tarafımdan yazıldı; anadili konuşan biri tarafından gözden geçirilmeli.

## Sözlük
- [ ] [okunuşlar] EN/DE/RU okunuş yazımları el yazımı yaklaşımdır; anadili Türkçe olan biri tarafından gözden geçirilmeli

## Faz 4 – harita ve görünüm
- [ ] [harita dosyası] `antalya.pmtiles` 20261208 Protomaps yapısından alındı; OSM verisi zamanla eskir — yenilemek için `tools/extract_pmtiles.py` yeniden çalıştırılmalı. Ekranda "Harita verisi © OpenStreetMap katkıda bulunanlar" yazıyor
- [ ] [Range desteği] Harita dosyası HTTP Range istekleriyle okunuyor; GitHub Pages bunu destekliyor (canlıda 206 yanıtı teyit edildi 2026-12-09). Desteklenmeyen bir barındırıcıda "Haritayı çevrimdışı kaydet" ile bütün dosya indirilir
- [ ] [harita etiketleri] Etiketler tarayıcı yazı tipiyle çizilir (internetten yazı tipi indirilmez); Kiril/Latin dışı etiketlerin düşük sistem yazı tiplerinde görünümü gerçek cihazda denenmeli
- [ ] [ekran okuyucu] Otomatik denetim (isim/etiket/h1/dil) geçiyor; TalkBack/VoiceOver ile gerçek cihaz denemesi yapılmadı

## Faz 5 – ticari altyapı ve hukuk
- [ ] [gizlilik politikası / şartlar] KVKK + GDPR metinleri genel şablon bilgisiyle yazıldı; bir avukat tarafından gözden geçirilmeli (özellikle veri sorumlusu bilgisi, VERBİS yükümlülüğü olup olmadığı, yetkili mahkeme)
- [ ] [veri sorumlusu ve e-posta] `public/js/config.js` içinde `YER_TUTUCU`; gerçek ad ve e-posta yazılmalı
- [ ] [GitHub Pages günlükleri] Barındırıcının (GitHub) IP adresini günlüğe yazdığı metinde belirtildi; GitHub'ın güncel şartlarıyla uyumu kontrol edilmeli
- [ ] [open.er-api.com] Kullanıcının IP adresini gördüğü politikada yazıyor (Faz 3 maddesiyle bağlantılı)
- [ ] [sponsorlu etiket] Reklam/sponsor işaretleme gereklilikleri (Türkiye Reklam Kurulu, AB tüketici kuralları) ilk gerçek sponsordan önce kontrol edilmeli
- [ ] [affiliate] Ortaklık programlarının şartları (etiketleme, komisyon beyanı) program seçilince kontrol edilmeli

## Faz 6 – Android
- [ ] [Veri güvenliği cevabı] "Veri toplanmıyor" cevabı (IP adresinin döviz sorgusunda sunucuya ulaşması dahil) Play'in güncel tanımıyla teyit edilmeli; ayrıntı `store/veri-guvenligi.md`
- [ ] [CI derlemesi] İmzalı/imzasız .aab yerelde (Android SDK 36, Gradle 8.14, JDK 21) derlendi ve imza doğrulandı; GitHub Actions üzerindeki ilk çalıştırma sonucu ILERLEME.md'de izlenmeli
- [ ] [gerçek cihaz] Android uygulaması (WebView) gerçek telefonda denenmedi: konum izni istemi, harita (pakete gömülü), dış bağlantıların açılması, geri tuşu
- [ ] [mağaza metinleri] Özellik listesi uygulamayla eşleşiyor (yayından önce yeniden kontrol); DE/RU/TR metinleri anadili konuşan biri tarafından okunmalı
- [ ] [ekran görüntüleri] Play ekran görüntüleri tarayıcıda 360×640 @3x üretildi (gerçek cihaz görüntüsü değil); gerekirse gerçek telefonla yenilenebilir
- [ ] [Play politikaları] Yeni kişisel hesaplar için "12 test kullanıcısı / 14 gün" koşulu Play'in güncel kurallarıyla teyit edilmeli

## Faz 7 – iOS
- [ ] [simülatör derlemesi] `ios.yml` ilk PR çalıştırması (PR #7) macOS koşucusu kuyruğunda uzun süre beklediği ve PR birleşince iptal edildiği için sonuç YOK; iOS derlemesi henüz hiç doğrulanmadı. `ios.yml` elle (workflow_dispatch) çalıştırılıp sonucu buraya yazılmalı
- [ ] [ios-release.yml] Yazıldı ama hiç çalıştırılmadı; Apple hesabı/sertifika olunca denenmeli (küçük düzeltme gerekebilir)
- [ ] [gerçek cihaz] iOS uygulaması (WKWebView) denenmedi: konum izni, harita, dış bağlantılar
- [ ] [paket kimliği] `com.semihamzfba.turistrehber` kesinleşti; Apple'da gerçek kimlikle kayıt gerekir

## Faz 8 – yeni şehirler
- [ ] [koordinatlar] İstanbul, Kapadokya, Bodrum ve İzmir/Efes mekan koordinatları yaklaşık değerlerdir (`coords_approx: true`); haritada "yaklaşık" olarak gösterilir. Yayından önce resmî/haritacılık kaynaklarıyla teyit edilmeli
- [ ] [giriş ücretleri ve saatler] Yeni şehirlerdeki hiçbir mekan için ücret veya çalışma saati yazılmadı; hepsi `verified:false` ve uygulamada "kontrol edin" notuyla gösterilir (örn. Ayasofya, Topkapı, Efes, Göreme Açık Hava Müzesi, Bodrum Kalesi)
- [ ] [iklim aralıkları] Şehir başına aylık sıcaklık/deniz aralıkları genel iklim bilgisine dayanan kaba aralıklardır; resmî iklim verisiyle (MGM) karşılaştırılmalı. Kapadokya iç bölge olduğu için deniz sıcaklığı yok (`–`)
- [ ] [ulaşım bilgisi] Havalimanı mesafeleri, süreler ve hat türleri (İstanbul metro/vapur, İzmir banliyö/metro, dolmuş hatları) yaklaşık verilmiştir; sefer saatleri ve ücretler yazılmadı, güncel kaynaktan kontrol edilmeli
- [ ] [İstanbul / Kapadokya / Bodrum özel konular] Kapadokya balon uçuşu ve tekne turları için "lisanslı işletmeci, sigorta, hava durumu" uyarıları genel tavsiyedir; işletmeci/fiyat önerisi yapılmadı. Mevzuat ve güvenlik kayıtları kontrol edilmeli
- [ ] [dinî / anıt yerler] Meryem Ana Evi'nin tarihsel kanıtı tartışmalıdır (metinde belirtildi); Kayaköy mübadele anlatımı ve diğer tarih ifadeleri tarihçi/kaynak ile gözden geçirilmeli
- [ ] [paylaşılan içerik] Yeni şehirler `phrases` ve `tipping` dosyalarını Antalya'dan paylaşır (`cities.json` → `shared`); şehre özgü bahşiş/pazarlık alışkanlıklarında fark varsa ayrı dosya yazılmalı
- [ ] [kültür/güvenlik/pratik kartları] Yeni şehirlerde genel Türkiye kartları Antalya ile ortaktır, üzerine şehre özgü kartlar eklendi; acil durum ve "adil fiyat" dosyaları şablondan üretildi, gerçek telefon/fiyat yok (yalnızca 112/155/110 gibi ulusal numaralar)
- [ ] [harita] Antalya dışındaki şehirlerde çevrimdışı vektör harita yok; OSM raster karoları kullanılıyor ve ekranda not gösteriliyor. İnternetsiz kullanım için şehir başına PMTiles üretimi gerekir (dosya boyutu/lisans değerlendirilmeli)
- [ ] [uygulama adı] Uygulama adı hâlâ "Antalya Guide/Antalya Rehberi"; çok şehirli yapıya geçildiği için mağaza adı ve paket adı kararı sahibine ait (ILERLEME.md → BENDEN BEKLENEN)

## Faz 9 – kalite kontrol
- [ ] [Lighthouse] Ölçümler yerel sunucuda, Lighthouse'un mobil simülasyonuyla (4x CPU yavaşlatma) yapıldı; canlı sitede (GitHub Pages sıkıştırması, gerçek ağ) yeniden ölçülmeli. Güncel Lighthouse sürümünde ayrı bir "PWA" kategorisi yok; kurulabilirlik `scripts/check-links.mjs` ile (manifest, 192/512/maskable simge, hizmet işçisi denetimi) kontrol edilir
- [ ] [harita ekranı performansı] Harita ekranı (vektör harita motoru yüzünden) performansta 87–91 aralığında dalgalanıyor, diğer ekranlar 98–100; erişilebilirlikte Eski Şehir'de üst üste binen işaretçiler "hedef boyutu" uyarısı veriyor (ekran 96). Mekanlar aynı ekranda liste olarak da bağlantılıdır
- [ ] [mekan fotoğrafı] Yerler ve rotalarda uygulamayla gelen fotoğraf yok (Faz 17); "Fotoğraf yakında" kartı görünür. Fotoğrafları admin panelinden yükleyin ("Fotoğraf yok" filtresi eksikleri listeler). Kendi çektiğiniz veya lisansı belli fotoğraflar eklenirse `alt` metniyle birlikte kullanılmalı
- [ ] [dış bağlantılar] Dış bağlantıların (OSM, resmî siteler) canlı olup olmadığı otomatik denetlenmez (testler ağsız çalışır); yayından önce elle tıklanıp kontrol edilmeli


## Faz 10–12 eklemeleri
- [ ] [kart özetleri ("ozet")] 79 yerin tek cümlelik özeti `summary` metninden kısaltılarak yazıldı; içerikte yeni bilgi yok ama tarihsel ifadeler ("6. yüzyıl", "Yedi Harika" vb.) kaynakla bir kez karşılaştırılmalı
- [ ] [taksi ücreti] `public/data/taxi.json` boş: açılış ücreti, km ücreti, minimum ücret ve tarife tarihi resmî tarifeden (belediye/ticaret odası) doğrulanıp şehir başına girilmeli. Girilene kadar ekran kullanıcıdan rakamları ister, "resmî tarifeyi kontrol edin" aramasına bağlanır
- [ ] [hava durumu] Open-Meteo tahmini yaklaşıktır; şehir merkezi koordinatı kullanılır (kıyı/dağ farkı yok). Deniz sıcaklığı her şehirde dönmeyebilir (iç bölge)
- [ ] [döviz] Kurlar open.er-api.com'dan, bilgi amaçlı
- [ ] [Supabase/üyelik] SQL çalıştırılmadan üyelik, önerilen restoran/tur ve yönetim paneli kapalı kalır. Çalıştırıldıktan sonra RLS politikaları (yalnızca aktif işletmeler herkese açık) test hesabıyla doğrulanmalı
- [ ] [işletme bilgileri] Panelden girilen telefon/WhatsApp/fiyat/saat bilgileri işletmeyle teyit edilmeli; uygulama fiyatı "…'dan başlayan, tarihli" olarak gösterir
- [ ] [hukuki] Gizlilik politikasının üyelik/Supabase bölümleri (GDPR/KVKK) avukat tarafından gözden geçirilmeli; Supabase veri bölgesi (proje bölgesi) politikaya yazılmadı — Dashboard → Project Settings'ten bakıp eklenmeli
- [ ] [genel Pixabay görselleri] Köprülü Kanyon, Tünektepe, Gül Vadisi, Gümüşlük, Kemeraltı ve Asansör için Wikimedia hız sınırına takıldığından Pixabay'den genel sorgu görseli kondu; mekânı tam göstermeyebilir — değiştirilmeli

## Faz 13b – Etkinlik takvimi (tarihleri doğrulanacak)
Uygulamaya hiçbir gerçek etkinlik elle yazılmadı; etkinlikleri siz admin panelinden (Etkinlikler → + Etkinlik ekle) girersiniz. Aşağıdakiler Antalya'nın düzenli etkinlikleridir; **tarihleri, mekânları ve bilet bilgileri her yıl resmî sayfadan doğrulanıp öyle girilmelidir** (ben tarih vermedim):
- Uluslararası Aspendos Opera ve Bale Festivali (Aspendos Antik Tiyatrosu) – tarihleri doğrulanacak
- Uluslararası Antalya Altın Portakal Film Festivali – tarihleri doğrulanacak
- Diğer yıllık festival, konser ve sergiler (Antalya Büyükşehir Belediyesi / Kültür ve Turizm Müdürlüğü takvimleri) – tarihleri doğrulanacak
- Veritabanındaki 2 kayıt "örnek"tir (pasif, 2099 tarihli): gerçek etkinlik değildir, silebilirsiniz.

## Faz 13b – Menü çevirisi ve otel
- Menü sözlüğünün (206 yemek, 182 kelime) alerjen, vejetaryen ve "domuz/alkol içermez" etiketleri **genel bilgidir**; restoranın tarifi farklı olabilir. Uygulamada "personele sorun" uyarısı var. Bir Türk mutfağı bilen kişi sözlüğü gözden geçirmeli (`tools/menu/*.txt`).
- Yeni dillerdeki (pl, uk, ar, nl) menü kelimeleri ve yemek türü açıklamaları anadil konuşuru tarafından kontrol edilmeli.
- Otel için adres arama OpenStreetMap Nominatim'e (ücretsiz, anahtarsız) yazılan metni gönderir; kullanım koşulu (düşük hacim, kullanıcı tetiklemeli) uygundur, ancak ürün büyürse kendi geocoder'ınız veya anlaşmalı bir hizmet gerekir. Gizlilik politikasına bu not eklenmeli (aşağıda eklendi).
- Taksi tahmini: resmî tarifeler `public/data/taxi.json` içinde boş; tarife girilene kadar uygulama yalnızca mesafeyi (kuş uçuşu × 1,3) gösterir, ücret uydurmaz.
- "Şu an ne yapsam?" kuralları (sıcakta şelale/müze, 17–20 gün batımı noktaları, sabah erken kalabalık yerler) genel planlama ipuçlarıdır; açılış günü/saati verisi doğrulanmadığı için "pazartesi kapalı" kuralı uygulanmadı.

## Faz 13b – Yeni diller (pl, uk, ar, nl)
- Lehçe, Ukraynaca, Arapça ve Felemenkçe çevirileri (arayüz ~530 metin, sözlük 23 ifade, 10 yemek, menü sözlüğü) tarafımdan yazıldı; **her dil için anadili konuşan biri tarafından gözden geçirilmeli** (özellikle Arapça cümle düzeni ve sağlık/acil durum ifadeleri). Şehir içeriği (yerler, rotalar, pratik bilgi, kültür, güvenlik, yemekler), sözlük okunuşları ve mağaza metinleri de bu dillerde tarafımdan yazıldı; okunuşlar yaklaşık yazımdır (özellikle Arapça harfli okunuş). Mağaza metinleri yayından önce anadili konuşan biri tarafından okunmalı.
- Uzun şehir içeriği (yer açıklamaları, rotalar, kültür, güvenlik, yasal metinler) bu dillerde **İngilizce** görünür; çevirisi ayrı bir iş.
- Arapça RTL: haritalar, telefon/koordinat ve Türkçe metinler soldan sağa kalır; gerçek cihazda göz kontrolü önerilir.

## Fotoğraf kaynakları ve izin durumu (Faz 14)
- Uygulamayla gelen fotoğraf kalmadı (yer/rota/yemek: 0; yalnızca 5 şehir kapağı). Panelden yüklediğiniz fotoğraflarda kaynak/lisans alanlarını doldurun; CC BY / CC BY-SA yazar adı uygulamada fotoğrafın altında görünür.
- "Yapay zekâ" kaynaklı fotoğraflarda uygulama otomatik "Temsili görsel" etiketi gösterir; yine de gerçek yerler için yanıltıcı olabilir, dikkatli kullanın.


## Alanya (Faz 18)
Alanya'daki tüm yer bilgileri tarafımdan yazıldı; giriş ücreti, saat, kapalı gün, telefon, adres ve fiyat **uydurulmadı** (uygulamada "kontrol edin"). Doğrulanması gerekenler:
- **Eklenmeyen yerler:** Ulaş Plajı ve Fuğla Plajı eklenmedi (kaynaklarda konumlarını doğrulayamadım; var olduğundan emin olmadığım yeri eklemedim). Konaklı, Mahmutlar ve Avsallar plajlarının koordinatı yaklaşık (OSM'deki yerleşim konumundan); gerçek plaj girişine göre düzeltilmeli. Tüm Alanya koordinatları `coords_approx` ile işaretli.
- **Giriş ücreti / saat / kapalı gün:** Alanya Kalesi, İç Kale, Kızılkule, Tersane, Tophane, Arkeoloji Müzesi, Atatürk Evi ve Müzesi, Alarahan, Alara Kalesi, Şarapsa Han, Syedra, Iotape, Laertes, Damlataş ve Dim mağaraları, Teleferik, Dim Çayı, Sapadere Kanyonu: hiçbirinin ücreti/saati yazılmadı; resmî kaynaktan (Kültür ve Turizm Müdürlüğü / işletmeci) doğrulanıp `entry` alanı güncellenmeli (`verified: true` + `verified_on`).
- **Müze/anıt durumu:** Tophane'nin bugün ziyarete açık olup olmadığı; Atatürk Evi'nin müze olarak açık olup olmadığı ve sergi içeriği; Kızılkule içindeki sergi; Tersane'nin ziyaret koşulları (dışarıdan görülür mü, içeri girilir mi).
- **Tarihî ifadeler:** Süleymaniye Camii ve Bedesten'in yapılış dönemi anlatımı; Kızılkule/Tersane yapım yılları (yalnızca genel "Selçuklu dönemi" ifadesi kullanıldı); Alara Kalesi'nin kullanım dönemleri.
- **Antik kentler:** Laertes'in tam konumu ve erişimi (yol/izin); Syedra ve Iotape'ye yol durumu ve ziyaret edilebilirlik; Iotape'de kazı/ziyaret düzeni.
- **Yaylalar ve doğa:** Alanya yaylalarından yalnızca Gökbel Yaylası örnek olarak yazıldı; Sipahili, Güzelbağ, Dereköy, Kuşyuvası vb. yaylaların varlığı/erişimi ayrı ayrı doğrulanmadı, eklenmedi. Sedir ormanı ve yürüyüş noktalarının yeri ve yol durumu yaklaşık. Sapadere Kanyonu'na yol durumu ve yürüyüş koşulu (mevsime göre değişir).
- **Plajlar:** Her plajın zemini (kum/çakıl), çocuklara uygunluğu, gölgelik/şezlong durumu ve ulaşımı genel bilgidir; **Mavi Bayrak bilgisi her yıl değişir, plaj için "güncel listeden kontrol edin" yazıldı, hiçbir plaja Mavi Bayrak iddiası eklenmedi.**
- **Aktiviteler:** Fiyat aralığı **verilmedi** (tarihli ve güvenilir kaynak bulunmadı); süre ve en iyi zaman genel tahmindir. Rafting için Alanya'dan gidilecek nehir (Köprülü Kanyon uzak; bölgedeki seçenekler) doğrulanmadı; yamaç paraşütü kalkış noktası, dalış noktaları, jeep safari güzergâhları ve su parkı işletmeci/konumu (işletme adı verilmedi, koordinat merkez civarı tahmini); gece hayatı bölgesinin sınırları; gün batımı noktaları.
- **Havalimanları ve ulaşım:** Gazipaşa-Alanya Havalimanı (yaklaşık 40 km, 40–50 dk) ve Antalya Havalimanı (yaklaşık 120–130 km, 2 saat) mesafe/süreleri yaklaşık; havalimanından otobüs/Havaş/transfer seçenekleri, şehirlerarası otobüs, dolmuş hatları ve ödeme yöntemi, taksi tarifesi doğrulanmadı.
- **Semt pazarları:** Hangi gün hangi semtte kurulduğu yazılmadı (günler doğrulanmadı).
- **Coğrafi işaret (tescil):** Alanya muzu, Alanya avokadosu, Alanya gülüklü çorbası ve Alanya fıstıklı limonatasının coğrafi işaret tescili talimat gereği "bilinir" diye yazıldı; Türk Patent ve Marka Kurumu kayıtlarından tescil numarası/tarihi/kapsamı doğrulanmalı. Badem kahvesi için tescil iddiası yok. Muzun "daha küçük ve aromalı" nitelemesi yerel anlatıma dayanır, doğrulanmalı.
- **Sağlık ve acil durum:** Alanya Eğitim ve Araştırma Hastanesi'nin adres/telefonu **verilmedi** (resmî kaynaktan doğrulanmadı; yalnızca "Yol tarifi" araması). Sahil Güvenlik numarası (158) ve turizm polisi/jandarma bilgisi; nöbetçi eczane için doğru Alanya eczacı odası sayfası (şimdilik Antalya Eczacı Odası bağlantısı, "kontrol edin"); Avrupa Sağlık Kartı (EHIC) ve ikili anlaşmalar ifadesi (Türkiye'de geçerli değil denildi; ülkeye göre değişebilir); özel hastanede ödeme/sigorta ve reçete kuralları genel bilgi; Damlataş Mağarası için sağlık etkisi iddiası **yapılmadı**.
- **Sağlık kuruluşları:** Özel hastane/klinik/eczane isimleri bilerek yazılmadı; Yönetim → Sağlık ekranından sizin eklemeniz bekleniyor (ad, telefon, WhatsApp, konuşulan diller, 7/24, konum).
- **Alanya tanıtımı:** Antalya merkezine yaklaşık 120 km ve en iyi aylar (Mayıs–Haziran, Eylül–Ekim) tahmindir; iklim değerleri Antalya sezon verisinden alınan aralıklara benzer yaklaşık değerlerdir.
- **Çeviriler:** Alanya'nın pl/uk/ar/nl metinleri tarafımdan yazıldı; anadili konuşanca gözden geçirilmeli.
