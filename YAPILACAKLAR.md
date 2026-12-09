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
