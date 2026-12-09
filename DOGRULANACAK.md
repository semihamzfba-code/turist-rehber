# DOĞRULANACAK BİLGİLER

Emin olunmayan her bilgi (fiyat, saat, telefon, ücret, kural, koordinat) buraya yazılır. Uygulamada bu bilgiler "yaklaşık / kontrol edin" notuyla görünür (mekan sayfalarında "Yerinde kontrol edin" rozeti; `entry.verified: false`).
Biçim: `- [ ] [alan] bilgi — neden belirsiz — nasıl doğrulanır`. Doğrulanınca `- [x]` yapın ve veri dosyasında `verified: true` + `verified_on` girin.

## Genel (tüm mekanlar)
- [ ] [koordinatlar] Tüm mekan koordinatları elle girildi, ~100 m hata payı olabilir — OSM / resmî kaynakla karşılaştırılmalı
- [ ] [giriş ücretleri] Hiçbir giriş ücreti yazılmadı (fiyat uydurmamak için); `fee` alanı yalnızca ücretsiz / ücretli / değişken bilgisini verir — Kültür ve Turizm Bakanlığı / Müze Kart / işletme sitelerinden alınmalı
- [ ] [çalışma saatleri ve kapalı günler] Hiçbir saat yazılmadı — resmî kaynaklardan alınmalı
- [ ] [telefon] Acil durum (112) dışında hiçbir telefon numarası yazılmadı
- [ ] [erişilebilirlik] Erişilebilirlik notları genel gözlemdir; asansör/rampa gibi kesin bilgiler doğrulanmadı

## Mekanlara özel
- [ ] [Antalya Müzesi] Giriş ücreti, kapalı gün, asansör/rampa durumu, Müze Kart geçerliliği
- [ ] [Perge] Giriş ücreti, saatler, Müze Kart geçerliliği, toplu taşıma hattı numaraları
- [ ] [Aspendos] Giriş ücreti, saatler, Müze Kart geçerliliği, toplu taşıma bağlantısı (Serik aktarması), gösteri/konser dönemleri
- [ ] [Yukarı Düden] Giriş ücreti alınıp alınmadığı ve miktarı, otobüs hat numarası
- [ ] [Hıdırlık Kulesi] İçeri girilip girilemediği, saatleri
- [ ] [Yivli Minare] Cami bölümünün ziyaret saatleri ve içeri girme koşulları
- [ ] [Konyaaltı] Şezlong/şemsiye ücretleri; Mavi Bayrak durumu (yazılmadı)
- [ ] [nostaljik tramvay] Müze – Kaleiçi hattının güncel güzergâhı ve işleyişi (mekan metinlerinde "güncel hatları kontrol edin" denildi)
- [ ] [Havalimanı] AYT'nin şehir merkezine ~10–15 km mesafesi yaklaşık; ayrıntılı ulaşım Faz 3'te yazılacak

## Pratik bilgi
- [ ] [musluk suyu] "Şişe/filtre su önerilir" ifadesi genel tavsiyedir; resmî kaynakla doğrulanmalı
- [ ] [vize/giriş] Kurallar uyruğa göre değişir; resmî e-vize sitesine yönlendirme linki eklenecek
- [ ] [saat dilimi] UTC+3 tüm yıl (yaz saati yok) — kural değişirse güncellenmeli

## Yemek
- [ ] [alerjenler] Alerjen listeleri genel tariflere göre yazıldı, garanti değildir; uygulamada uyarı var
- [ ] [Antalya'ya özgü etiketi] "Antalya favorisi" etiketi (piyaz, hibeş, taze portakal suyu) yerel yemek kültürü bilgisine dayanıyor; kaynakla teyit edilmeli

## Sözlük
- [ ] [okunuşlar] EN/DE/RU okunuş yazımları el yazımı yaklaşımdır; anadili Türkçe olan biri tarafından gözden geçirilmeli
