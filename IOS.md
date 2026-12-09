# iOS – hazırlık ve bulutta derleme

Durum: Capacitor iOS projesi hazır (`ios/`). **Apple Developer hesabı olmadan** yapılabilen her şey tamam; hesap gerektiren adımlar en altta.

## Şu an çalışan (hesap gerekmez)
- `ios/` Xcode projesi (Swift Package Manager; CocoaPods gerekmez). Paket kimliği şimdilik `com.YERTUTUCU.turistrehber` (yer tutucu, Android ile aynı; yayından önce değiştirin: `capacitor.config.json` `appId` ve `ios/App/App.xcodeproj/project.pbxproj` içindeki `PRODUCT_BUNDLE_IDENTIFIER`).
- İkon ve açılış ekranı: `assets/` kaynaklarından üretildi (`npx capacitor-assets generate --ios`).
- Konum izni açıklaması (`Info.plist`): yalnızca isteğe bağlı "Yakınımdakiler" için.
- **`.github/workflows/ios.yml`**: `ios/**` değişen her PR'da (ve elle) macOS üzerinde uygulamayı **imzasız simülatör derlemesiyle** denetler. Apple hesabı/secret gerektirmez. (Özel depoda macOS dakikaları daha pahalı sayılır; tetikleyici yalnızca ilgili dosyalara bağlı.)
- Harita dosyası uygulamaya gömülüdür; iOS'ta WKWebView içinde bellekten okunur, internetsiz çalışır.

## Apple hesabı olunca (BENDEN BEKLENEN)
1. **Apple Developer Program** üyeliği (yıllık ücret) ve App Store Connect'te uygulama kaydı (gerçek paket kimliği ile).
2. **Dağıtım sertifikası** (`.p12`) ve **App Store provisioning profile** (`.mobileprovision`) üretimi. Mac'siz yol: bir bulut Mac hizmeti/ortak kullanım ya da Codemagic'in otomatik imzalama özelliği (aşağıya bakın).
3. GitHub Secrets (yalnızca burada; depoya asla yazılmaz):

   | Secret | İçerik |
   |---|---|
   | `IOS_CERTIFICATE_BASE64` | `.p12` dosyasının base64 metni |
   | `IOS_CERTIFICATE_PASSWORD` | `.p12` şifresi |
   | `IOS_PROVISIONING_PROFILE_BASE64` | `.mobileprovision` base64 metni |
   | `APPLE_TEAM_ID` | 10 karakterlik takım kimliği |

4. `Actions → iOS release → Run workflow` ile `.ipa` üretilir (**bu iş akışı henüz çalıştırılmadı/denenmedi**; ilk çalıştırmada küçük düzeltmeler gerekebilir). TestFlight/App Store'a yükleme için ayrıca App Store Connect API anahtarı veya Transporter gerekir (ileride eklenebilir).
5. App Store gönderimi için gizlilik politikası adresi (`…/#/privacy`), ekran görüntüleri (iPhone boyutları) ve "App Privacy" cevapları gerekir. Android için hazırlanan `store/` metinleri ve `store/veri-guvenligi.md` temel alınabilir; iPhone ekran görüntüleri ayrıca üretilmelidir.

## Alternatif: Codemagic
Codemagic (codemagic.io) Capacitor projelerini bulutta derler ve Apple hesabı bağlandığında sertifika/profili otomatik yönetebilir. Kullanmak isterseniz: depoyu bağlayın, "Capacitor" şablonunu seçin, Apple Developer anahtarını Codemagic arayüzüne (secret olarak) girin. Hiçbir anahtar depoya girmemelidir.
