# Google Play – "Veri güvenliği" formu cevap taslağı

> **GÜNCELLEME (Faz 11):** İsteğe bağlı üyelik eklendi (Supabase). Bu belgenin aşağıdaki "Hayır/yok" cevapları **üyelik açıldıktan sonra geçerli değildir**. Play Console'da şunları işaretleyin: *Kişisel bilgiler → E-posta adresi* (toplanıyor; uygulama işlevi/hesap yönetimi için; üçüncü tarafla paylaşılmıyor, işleyici: Supabase), *Kişisel bilgiler → Ad* (isteğe bağlı), *Uygulama etkinliği → Diğer eylemler* (anonim işletme tıklama sayaçları). Veri silme: uygulama içinde Daha fazla → Üyelik → "Hesabımı ve verilerimi sil"; Play'in istediği "hesap silme" URL'si olarak gizlilik politikası sayfası kullanılabilir. "Uygulama erişimi": giriş isteğe bağlı, tüm özellikler girişsiz de kullanılabilir. Supabase kurulumu yapılmadıkça uygulama hiçbir veri toplamaz.

> Taslak: Gerçek form Play Console'da sorulur. Aşağıdaki cevaplar uygulamanın **bugünkü** davranışına göre yazıldı (Faz 6). Yeni özellik (analitik, giriş, reklam, ödeme) eklenirse yeniden gözden geçirin. Hukuki bağlayıcı değildir; son kararı siz verirsiniz.

## Uygulamanın veriyle ilgili gerçek davranışı
- Hesap, giriş, analitik, reklam kimliği, çerez, çökme raporu servisi **yok**.
- Favoriler, "Benim rotam", dil, görünüm ayarları, son döviz kurları yalnızca cihazda (WebView local storage / cache) saklanır; cihazdan çıkmaz.
- Konum (isteğe bağlı "Yakınımdakiler"): yalnızca cihazda yakın yerleri sıralamak için kullanılır; hiçbir yere gönderilmez. İzin verilmezse özellik başlangıç noktası seçimiyle çalışır.
- Ağ istekleri: (1) Döviz ekranı açılınca `open.er-api.com`'a kur sorgusu (kullanıcı verisi gönderilmez; sunucu IP adresini görür). (2) Bağlantıya dokunulunca dış site/WhatsApp (kullanıcı kendi tıklar). Uygulama sayfaları ve harita paketin içindedir (internetsiz de açılır).
- "İşletmenizi ekleyin" formu: yazılanlar yalnızca cihazda mesaj metni oluşturur; kullanıcı WhatsApp düğmesine dokunana kadar hiçbir şey gönderilmez.

## Form cevapları
| Soru | Önerilen cevap |
|---|---|
| Uygulamanız zorunlu kullanıcı veri türlerinden herhangi birini **topluyor veya paylaşıyor** mu? | **Hayır** (aşağıdaki IP notuna bakın) |
| Konum (yaklaşık/kesin) | **Toplanmıyor.** Yalnızca cihazda işlenir (Play tanımı: cihazdan çıkmayan veri "toplanmış" sayılmaz) |
| Kişisel bilgiler, finansal bilgiler, sağlık, mesajlar, fotoğraf/video, ses, dosyalar, takvim, kişiler, uygulama etkinliği, web geçmişi, uygulama bilgisi/performans, cihaz veya diğer kimlikler | **Toplanmıyor** |
| Veriler aktarım sırasında şifreleniyor mu? | **Evet** (tüm dış istekler HTTPS) |
| Kullanıcılar veri silinmesini isteyebilir mi? | Uygulama sunucuya veri göndermediği için gerekmez; kullanıcı uygulama verilerini cihaz ayarlarından siler. İşletme formu WhatsApp'tan gelirse gizlilik politikasındaki e-postadan silme istenebilir |
| Gizlilik politikası bağlantısı | `https://semihamzfba-code.github.io/turist-rehber/#/privacy` (yayın adresiniz değişirse güncelleyin) |
| Reklam içeriyor mu? | **Hayır** (şimdilik). İlk gerçek sponsorlu mekan eklendiğinde "Sponsorlu" içerik reklam sayılabilir → **Evet** olarak güncelleyin |

> **IP adresi notu:** `open.er-api.com` sorgusunda cihazın IP adresi, her ağ isteğinde olduğu gibi, o sunucuya ulaşır. Play'in tanımına göre uygulama kullanıcı verisi göndermediği ve IP adresi işlevsel istek kapsamında geçici işlendiği için "toplanmıyor" cevabı makul görünüyor; ancak bu yorumu Play Console'daki güncel yardım metniyle teyit edin (DOGRULANACAK.md'de işaretli). Temkinli olmak isterseniz "Cihaz veya diğer kimlikler → IP adresi, uygulama işlevselliği, paylaşılmıyor, isteğe bağlı değil" olarak bildirebilirsiniz.

## Diğer Play Console bildirimleri (taslak)
- **Uygulama erişimi:** Giriş yok; tüm özellikler herkese açık.
- **Hedef kitle:** 18 yaş ve üzeri seçin (çocuklara yönelik değil; "Aileler" politikası kapsamına girmemek için).
- **İçerik derecelendirme:** Referans/seyahat; şiddet, cinsellik, kumar, uyuşturucu, kullanıcı içeriği, konum paylaşımı **yok** → büyük olasılıkla "Herkes".
- **Kategori:** Seyahat ve yerel.
- **Finansal özellikler:** Yok (döviz çevirici yalnızca bilgi amaçlıdır, işlem yapmaz).
- **Haber / COVID-19 / hükümet / sağlık uygulaması:** Hayır.
- **İzinler:** `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` – yalnızca isteğe bağlı "Yakınımdakiler" için (donanım gereksinimi değil, `required=false`).
- **Reklam kimliği (AD_ID):** Kullanılmıyor.
