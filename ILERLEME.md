# İLERLEME

- **Tarih:** 2026-12-09
- **Son biten madde:** Faz 8 içeriği tamam – çok şehirli yapı + İstanbul, Kapadokya, Bodrum, Fethiye/Ölüdeniz, İzmir/Efes, Pamukkale (her biri: mekan, rota, yemek, mevsim, kültür, güvenlik, pratik, ulaşım, acil durum, adil fiyat)
- **Şu an yapılan:** Faz 8 sonu – commit, PR, birleştirme
- **Sıradaki adım:** Faz 9 – kalite kontrol (Lighthouse, kırık link/görsel/çeviri taraması)
- **Yayın linki:** https://semihamzfba-code.github.io/turist-rehber/ (canlı; son birleşen: Faz 6, PR #6)

## Faz özeti
- Faz 8: çok şehirli veri yapısı (`cities.json`, `data.js` şehir seçimi, ortak `shared` dosyaları, anasayfada şehir seçici, mekan kimlikleri tüm şehirlerde tekil); 6 yeni şehir toplam 55 mekan/18 rota. Yerelde `build`, `test`, mobil test (572 ekran, her şehir için ayrı geçiş) ve çevrimdışı harita testi geçti. Antalya dışı şehirlerde harita OSM raster; yayın linki PR birleşince yazılacak.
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
- **Gerçek paket adı:** şimdilik `com.YERTUTUCU.turistrehber` (yer tutucu). İlk yüklemeden önce karar verin; değişiklik adımları `ANDROID.md` başında. Bana adı yazarsanız ben değiştiririm.
- **İmza anahtarı (keystore) ve 4 GitHub Secret:** `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Telefondan adım adım anlatım `ANDROID.md`'de (Termux + GitHub tarayıcı). Anahtar/şifre sohbete yazılmamalı, depoya girmemeli.
- **12 test kullanıcısı / 14 gün:** davet metinleri `store/kapali-test-davet.md`; Gmail adreslerini toplayıp Play Console test listesine siz ekleyeceksiniz.
- **WhatsApp numarası, e-posta ve veri sorumlusu adı:** `public/js/config.js` içinde `YER_TUTUCU`. Gerçek değerleri verin (ya da dosyada kendiniz değiştirin); o zamana kadar gönder düğmesi gizli, iletişim sayfası "yakında" diyor.
- **Hukuki gözden geçirme:** Gizlilik politikası ve kullanım şartları şablon bilgisiyle yazıldı; yayına almadan önce avukata gösterin.
- `DOGRULANACAK.md` içindeki maddeler resmî kaynaklardan doğrulanmalı (giriş ücretleri, saatler, ulaşım hat numaraları, konsolosluk bilgisi). Hiçbir fiyat/saat/telefon uydurulmadı.
- İstenirse "bu fiyat makul mü" için sayısal TRY aralıkları: güncel ve doğrulanmış veriyle siz verirseniz `fairprice.json`'a eklerim.

## Bilinen sorunlar
- Mekan fotoğrafı yok (telifsiz/kendi görsellerimiz olmadığı için); Faz 9 taramasında ele alınacak.
- Kurşunlu Şelalesi ve Tünektepe için koordinat bilinmediğinden haritada işaretli değil.
