# YAPILACAKLAR

Durum işaretleri: `- [ ]` yapılacak · `- [x]` bitti · `- [!]` engelli (neden: ILERLEME.md → "BENDEN BEKLENEN").
Çalışma kuralları için bkz. `CLAUDE.md`.

## FAZ 1 – Temel sürüm
- [x] 1.1 Proje iskeleti: PWA kabuğu, hash yönlendirici, 4 dilli arayüz (EN varsayılan, DE, RU, TR), eksik çeviri kontrol script'i
- [x] 1.2 Mekan JSON yapısı (çok şehre hazır) + veri doğrulama script'i
- [x] 1.3 Ekranlar: ana sayfa, yerler listesi ve mekan detayı
- [x] 1.4 Harita ekranı
- [x] 1.5 Rotalar ekranı
- [x] 1.6 Pratik bilgi ekranı
- [x] 1.7 Cep sözlüğü
- [x] 1.8 Yemek bölümü
- [x] 1.9 GitHub Pages yayını (CI + dağıtım iş akışı)
- [x] 1.10 Telefonda (360px) görünüm testi: taşma ve küçük yazı yok
- [x] 1.11 Faz sonu: build + test, PR #1, main'e birleştirme, yayın linki

## FAZ 2 – Antalya içeriğini derinleştir
- [x] Yerler: Kaleiçi, Hadrian Kapısı, Yivli Minare, Hıdırlık Kulesi, Antalya Müzesi, Düden ve Kurşunlu şelaleleri, Manavgat Şelalesi, Perge, Aspendos, Side, Termessos, Phaselis, Olimpos, Myra (Demre), Kekova, Köprülü Kanyon, Tünektepe teleferik, Konyaaltı ve Lara plajları, Kemer, Kaş, Kaputaş — her birinde açıklama, ne kadar sürer, en iyi saat, ulaşım, giriş bilgisi (yaklaşık, tarihli), erişilebilirlik notu
- [x] Rotalar: 1 gün, 3 gün, 5 gün; çocuklu aile, bütçe, antik kentler, doğa rotası
- [x] Mevsim rehberi: ay ay hava, deniz sıcaklığı, kalabalık, ne giyilir
- [x] Kültür ve görgü: cami ziyareti kuralları, kıyafet, Ramazan dönemi, selamlaşma
- [x] Güvenlik: güneş ve sıcak çarpması, plaj bayrakları, sık görülen turist tuzakları ve dolandırıcılıklar
- [x] Faz sonu: build + test, PR #2, main'e birleştirme, yayın linki

## FAZ 3 – Pratik araçlar
- [x] Döviz çevirici: TRY, EUR, USD, GBP, RUB; internetsizken son kaydedilen kur, kurun tarihi görünsün
- [x] Bahşiş hesaplayıcı ve "bu fiyat makul mü" rehberi (yaklaşık aralıklar)
- [x] Acil durum ekranı: 112, turizm polisi, en yakın hastaneye yol tarifi, kayıp eşya; konsolosluk bilgisi DOGRULANACAK.md'ye
- [x] Ulaşım: havalimanından şehre seçenekler, AntalyaKart, tramvay hatları, dolmuş kullanımı, taksi uygulamaları
- [x] Nöbetçi eczane: resmi kaynağa link
- [x] Faz sonu: build + test, PR #3, main'e birleştirme, yayın linki

## FAZ 4 – Kullanıcı özellikleri
- [x] Arama (yer, yemek, cümle)
- [x] Favoriler ve "Benim rotam" (cihazda saklanır)
- [x] "Yakınımdakiler": konum izniyle, izin verilmezse de çalışsın
- [x] İnternetsiz harita: kendi barındırdığımız PMTiles/Protomaps Antalya bölge haritası (OSM karo sunucusundan toplu indirme YOK); lisans ve atıf metinleri
- [x] Karanlık mod, büyük yazı seçeneği, ekran okuyucu uyumu
- [x] Faz sonu: build + test, PR #4, main'e birleştirme, yayın linki

## FAZ 5 – Ticari altyapı
- [x] Sponsorlu mekan sistemi: `one_cikan` alanı, "Sponsorlu" etiketi, listede üstte gösterim, bitiş tarihi alanı
- [x] "İşletmenizi ekleyin" sayfası: bilgileri WhatsApp'a hazır mesaj olarak gönderen form (numara: YER_TUTUCU)
- [x] Tur ve aktivite önerilerinde ortaklık linki alanı (şimdilik boş, yapı hazır)
- [x] Premium yer tutucusu: reklamsız ve çevrimdışı harita (ödeme sonra)
- [x] Gizlilik politikası ve kullanım şartları (KVKK + GDPR, 4 dil), iletişim sayfası
- [x] Çerezsiz, kişisel veri toplamayan basit ziyaret sayacı; yoksa hiç ekleme (karar: HİÇ EKLENMEDİ; gizlilik politikası "analiz yok" diyor, bkz. docs/SPONSOR_VE_ORTAKLIK.md)
- [x] Faz sonu: build + test, PR #5, main'e birleştirme, yayın linki

## FAZ 6 – Android (Google Play)
- [x] Capacitor ile Android projesi; uygulama adı, paket adı (com.semihamzfba.turistrehber), ikon, açılış ekranı (imzalı .aab yerelde derlenip doğrulandı; paket adı sonradan com.semihamzfba.turistrehber yapıldı)
- [x] GitHub Actions ile imzalı .aab; keystore/şifreler yalnızca GitHub Secrets; telefondan yapılabilir adım adım README anlatımı
- [x] Mağaza metinleri (4 dil): kısa açıklama, uzun açıklama, anahtar kelimeler
- [x] Mağaza ekran görüntüleri (telefon boyutu, 4-6 adet) ve özellik görseli
- [x] Google Play "Veri güvenliği" formu cevap taslağı
- [x] 12 kişilik 14 günlük kapalı test davet metni (4 dil)
- [x] Faz sonu: build + test, PR #6, main'e birleştirme, yayın linki

## FAZ 7 – iOS hazırlığı
- [x] Capacitor iOS projesi ve bulutta derleme (GitHub Actions macOS veya Codemagic) kurulumu, Apple hesabı olmadan çalıştırmadan; gerekenler "BENDEN BEKLENEN"e
- [x] Faz sonu: build + test, PR #7, main'e birleştirme, yayın linki (iOS simülatör derlemesi macOS kuyruğunda beklerken birleştirildi; sonucu ILERLEME.md'de izlenecek)

## FAZ 8 – Yeni şehirler (Faz 2'deki tüm içerik başlıklarıyla)
- [x] Veri yapısını çok şehirli hale getir
- [x] İstanbul
- [x] Kapadokya
- [x] Bodrum
- [x] İzmir ve Efes
- [x] Faz sonu: build + test, PR, main'e birleştirme, yayın linki

## FAZ 9 – Kalite kontrol
- [x] Lighthouse (performans, erişilebilirlik, PWA) 90 üstü
- [x] Kırık link, eksik görsel, eksik çeviri taraması
- [x] DOGRULANACAK.md güncelle, son durumu ILERLEME.md'ye yaz
- [x] Faz sonu: build + test, PR, main'e birleştirme, yayın linki

## FAZ 10 – Düzeltmeler ve profesyonel tasarım
- [x] 1. Chrome otomatik çeviri engeli (html lang dinamik, meta google notranslate, translate="no")
- [x] 2. İlk açılışta telefon dili; dil menüsü kendi adlarıyla (bayraklı)
- [x] 3. Her yer için "ozet" alanı (≤110 karakter, 4 dil, tüm şehirler); kartlar bunu kullanır
- [x] 4. Ana sayfa alt yazıları ("24 yer" vb.), tüm alt yazılar 4 dilde
- [x] 5. İsim "Türkiye Cep Rehberi" (tek config); manifest, başlık, mağaza metinleri; şehir kartında kısa tanıtım
- [x] 6. Sayfa geçişinde iskelet (skeleton) yükleme
- [x] 7. Döviz çevirici: sonuç üstte/büyük, anında hesap, hızlı tutarlar 10/50/100/500
- [x] 8. Fotoğraflar (Pixabay/Wikimedia, WebP), KAYNAKLAR.md
- [x] 9. Ana sayfa: hero + arama, Hızlı erişim ızgarası, yatay bölümler
- [x] 10. Yer kartları: fotoğraf, başlık, özet, etiket, mesafe
- [x] 11. Yer detayı: galeri, Google Haritalar yol tarifi, Kaydet, Paylaş, ikonlu kutucuklar
- [x] 12. Cep sözlüğü yeniden tasarımı (okunuş, sesli okuma tr-TR, Göster tam ekran)
- [x] 13. "Ne zaman gider" sayfasında bugünün havası (Open-Meteo)
- [x] 14. Taksi ücret tahmini, yazı büyütme/karanlık mod "Daha fazla"da, paylaşılabilir rota linki
- [x] 15. Tutarlı tasarım: tek palet, tek yazı tipi, Lucide ikon seti
- [x] Faz sonu: build + test, PR #11 (Faz 10+11 birlikte), main'e birleştirme

## FAZ 11 – Üyelik, yönetim paneli, önerilen restoranlar ve turlar
- [x] 1. supabase/kurulum.sql + README telefondan çalıştırma adımları
- [x] 2. Tablolar ve RLS (isletmeler, profiller, favoriler, uye_indirimleri, tiklamalar, adminler)
- [x] 3. Restoran alanları ve kartları
- [x] 4. Tur alanları ve kartları
- [x] 5. "Anlaşmalı işletme" etiketi (puan/yorum yok)
- [x] 6. WhatsApp rezervasyon formu, Ara, Yol tarifi, Bilgi al
- [x] 7. E-posta sihirli link girişi; Google girişi gizli + README
- [x] 8. Favoriler/rotalar senkronu, üyelere özel indirim kodu (kısa kod; QR görseli yok – karar: ILERLEME.md)
- [x] 9. Profil, hesap silme, gizlilik politikası güncellemesi (4 dil), onay kutusu
- [x] 10. /admin: telefona uygun liste, arama, filtre
- [x] 11. Admin ekle/düzenle formu (fotoğraf yükleme, harita konum, önizleme, aktif/öne çıkar)
- [x] 12. İstatistik + aylık rapor özeti + üye/indirim sayıları
- [x] 13. README: ilk admin e-postası
- [x] 14. Supabase kapalıyken çökmeme, önbellekli öneriler
- [x] Faz sonu: build + test, PR #11 (Faz 10+11 birlikte), main'e birleştirme

## FAZ 12 – Son kontrol ve rapor
- [x] 1. Tüm ekranlar 4 dil, 360px: kırık link/görsel/çeviri/taşma
- [x] 2. Lighthouse 90+
- [x] 3. DOGRULANACAK.md güncelle
- [x] 4. ILERLEME.md en üstüne SABAH RAPORU
- [x] Faz sonu: build + test, PR, main'e birleştirme

## FAZ 13 – Son kalite kontrolü (SON KONTROL RAPORU, ILERLEME.md en üstte)
- [x] Güvenlik denetimi: `supabase/guncelleme-001.sql`, `yorumlar` görünümü, admin sızıntı testi
- [x] Akış testi `npm run check:flows` (4 dil, 360px, çevrimdışı, Supabase kapalı)
- [x] Open Graph + og.png, mağaza gizlilik metni (4 dil), README SQL adımları
- [x] Faz sonu: build + test, PR, main'e birleştirme

## Sonraki iyileştirmeler (turist gözüyle ilk 10 sorun; 1–5 yapıldı)
1. [x] Paylaşılınca önizleme yok → Open Graph başlık/açıklama/görsel
2. [x] Mağaza metni "hesap yok" diyordu, üyelik eklenince yanlıştı → 4 dilde düzeltildi
3. [x] Çevrimdışı akış, Supabase kapalıyken çökmeme → otomatik testle güvence altına alındı
4. [x] Yer değerlendirmeleri yok → yıldız + onaylı yorum (üyelere)
5. [x] Telefondan SQL güncellemesi yönergesi yoktu → README bölüm 8
6. [ ] Yer listesinde "bana yakın" sıralama / filtre (konum izniyle)
7. [ ] Döviz çevirici son seçilen çifti hatırlasın
8. [ ] Önerilen restoran/tur boşken "işletmenizi ekleyin" çağrısı (iletişim sayfasına)
9. [ ] Admin: "Ekle" formunda yalnızca zorunlu alanlar açık, ayrıntılar katlanır (şu an ~9 adım: giriş → Ekle → tür → ad → şehir → açıklama → iletişim → fotoğraf → Kaydet)
10. [ ] Çevrimdışı olunca üstte küçük "çevrimdışı" şeridi

## FAZ 14 – Çok başlıklı puan sistemi
- [x] `supabase/guncelleme-002.sql` (puanlar, RLS, hız sınırı, özet/admin fonksiyonları)
- [x] Yer sayfası: genel ortalama + başlık çubukları; tek ekran puan formu
- [x] Yer listesi sıralama: En güzel manzara / fiyat-değer / temiz / sakin (≥5 puan)
- [x] Admin → Puanlar (ortalama, sayı, onaylı sıfırlama)
- [x] 4 dil, 360px, testler (`test:biz`), gizlilik metni, README
- [x] Faz sonu: PR, main'e birleştirme

## FAZ 13b – Turiste kolaylık özellikleri (kullanıcı komutu 2026-12-09)
- [x] 1. "Şu an ne yapsam?" akıllı öneri (kural tabanlı; saat + hava + mevsim + konum + puan)
- [x] 2. Otel konumu (haritadan/konumdan/adres; "Otelime dön"; taksi kartı; listelerde otele uzaklık; üyeyse profile)
- [x] 3. Menü çevirisi (Tesseract.js cihazda, sözlük ≥150 yemek + ≥150 menü kelimesi, elle arama)
- [x] 4. Etkinlik takvimi (Supabase + admin formu, .ics, 2 "örnek" kayıt, guncelleme-003.sql)
- [x] 5. Yeni diller pl, uk, ar (RTL), nl (menü, sözlük, garsona göster, lazy yükleme)
- [x] Faz sonu: build + test, Lighthouse, PR, main'e birleştirme

## FAZ 14 – Admin: içerik ve fotoğraf yönetimi
- [x] 14.1 SQL: `guncelleme-004.sql` (85 satır, tek dosya: fotoğraf tablosu + yeni/düzenlenmiş öğe tablosu + RLS)
- [x] 14.2 Uygulama tarafı: içerik katmanı (önbellekli, çevrimdışı güvenli), galeri + alt yazı + kaynak/telif + "Temsili görsel" etiketi
- [x] 14.3 Admin: fotoğraf yönetimi (şehir → tür → öğe, yükle, sırala, sil, varsayılanı gizle, açıklama, kaynak, "Kontrol edilecek" filtresi)
- [x] 14.4 Admin: yeni yemek/içecek/yer ekleme, mevcut metni düzenleme, önizleme, varsayılana dön
- [x] 14.5 Testler, 360px/4 dil kontrolü, PR, main'e birleştirme

## FAZ 15 – İki şehrin uygulamadan kaldırılması + admin "Şehir yönetimi" (kullanıcı komutu 2026-12-10)
- [x] 15.1 Kaldırılan iki şehir: şehir listesi, veri klasörleri, fotoğraflar (dosya + küçük sürüm), KAYNAKLAR.md, taksi/öneri kuralları, araç dosyaları, DOGRULANACAK.md
- [x] 15.2 `supabase/kontrol-sehir-kaldirma.sql` (yalnızca okur); veritabanında kayıt kalsa da uygulama ve panel göstermez
- [x] 15.3 Admin: kaldırılan şehirlerin adı panelde hiçbir yerde yok (menüler, formlar, filtreler, istatistik, puan raporu)
- [x] 15.4 Admin → "Şehirler": Yayında/Gizli anahtarı, yukarı/aşağı sıra, gizleme öncesi özet onayı, son bilinen liste çevrimdışı
- [x] 15.5 `supabase/guncelleme-005.sql` (39 satır; yalnızca yönetici yazar, veri silmez)
- [x] 15.6 Testler (`tests/cities.test.mjs`, `scripts/check-cities.mjs`), 360px/4 dil kontrolü, PR, main'e birleştirme

## FAZ 16 – Yemek ve içecek bölümünün yenilenmesi (kullanıcı komutu 2026-12-10)
- [x] 16.1 Eski yemek/içecekler, çeviriler, fotoğraflar, kaynak kayıtları silindi
- [x] 16.2 34 yeni kayıt (5 şehir, 8 dil, kalıcı kimlikler); yeni kategori ve alerjenler
- [x] 16.3 Fotoğraf yerine "Fotoğraf yakında" kartı; panelden yüklenince otomatik yer değiştirir
- [x] 16.4 Admin listesi: şehir/kategori grupları, fotoğrafsızlar üstte, kimlikle arama
- [x] 16.5 `DOGRULANACAK.md` maddeleri, `supabase/kontrol-eski-yemekler.sql`
- [x] 16.6 Testler (`check-food`), 360px/4+ dil kontrolü, PR, main'e birleştirme

## FAZ 17 – Yerler ve rotalardaki fotoğrafların kaldırılması (kullanıcı komutu 2026-12-10)
- [x] 17.1 63 yer fotoğrafı + küçük sürümleri silindi; KAYNAKLAR.md, manifest, kaynak dosyaları temizlendi (şehir kapakları kaldı)
- [x] 17.2 "Fotoğraf yakında" kartı: liste, detay, rota kartı/detayı, anasayfa, harita önizlemesi, arama
- [x] 17.3 Admin: yer ve rota için yükleme/sıralama/kapak/açıklama/kaynak; yüklenen fotoğraf kartın yerine geçer
- [x] 17.4 "Fotoğraf yok" filtresi (yer/rota/yemek/içecek × şehir)
- [x] 17.5 Rota kapağı: kendi fotoğrafı → ilk durak → yer tutucu
- [x] 17.6 Testler (`check-places`), 360px, PR, main'e birleştirme

## FAZ 18 – Alanya şehri (kullanıcı komutu 2026-12-10)
- [x] 18.1 `alanya` şehri: 8 dil, kapak yer tutucusu, tanıtım (uzaklık, havalimanları, en iyi aylar), `supabase/guncelleme-006.sql` ile varsayılan "Yayında"
- [x] 18.2 36 yer (tarih/müze, mağara, doğa, plaj, aktivite) – fotoğrafsız, koordinatlı; kalede alt bölümler; "İpuçları ve güvenlik" kutusu
- [x] 18.3 8 rota; 5 yemek/içecek/yöresel ürün (3'ü Antalya ile aynı kayıt); pratik bilgi, ulaşım, kültür, sezon
- [x] 18.4 Sağlık ve acil durum ekranı (112, devlet hastanesi, yakındaki hastaneler, rehber) + admin "Sağlık" (sağlık kuruluşu türü)
- [x] 18.5 Aktivite sayfalarında "Önerilen turlar" (anlaşmalı tur işletmeleri); Antalya↔Alanya bağlantı kartı
- [x] 18.6 Entegrasyon (harita, arama, yakınımdakiler, şu an ne yapsam, favoriler, otel, etkinlik, işletmeler, admin menüleri, "Fotoğraf yok"), mağaza metinleri
- [x] 18.7 `DOGRULANACAK.md` → Alanya; testler (`check-alanya`), 360px/8 dil, PR, main'e birleştirme

## AYRI UYGULAMA – İngilizcem (`ingilizce/`)
Kişisel İngilizce öğrenme uygulaması; turist rehberinden bağımsızdır. Kendi listesi: `ingilizce/YAPILACAKLAR.md`. Aşama sonlarında kullanıcının denemesi beklenir, onaysız sonraki aşamaya geçilmez.
