# Android (Google Play) – yayınlama rehberi

Uygulama, web sürümünü (PWA) Capacitor ile sarmalayan bir Android projesidir (`android/`). İmzalı `.aab` dosyası **GitHub Actions** ile üretilir; **anahtar dosyası ve şifreler asla depoya girmez**, yalnızca GitHub Secrets'ta durur.

> **Önemli – yer tutucu:** Paket adı şimdilik `com.YERTUTUCU.turistrehber`. Google Play'e **ilk yüklemeden önce** gerçek bir paket adına çevirin (ör. `com.sizinadiniz.antalyarehber`); yüklemeden sonra paket adı değiştirilemez. Değiştirilecek yerler: `capacitor.config.json` (`appId`), `android/app/build.gradle` (`namespace`, `applicationId`), `android/app/src/main/res/values/strings.xml` ve `MainActivity.java` klasörü/paket satırı. (İsterseniz bana yeni adı yazın, ben yaparım.)

## 1) Telefondan imza anahtarı (keystore) üretme — bir kez

Bilgisayar gerekmez. Android telefonda:

1. **Termux** uygulamasını F-Droid'den kurun (Play Store'daki sürüm eski).
2. Termux'ta sırayla:
   ```
   pkg update -y && pkg install -y openjdk-21
   keytool -genkeypair -v -keystore release.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
   Sorulan şifreyi **bir kez** girin ve kalan adlandırma sorularına istediğinizi yazın. (Anahtar şifresi sorulursa Enter'a basın = mağaza şifresiyle aynı kalır.) Şifreyi ve `release.keystore` dosyasını güvenli bir yerde yedekleyin (parola yöneticisi / kendinize e-posta DEĞİL).
3. Dosyayı metne çevirip panoya alın:
   ```
   base64 -w0 release.keystore | termux-clipboard-set
   ```
   (`termux-clipboard-set` için `pkg install termux-api` ve Termux:API uygulaması gerekir; olmazsa `base64 -w0 release.keystore` çıktısını ekrandan uzun basarak kopyalayın.)

> Google Play'de **Play Uygulama İmzalama** açıkken bu anahtar yalnızca "yükleme anahtarı"dır; gerçek imzalama anahtarını Google saklar. Yükleme anahtarını kaybederseniz Google desteği üzerinden sıfırlanabilir.

## 2) GitHub Secrets ekleme

Tarayıcıda depo sayfası → **Settings → Secrets and variables → Actions → New repository secret**. Dört secret:

| Ad | Değer |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | 1. adımda kopyalanan uzun metin |
| `ANDROID_KEYSTORE_PASSWORD` | keystore şifresi |
| `ANDROID_KEY_ALIAS` | `upload` (yukarıdaki `-alias`) |
| `ANDROID_KEY_PASSWORD` | anahtar şifresi (Enter'a bastıysanız keystore şifresiyle aynı) |

Bu değerleri sohbete, sorun kaydına veya koda **yazmayın**.

## 3) İmzalı .aab üretme

1. Depo → **Actions → Android → Run workflow** (telefonda tarayıcıyı "Masaüstü sitesi" moduna alın) → ana dal → **Run workflow**.
2. İş bitince (yaklaşık 5–10 dk) çalıştırmanın sayfasındaki **Artifacts** bölümünden `turist-rehber-signed-aab` dosyasını indirin (zip gelir; Dosyalar uygulamasıyla "Çıkar" deyin → `app-release.aab`).
   - Secrets yoksa `turist-rehber-unsigned-aab` çıkar: derleme denemesidir, Play'e yüklenemez.
3. Sürüm numarası (`versionCode`) her çalıştırmada otomatik artar (çalıştırma sayısı).

## 4) Google Play Console

1. Geliştirici hesabı (tek seferlik ücret) → **Uygulama oluştur**.
2. Mağaza metinleri ve görseller: `store/` klasöründe (bkz. `store/README.md`). Veri güvenliği formu taslağı: `store/veri-guvenligi.md`.
3. Yeni kişisel hesaplarda **üretime çıkmadan önce 12 test kullanıcısıyla 14 gün kapalı test** gerekir; davet metinleri: `store/kapali-test-davet.md`.
4. **Test → Kapalı test** kanalına `.aab` dosyasını yükleyin, test kullanıcılarının e-postalarını listeye ekleyin.
5. Gizlilik politikası adresi olarak yayın sitesindeki **Gizlilik politikası** sayfasını verin (`…/#/privacy`). Önce `public/js/config.js` içindeki veri sorumlusu adı ve e-postayı gerçek değerle doldurun.

## Yerelde derleme (isteğe bağlı, bilgisayarda)
```
npm ci && npm run build && npx cap sync android
cd android && ./gradlew bundleRelease     # imzasız
```
İmzalı derleme için aynı dört bilgiyi ortam değişkeni olarak verin (`ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`).

## Uygulama içi ayarlar
- Harita dosyası uygulamayla birlikte gelir (≈24 MB), indirme kartı Android'de gizlenir.
- Konum izni yalnızca isteğe bağlı "Yakınımdakiler" içindir; konum cihazdan çıkmaz.
- İkon/açılış ekranı kaynakları: `assets/` (`node scripts/make-android-assets.mjs && npx capacitor-assets generate --android`).
