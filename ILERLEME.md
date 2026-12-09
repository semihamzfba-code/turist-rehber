# İLERLEME

- **Tarih:** 2026-12-09
- **Son biten madde:** Faz 1.10 – 360px mobil test (4 dil × 14 ekran, taşma/küçük yazı/konsol hatası yok)
- **Şu an yapılan:** Faz 1 sonu: PR açma ve main'e birleştirme (1.11)
- **Sıradaki adım:** Faz 2 – Antalya içeriğini derinleştir (yerler, rotalar, mevsim, kültür, güvenlik)
- **Yayın linki:** https://semihamzfba-code.github.io/turist-rehber/ (Pages kaynağı "GitHub Actions" yapılınca canlı olur)

## Faz 1 özeti
Depo boştu (yalnızca README); uygulama sıfırdan kuruldu: statik PWA (derleme gerektirmez), hash yönlendirici, 4 dilli arayüz, Leaflet haritası (kendi kopyamız `public/vendor`), 9 mekan, 2 rota, 10 yemek, 23 cümlelik cep sözlüğü, 9 pratik bilgi kartı, çok şehirli veri yapısı (`public/data/<şehir>/`), service worker ile internetsiz çalışma.
Testler: `npm test` (çeviri tamlığı, veri doğrulama, birim, derleme), `scripts/check-mobile.mjs` (360px), `scripts/check-offline.mjs`.

## BENDEN BEKLENEN
- GitHub → Settings → Pages → Build and deployment → Source: **GitHub Actions** seçilmeli (tek seferlik; API'den ayarlanamadı).
- `DOGRULANACAK.md` içindeki maddeler (özellikle giriş ücretleri, saatler, tramvay güzergâhı) resmî kaynaklardan doğrulanmalı; ben uydurmadım, uygulamada "yerinde kontrol edin" olarak görünüyor.

## Bilinen sorunlar
- Harita karoları OpenStreetMap sunucusundan canlı yüklenir; internetsizken yalnızca işaretler ve liste görünür. Kalıcı çözüm Faz 4'te (kendi barındırdığımız PMTiles).
- Mekan fotoğrafı yok (telifsiz/kendi görsellerimiz olmadığı için); Faz 9'da "eksik görsel" taramasında ele alınacak.
