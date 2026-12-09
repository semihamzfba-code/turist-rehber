# İLERLEME

- **Tarih:** 2026-12-09
- **Son biten madde:** Faz 5 tamam (PR #5 birleşti) – (sponsorlu mekan, işletme formu, ortaklık alanı, premium yer tutucu, gizlilik/şartlar/iletişim; sayaç eklenmedi)
- **Şu an yapılan:** Faz 6 – Android (Capacitor)
- **Sıradaki adım:** Faz 6 – Android (Capacitor)
- **Yayın linki:** https://semihamzfba-code.github.io/turist-rehber/ (canlı; son birleşen: Faz 5, PR #5)

## Faz özeti
- Faz 1 (PR #1): temel uygulama. Faz 2 (PR #2): 24 mekan, 9 rota, mevsim/kültür/güvenlik. Faz 3 (PR #3): döviz, bahşiş, acil durum, ulaşım, eczane.
- Faz 5: sponsorlu mekan (`one_cikan` + bitiş tarihi), işletme formu (WhatsApp'a hazır mesaj), ortaklık linki alanı, premium yer tutucusu, gizlilik/şartlar/iletişim (4 dil). Veriler boş, hiçbir şey uydurulmadı; ayrıntı `docs/SPONSOR_VE_ORTAKLIK.md`.
- Faz 4: arama, favori/Benim rotam, konum izni olmadan çalışan "Yakınımdakiler"; kendi barındırdığımız Antalya PMTiles haritası (internetsizde Cache Storage'dan okunur, lisans/atıf `LISANSLAR.md` ve uygulamada); karanlık mod, 3 yazı boyutu, ekran okuyucu denetimi (`#/settings`).

## BENDEN BEKLENEN
- **WhatsApp numarası, e-posta ve veri sorumlusu adı:** `public/js/config.js` içinde `YER_TUTUCU`. Gerçek değerleri verin (ya da dosyada kendiniz değiştirin); o zamana kadar gönder düğmesi gizli, iletişim sayfası "yakında" diyor.
- **Hukuki gözden geçirme:** Gizlilik politikası ve kullanım şartları şablon bilgisiyle yazıldı; yayına almadan önce avukata gösterin.
- `DOGRULANACAK.md` içindeki maddeler resmî kaynaklardan doğrulanmalı (giriş ücretleri, saatler, ulaşım hat numaraları, konsolosluk bilgisi). Hiçbir fiyat/saat/telefon uydurulmadı.
- İstenirse "bu fiyat makul mü" için sayısal TRY aralıkları: güncel ve doğrulanmış veriyle siz verirseniz `fairprice.json`'a eklerim.

## Bilinen sorunlar
- Mekan fotoğrafı yok (telifsiz/kendi görsellerimiz olmadığı için); Faz 9 taramasında ele alınacak.
- Kurşunlu Şelalesi ve Tünektepe için koordinat bilinmediğinden haritada işaretli değil.
