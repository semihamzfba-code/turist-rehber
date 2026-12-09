# Sponsorlu mekan, ortaklık linki ve iletişim ayarları

Bu alanlar hazır ama **boş**; hiçbir sponsor/ortaklık verisi uydurulmadı.

## Sponsorlu mekan
`public/data/<şehir>/places.json` içinde ilgili mekanda:
```json
"one_cikan": true,
"one_cikan_bitis": "2027-03-31"
```
- `one_cikan: true` iken `one_cikan_bitis` (YYYY-MM-DD) zorunludur (`npm run check:data` denetler).
- Bitiş tarihi geçince mekan otomatik olarak normal sıraya döner ve etiketi kalkar (tarayıcı saatine göre).
- Sponsorlu mekan listede en üstte ve "Sponsorlu" etiketiyle görünür; yalnızca sıralama/etiket değişir, açıklama ve güvenlik bilgisi değişmez.

## Ortaklık (affiliate) linki
Mekanın `ortaklik_linki` alanına `https://` ile başlayan adres yazılır (boş bırakılırsa görünmez). Link `rel="sponsored nofollow noopener"` ile ve "Ortak bağlantı" notuyla gösterilir.

## İletişim ve WhatsApp numarası
`public/js/config.js` içindeki `whatsapp` (yalnızca rakam, ülke koduyla, örn. `905xxxxxxxxx`), `email` ve `controller` (veri sorumlusu adı) alanları `YER_TUTUCU` yer tutucusudur. Gerçek değer yazılana kadar:
- "İşletmenizi ekleyin" formunda WhatsApp gönder düğmesi gizlenir, mesaj kopyalanabilir;
- İletişim sayfası "yakında" der; gizlilik/şartlar sayfaları taslak uyarısı gösterir.

Not: Bu dosyadaki değerler herkese açıktır; gizli anahtar/parola yazmayın.

## Premium
`CONFIG.premiumEnabled = false`; ödeme altyapısı yoktur, sayfa yalnızca bilgi verir.

## Ziyaret sayacı
Eklenmedi (karar): çerezsiz ve kişisel veri toplamayan bir sayaç için de üçüncü taraf hizmet veya sunucu gerekir; gizlilik politikası "analiz yok" diyor.
