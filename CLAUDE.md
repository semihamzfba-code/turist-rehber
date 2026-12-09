# Çalışma kuralları (her oturumda geçerli)

Uygulama: Antalya turist rehberi, 4 dilli (EN varsayılan, DE, RU, TR) statik PWA. Yönetim dosyaları (YAPILACAKLAR.md, ILERLEME.md, DOGRULANACAK.md) Türkçedir.

1. Oturum başında `YAPILACAKLAR.md` ve `ILERLEME.md` okunur; ilk işaretlenmemiş maddeden devam edilir. Biten iş baştan yapılmaz.
2. Her madde bitince: listede işaretle, `ILERLEME.md` güncelle, commit at, dala push et. Push'lanmamış iş bırakma.
3. Her faz bitince: `npm run build && npm test`, PR aç, main'e birleştir, yayın linkini `ILERLEME.md`'ye yaz.
4. Yapılamayan madde (izin, hesap, para, bilgi): `- [!]` işaretle, nedenini `ILERLEME.md` → "BENDEN BEKLENEN"e yaz, sonrakine geç.
5. Uydurma mekan, puan, yorum, telefon, fiyat YOK. Google Haritalar verisi/yorumu/fotoğrafı YOK. Emin olunmayan bilgi → `DOGRULANACAK.md` + uygulamada "yaklaşık / kontrol edin".
6. API anahtarı ve keystore asla commit edilmez; yalnızca ortam değişkeni / GitHub Secrets.
7. Metinleri kendin yaz; dört dilde eksiksiz. `npm run check:i18n` ve `npm run check:data` geçmeli.
