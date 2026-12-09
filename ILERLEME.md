# İLERLEME

- **Tarih:** 2026-12-09
- **Son biten madde:** Faz 3 – döviz çevirici, bahşiş/makul fiyat, acil durum, ulaşım, nöbetçi eczane (hepsi kodlandı, test edildi)
- **Şu an yapılan:** Faz 3 sonu: PR ve birleştirme
- **Sıradaki adım:** Faz 4 – arama, favoriler, Yakınımdakiler, çevrimdışı harita (PMTiles), karanlık mod
- **Yayın linki:** https://semihamzfba-code.github.io/turist-rehber/ (canlı, HTTP 200 doğrulandı)

## Faz 1 özeti
Depo boştu (yalnızca README); uygulama sıfırdan kuruldu: statik PWA (derleme gerektirmez), hash yönlendirici, 4 dilli arayüz, Leaflet haritası (kendi kopyamız `public/vendor`), 9 mekan, 2 rota, 10 yemek, 23 cümlelik cep sözlüğü, 9 pratik bilgi kartı, çok şehirli veri yapısı (`public/data/<şehir>/`), service worker ile internetsiz çalışma.
Testler: `npm test` (çeviri tamlığı, veri doğrulama, birim, derleme), `scripts/check-mobile.mjs` (360px), `scripts/check-offline.mjs`.

## BENDEN BEKLENEN
- `DOGRULANACAK.md` içindeki maddeler (özellikle giriş ücretleri, saatler, tramvay güzergâhı) resmî kaynaklardan doğrulanmalı; ben uydurmadım, uygulamada "yerinde kontrol edin" olarak görünüyor.

## Bilinen sorunlar
- Harita karoları OpenStreetMap sunucusundan canlı yüklenir; internetsizken yalnızca işaretler ve liste görünür. Kalıcı çözüm Faz 4'te (kendi barındırdığımız PMTiles).
- Mekan fotoğrafı yok (telifsiz/kendi görsellerimiz olmadığı için); Faz 9'da "eksik görsel" taramasında ele alınacak.
