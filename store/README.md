# Google Play mağaza dosyaları

Her dil (`en`, `de`, `ru`, `tr`) için:

| Dosya | Play alanı | Sınır |
|---|---|---|
| `title.txt` | Uygulama adı | 30 karakter |
| `short.txt` | Kısa açıklama | 80 karakter |
| `full.txt` | Tam açıklama | 4000 karakter |
| `keywords.txt` | Anahtar kelime listesi (Play'de ayrı alan yok; açıklamaya doğal biçimde yedirildi, ASO için referans) | – |
| `screenshots/01…05-*.png` | Telefon ekran görüntüleri (1080×1920) | 2–8 adet |
| `feature-graphic.png` | Öne çıkan grafik (1024×500) | – |

Diğer: `veri-guvenligi.md` (Veri güvenliği formu taslağı), `kapali-test-davet.md` (12 kişilik 14 günlük test davet metinleri).

- Denetim: `npm run check:store` (uzunluk sınırları, dosya ve boyutlar; `npm test` içinde).
- Görselleri yenilemek: `npm run build && node scripts/make-store-assets.mjs` (uygulamayı 360×640 @3x çalıştırıp ekran görüntüsü alır; Google Haritalar görüntüsü kullanılmaz, harita OpenStreetMap verisidir).
- Play'e yüklemeden önce açıklamalardaki özellik listesinin uygulamayla hâlâ eşleştiğini kontrol edin.
