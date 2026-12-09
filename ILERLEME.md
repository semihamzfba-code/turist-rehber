# İLERLEME

- **Tarih:** 2026-12-09
- **Son biten madde:** Faz 9 ölçümleri tamam – Lighthouse (mobil, yerel): ana ekranlar performans 98–100, erişilebilirlik 100, en iyi uygulamalar 100, SEO 100; harita ekranı performans 87–91, erişilebilirlik 96. Kırık link/görsel/PWA taraması (1596 ekran, 4 dil × 7 şehir) ve çeviri taraması temiz
- **Şu an yapılan:** Hiçbiri – Faz 1–9 tamam
- **Sıradaki adım:** Tüm fazlar bitti; "BENDEN BEKLENEN" maddeleri (hesaplar, anahtarlar, gerçek bilgiler) sizde
- **Yayın linki:** https://semihamzfba-code.github.io/turist-rehber/ (canlı; son birleşen: Faz 9, PR #9)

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
- **Gerçek paket adı:** şimdilik `com.YERTUTUCU.turistrehber` (yer tutucu). İlk yüklemeden önce karar verin; değişiklik adımları `ANDROID.md` başında. Bana adı yazarsanız ben değiştiririm.
- **İmza anahtarı (keystore) ve 4 GitHub Secret:** `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Telefondan adım adım anlatım `ANDROID.md`'de (Termux + GitHub tarayıcı). Anahtar/şifre sohbete yazılmamalı, depoya girmemeli.
- **12 test kullanıcısı / 14 gün:** davet metinleri `store/kapali-test-davet.md`; Gmail adreslerini toplayıp Play Console test listesine siz ekleyeceksiniz.
- **WhatsApp numarası, e-posta ve veri sorumlusu adı:** `public/js/config.js` içinde `YER_TUTUCU`. Gerçek değerleri verin (ya da dosyada kendiniz değiştirin); o zamana kadar gönder düğmesi gizli, iletişim sayfası "yakında" diyor.
- **Hukuki gözden geçirme:** Gizlilik politikası ve kullanım şartları şablon bilgisiyle yazıldı; yayına almadan önce avukata gösterin.
- `DOGRULANACAK.md` içindeki maddeler resmî kaynaklardan doğrulanmalı (giriş ücretleri, saatler, ulaşım hat numaraları, konsolosluk bilgisi). Hiçbir fiyat/saat/telefon uydurulmadı.
- İstenirse "bu fiyat makul mü" için sayısal TRY aralıkları: güncel ve doğrulanmış veriyle siz verirseniz `fairprice.json`'a eklerim.

## Bilinen sorunlar
- (Çözüldü 2026-12-09) Yerler listesi ve anasayfa kartlarında özetin ilk cümlesi "6. yüzyıl" gibi sıra sayılarında kesiliyordu (kartta yalnızca "6" görünüyordu); `firstSentence` yardımcısı + birim testi + mobil testte kart metni denetimi eklendi.
- Mekan fotoğrafı yok (telifsiz/kendi görsellerimiz olmadığı için); kendi/lisanslı fotoğraf sağlanırsa eklenir.
- Harita ekranı Lighthouse performansı 87–91 (vektör harita motoru); Eski Şehir'de üst üste binen işaretçiler erişilebilirlikte 96'ya düşürüyor.
- iOS simülatör derlemesi hiç doğrulanmadı (BENDEN BEKLENEN'e bakın).
- Kurşunlu Şelalesi ve Tünektepe için koordinat bilinmediğinden haritada işaretli değil.
