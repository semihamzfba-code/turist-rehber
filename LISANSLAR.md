# Lisanslar ve atıflar

Uygulama içinde "Daha fazla" ve "Harita" ekranlarında 4 dilde gösterilen atıf metninin kaynağı burasıdır.

## Harita verisi
- **OpenStreetMap** katkıda bulunanları – ODbL 1.0 – https://www.openstreetmap.org/copyright
- Altlık harita karoları **Protomaps** (https://protomaps.com) günlük yapısından (`build.protomaps.com`) yalnızca Antalya bölgesi (BBOX 29.3 36.0 32.0 37.4, z0–z14) alınarak `tools/extract_pmtiles.py` ile çıkarıldı ve `public/data/map/antalya.pmtiles` olarak uygulamayla birlikte barındırılır. Üçüncü taraf karo sunucusundan toplu indirme yapılmamıştır; çıktı tek bir yer-bölgesi dosyasıdır.
- Veri tabanı lisansı ODbL gereği atıf zorunludur; atıf haritanın altında ve "Daha fazla" ekranındadır.

## Kütüphaneler (public/vendor/)
| Kütüphane | Sürüm | Lisans |
|---|---|---|
| Leaflet | 1.9.4 | BSD-2-Clause |
| PMTiles | 4.5.0 | BSD-3-Clause |
| protomaps-leaflet | 5.1.0 | BSD-3-Clause |

Lisans metinleri ilgili `public/vendor/*` klasörlerindedir.

## Döviz kurları
open.er-api.com (ücretsiz katman) – atıf bağlantısı Döviz ekranındadır.
