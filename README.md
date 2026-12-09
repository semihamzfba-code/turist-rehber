# Türkiye Cep Rehberi

Dört dilli (EN varsayılan, DE, RU, TR), internetsiz çalışabilen, hesap gerektirmeyen Antalya turist rehberi (PWA).
A four-language (EN default, DE, RU, TR) offline-capable pocket guide to Antalya. No account, no cookies, no tracking.

**Yayın / Live:** https://semihamzfba-code.github.io/turist-rehber/

## Geliştirme

```bash
npm install          # yalnızca Leaflet (kopyası public/vendor/leaflet içinde zaten var)
npm run serve        # public/ klasörünü http://localhost:8080 adresinde sunar
npm run build        # public/ -> dist/ (service worker önbellek listesi ve sürümüyle)
npm test             # çeviri + veri doğrulama + birim testleri
node scripts/check-mobile.mjs dist   # 360px düzen testi (Playwright gerekir)
node scripts/check-offline.mjs       # internetsiz çalışma testi (Playwright gerekir)
```

## Yapı

| Yol | İçerik |
|---|---|
| `public/` | Uygulama (statik; derleme adımı yok) |
| `public/i18n/{en,de,ru,tr}.json` | Arayüz metinleri; anahtarlar birebir aynı olmak zorunda (`npm run check:i18n`) |
| `public/data/cities.json` | Şehir listesi (çok şehirli yapı) |
| `public/data/<şehir>/*.json` | `places`, `routes`, `food`, `phrases`, `practical` (`npm run check:data` doğrular) |
| `scripts/` | Derleme, sunucu, doğrulama ve tarayıcı testleri |
| `YAPILACAKLAR.md`, `ILERLEME.md`, `DOGRULANACAK.md` | Yol haritası, durum ve doğrulanması gereken bilgiler |

## Yayın (GitHub Pages)

`main` dalına birleşen her değişiklik `.github/workflows/pages.yml` ile yayınlanır.
Tek seferlik ayar: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## İçerik ilkeleri

- Uydurma mekan, puan, yorum, fiyat veya telefon yok. Google Haritalar verisi/yorumu/fotoğrafı kullanılmaz.
- Emin olunmayan bilgi `DOGRULANACAK.md`'ye yazılır, uygulamada "yaklaşık / kontrol edin" olarak görünür.
- Harita verisi © OpenStreetMap katkıda bulunanlar (ODbL); harita kütüphanesi Leaflet (BSD-2-Clause).

## Üyelik, önerilen restoran/turlar ve yönetim paneli
Supabase kurulumu, ilk admin e-postası, Google girişi ve panel kullanımı: [`supabase/README.md`](supabase/README.md). Veritabanı komutları: [`supabase/kurulum.sql`](supabase/kurulum.sql).
