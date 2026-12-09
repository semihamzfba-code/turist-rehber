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
- [x] Capacitor ile Android projesi; uygulama adı, paket adı (com.YERTUTUCU.turistrehber), ikon, açılış ekranı (imzalı .aab yerelde derlenip doğrulandı; paket adı yer tutucu → yayından önce değişmeli, bkz. ANDROID.md)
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
- [x] Fethiye ve Ölüdeniz
- [x] İzmir ve Efes
- [x] Pamukkale
- [x] Faz sonu: build + test, PR, main'e birleştirme, yayın linki

## FAZ 9 – Kalite kontrol
- [x] Lighthouse (performans, erişilebilirlik, PWA) 90 üstü
- [x] Kırık link, eksik görsel, eksik çeviri taraması
- [x] DOGRULANACAK.md güncelle, son durumu ILERLEME.md'ye yaz
- [x] Faz sonu: build + test, PR, main'e birleştirme, yayın linki

## FAZ 10 – Düzeltme ve tasarım (telefonda ekran kaydıyla yapılan testten)
Her madde 360px genişlikte ve 4 dilde kontrol edilir.

### Kritik
- [x] 1. Chrome otomatik çevirisi uygulamayı bozuyor: `<html lang>` seçili dile göre değişsin; `<meta name="google" content="notranslate">` ve kök elemanda `translate="no"`
- [x] 2. İlk açılışta dil telefonun diline göre seçilsin (tr/en/de/ru, yoksa en); dil menüsünde diller kendi adıyla ve bayrakla (English, Deutsch, Русский, Türkçe)
- [x] 3. Kart özetleri noktadan kesiliyor: her yere ayrı `ozet` alanı (tek cümle, en çok 110 karakter, 4 dil, tüm şehirler); metin noktadan bölünmesin; check-data doğrulasın
- [x] 4. Ana sayfa alt yazıları ("Yerler – 24 yıl", "Harita – Harita"): anlamlı alt yazılar; tüm alt yazılar 4 dilde kontrol edilsin
- [x] 5. Uygulama adı "Türkiye Cep Rehberi", tek bir config dosyasından değişebilsin: başlık, manifest, ikon, sekme başlığı, mağaza metinleri
- [x] 6. Sayfa geçişinde beyaz ekran yerine iskelet (skeleton) yükleme
- [x] 7. Döviz çevirici: sonuç giriş alanının üstünde ve büyük; yazarken anında hesap; klavye açıkken görünür; hızlı tutar butonları 10, 50, 100, 500

### Tasarım
- [ ] 8. Fotoğraflar (yer, şehir, yemek, rota): Pixabay API (`PIXABAY_API_KEY` ortam değişkeni) veya Wikimedia Commons serbest lisanslı; depoya indir, WebP'ye çevir, küçült; kaynaklar `KAYNAKLAR.md`'de; Google fotoğrafı yok
- [ ] 9. Ana sayfa: şehir fotoğraflı büyük üst alan + arama kutusu; "Hızlı erişim" ızgarası (Acil, Döviz, Sözlük, Yakınımda, Hava, Ulaşım); yatay kayan bölümler (Öne çıkan yerler, Bugün ne yapsam, Mutlaka dene: yemekler, Hazır rotalar)
- [ ] 10. Yer kartları: fotoğraf, başlık, tek satır özet, etiketler, mesafe (konum izni varsa)
- [ ] 11. Yer detayı: fotoğraf galerisi; "Google Haritalar'da yol tarifi" (koordinatla açılan bağlantı), Kaydet, Paylaş; ikonlu bilgi kutucukları (süre, en iyi zaman, giriş, ulaşım)
- [ ] 12. Cep sözlüğü: seçili dilde cümle, büyük Türkçe karşılığı, okunuşu, 🔊 sesli okuma (tr-TR), "Göster" (tam ekran büyük Türkçe yazı); diğer diller tek satıra sıkıştırılmaz
- [ ] 13. Hava: "Ne zaman gidilir" sayfasında bugünün hava durumu (Open-Meteo, anahtarsız); internet yoksa yalnızca aylık tablo
- [ ] 14. Yeni kolaylıklar
  - [ ] 14a. "Bugün açık mı / en iyi saat" etiketi (veri varsa; yoksa gösterilmez)
  - [ ] 14b. Taksi ücret tahmini (yaklaşık, resmî tarifeye bağlantı, tarihli)
  - [ ] 14c. Yazı büyütme ve karanlık mod ayarı "Daha fazla" içinde görünür
  - [ ] 14d. Paylaşılabilir rota bağlantısı
- [ ] 15. Tutarlı tasarım: tek renk paleti, tek yazı tipi ailesi, kartlarda aynı köşe yuvarlaklığı ve gölge, emoji yerine tek ikon seti (Lucide)
- [ ] Mağaza metinleri (kısa/uzun/anahtar kelime, 4 dil) ve ekran görüntüleri: yeni ad, çok şehirli kapsam ve yeni özelliklere göre yeniden (madde 5'in devamı; özellikler bitince)
- [ ] Faz sonu: build + test, PR, main'e birleştirme, yayın linki

## FAZ 11 – Üyelik, yönetim paneli, önerilen restoranlar ve turlar
Supabase adresi ve herkese açık (publishable) anahtar tek config dosyasında; gizli (secret/service_role) anahtar hiçbir yerde yok. Hiçbir işletme verisi uydurulmaz: içerik yalnızca yönetim panelinden girilir.

### Veritabanı
- [ ] 1. `supabase/kurulum.sql`: tablolar (isletmeler, profiller, favoriler, uye_indirimleri, tiklamalar, adminler), RLS kuralları, depolama kovası; tekrar çalıştırılabilir
- [ ] 2. README'ye telefondan adım adım kurulum (SQL Editor) ve ilk admin e-postasını ekleme

### Önerilen restoranlar ve turlar
- [ ] 3. Config dosyası + Supabase istemcisi (kütüphane yok, REST/Auth uç noktaları), çökmeyen çevrimdışı davranış ve son kaydedilen hal
- [ ] 4. "Restoranlar" ve "Turlar" ana bölümleri: alt menüde, ana sayfada, liste ve detay, "Anlaşmalı işletme" etiketi, puan/yorum yok
- [ ] 5. Butonlar: WhatsApp ile rezervasyon (tarih, saat, kişi, isim formu; TR mesaj + turist dili), Ara, Yol tarifi, Bilgi al
- [ ] 6. Tıklama sayacı (anonim): görüntülenme, WhatsApp, arama, yol tarifi

### Üyelik
- [ ] 7. E-posta (sihirli link) ve Google ile giriş; üyesiz tam kullanım; Google ayar adımları README'de; kayıtta açık onay kutusu
- [ ] 8. Profil (ad, ülke, dil), favoriler ve rotaların cihazlar arası eşitlenmesi, hesabı ve verileri silme
- [ ] 9. Üyelere özel indirim: QR/kısa kod, kullanım sayacı
- [ ] 10. Gizlilik politikası ve şartlar üyelik/veri işleme bilgisiyle güncellensin (4 dil)

### Yönetim paneli (/admin)
- [ ] 11. Yalnızca `adminler` tablosundaki e-postalar; telefona uygun tek sütun, büyük butonlar
- [ ] 12. İşletme listesi: ara, filtrele (restoran/tur, şehir, aktif); tek dokunuşla aktif/pasif ve öne çıkar
- [ ] 13. Ekle/düzenle formu: tüm alanlar, telefondan fotoğraf yükleme (küçült + WebP), haritadan konum seçme, önizleme
- [ ] 14. İstatistik: son 30 gün görüntülenme/WhatsApp/arama/yol tarifi, aylık rapor özeti (kopyalanabilir), üye sayısı ve indirim kodu kullanımı
- [ ] 15. Testler (360px, 4 dil), `DOGRULANACAK.md` ve "BENDEN BEKLENEN" (SQL çalıştırma, admin e-postası)
- [ ] Faz sonu: build + test, PR, main'e birleştirme, yayın linki
