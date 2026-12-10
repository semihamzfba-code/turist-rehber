# Supabase kurulumu (telefondan, adım adım)

Uygulama Supabase olmadan da çalışır. Bu adımları yaptığınızda: üyelik (e-posta ile giriş), önerilen restoranlar/turlar, yönetim paneli ve tıklama sayaçları açılır. Gizli anahtar gerekmez; koddaki `SUPABASE_URL` ve `SUPABASE_PUBLISHABLE_KEY` herkese açık değerlerdir (`public/js/config.js`).

## 1) Tabloları kur (bir kez; tekrar çalıştırmak güvenlidir)
1. Telefonda tarayıcıdan https://supabase.com/dashboard adresini açın, giriş yapın, projeyi seçin (`ebwwfyjpfvmlavymrcha`).
2. Sol menü (☰) → **SQL Editor** → **New query**.
3. GitHub'da bu depodaki `supabase/kurulum.sql` dosyasını açın → **Raw** → tüm metni seçip kopyalayın.
4. SQL Editor'a yapıştırın → **Run** (sağ alttaki yeşil düğme). "Success. No rows returned" görmelisiniz.
5. Hata görürseniz: hata satırını `ILERLEME.md` altına yazıp bana iletin; script tekrar çalıştırılabilir olduğu için baştan çalıştırmak zarar vermez.

## 2) İlk yönetici (admin) e-postanızı ekleyin
1. SQL Editor → **New query**.
2. Şunu yazın (kendi e-postanızla değiştirin, küçük harfle):
   ```sql
   insert into public.adminler (email) values ('sizin-adresiniz@ornek.com') on conflict do nothing;
   ```
3. **Run**.
4. Uygulamada **Daha fazla → Üyelik** → aynı e-posta ile giriş yapın (sihirli link gelir). Girişten sonra sayfada **Yönetim paneli** düğmesi çıkar (adres: `…/#/admin`).
5. Başka admin eklemek için aynı SQL'i başka e-postayla çalıştırın. Çıkarmak için: `delete from public.adminler where email = '...';`

## 3) Giriş bağlantısı (sihirli link) için adres izni
1. Supabase → **Authentication** → **URL Configuration**.
2. **Site URL**: `https://semihamzfba-code.github.io/turist-rehber/`
3. **Redirect URLs** listesine aynı adresi (sonunda `/` ile) ekleyin; yerel deneme için `http://localhost:8080/` da ekleyebilirsiniz. **Save**.
4. **Authentication → Providers → Email** açık olmalı (varsayılan açıktır). "Confirm email" açık kalabilir.
5. Not: Supabase'in ücretsiz e-posta gönderimi saatte az sayıda mesajla sınırlıdır; yoğun kullanımda **Authentication → SMTP Settings** bölümünden kendi e-posta sağlayıcınızı bağlayın.

## 4) Google ile giriş (isteğe bağlı; ayarlanana kadar uygulamada gizli)
1. https://console.cloud.google.com → proje oluşturun/seçin → **APIs & Services → OAuth consent screen**: uygulama adı "Türkiye Cep Rehberi", destek e-postanız, **Authorized domains**: `supabase.co`. Kaydedin ve **Publish app** (Production) yapın.
2. **Credentials → Create credentials → OAuth client ID** → türü **Web application**.
3. **Authorized redirect URIs**: `https://ebwwfyjpfvmlavymrcha.supabase.co/auth/v1/callback`
4. Oluşan **Client ID** ve **Client secret** değerlerini kopyalayın (sohbete/depoya yazmayın).
5. Supabase → **Authentication → Providers → Google** → **Enable** → Client ID ve Client secret'i yapıştırın → **Save**.
6. Son adım: `public/js/config.js` içinde `GOOGLE_LOGIN_ENABLED = true` yapın (GitHub'da dosyayı düzenleyip commit edebilirsiniz) — düğme o zaman görünür.

## 5) Restoran/tur ekleme
Yönetim paneli (`#/admin`) → **+ Yeni ekle**: alanları doldurun, telefondan fotoğraf seçin (otomatik küçültülür, WebP), haritaya dokunarak konum işaretleyin, **Kaydet**. Türkçe açıklama zorunludur; boş bıraktığınız dil İngilizceye düşer. Listede **Aktif/Pasif** ve **Öne çıkar** tek dokunuşla değişir. Önerilenlerde hiçbir işletme, puan veya yorum uydurulmaz: yalnızca panelden eklediğiniz işletmeler görünür.

## 6) İstatistik ve aylık rapor
Panel → **İstatistik**: işletme başına son 30 gün görüntülenme, WhatsApp, arama, yol tarifi ve bilgi tıklamaları (anonim), üye sayısı ve indirim kodu kullanımı. Her işletmede **Aylık rapor özetini kopyala** düğmesi, işletmeye WhatsApp'tan gönderebileceğiniz metni panoya alır. Sayılar tıklamadır; gerçek rezervasyon/satış değildir.
İndirim kodu doğrulama: işletmeye gelen müşteri "TCR-XXXXXX" kodunu gösterir; panelde **Kod doğrulama** kutusuna yazıp işaretleyin (aynı kod tekrar kullanılamaz).

## 7) Yer puanları (çok başlıklı yıldız, metin yorum yok)
- Çalıştırılacak dosya: **`supabase/guncelleme-002.sql`** (tekrar çalıştırmak güvenli; veri silmez). Yeni kurulumlarda `kurulum.sql` bunu zaten içerir.
- Üyeler her gezi yerine tek form doldurur (sonradan değiştirebilir): Manzara, Fiyat/değer (ücretsiz giriş olan yerlerde sorulmaz), Temizlik, Ulaşım, Sakinlik (5 = çok sakin). En az 1 başlık yeterli. Anlaşmalı restoran/turlarda puan yoktur.
- Genel ortalama ve her başlığın ortalaması, **en az 5 puan** toplanınca görünür. Yer listesinde "En güzel manzara / En iyi fiyat-değer / En temiz / En sakin" sıralaması yalnızca o başlıkta ≥5 puanı olan yerleri gösterir.
- Panel → **Puanlar**: her yer için başlık bazında ortalama ve puan sayısı; şüpheli durumda **Puanları sıfırla** (onay sorar, geri alınamaz).
- Aynı yerde 10 saniye içinde ikinci değişiklik ve dakikada 20'den fazla yeni yer puanı engellenir.

## 8) Güvenlik güncellemesi (`guncelleme-001.sql`) – telefondan nasıl çalıştırılır
Veri **silmez**; tekrar çalıştırmak güvenlidir. Sıra: önce (henüz çalıştırmadıysanız) `geri_bildirim.sql`, sonra `guncelleme-001.sql`.
1. Telefonda GitHub'da depoyu açın → `supabase` klasörü → `guncelleme-001.sql` → sağ üstte **Raw** → metni **tümünü seç → Kopyala**.
2. Supabase'te projenize girin → sol menü **SQL Editor** → **New query** → yapıştırın → **Run**.
3. "Success. No rows returned" görürseniz tamamdır. Hata görürseniz ekran görüntüsünü gönderin.

## Güvenlik özeti
- Herkes yalnızca **aktif** ve süresi dolmamış işletmeleri okuyabilir; ekleme/düzenleme/silme ve fotoğraf yükleme yalnızca `adminler` tablosundaki e-postalara açıktır (Row Level Security).
- Kullanıcı yalnızca kendi profilini, favorilerini ve indirim kodlarını görür.
- `tiklamalar` tablosuna herkes yalnızca satır ekleyebilir, okuyamaz; kişisel veri tutulmaz.
- **Hesabı sil** düğmesi `hesabimi_sil()` fonksiyonuyla hesabı ve bağlı tüm verileri siler.

## 8b) Etkinlik takvimi (Faz 13b)
- Çalıştırılacak dosya: **`supabase/guncelleme-003.sql`** (tekrar çalıştırmak güvenli; veri silmez). Yeni kurulumlarda `kurulum.sql` bunu zaten içerir.
- Herkes yalnızca **aktif** etkinlikleri okur; yalnızca admin yazar. Panel → **Etkinlikler** → Yeni etkinlik (ad, şehir, mekan, tarih/saat, kategori, 4 dilde açıklama, fotoğraf, resmî bilgi/bilet linki, aktif/pasif). Telefondan fotoğraf seçilince otomatik küçültülür.
- İki "örnek" kayıt pasif gelir (2099 tarihli); gerçek etkinlikleri kendin ekle, tarihleri resmî siteden doğrula.

## 8c. Güncelleme 004 – İçerik ve fotoğraf yönetimi (tek dosya, 82 satır)
1. Supabase → SQL Editor → New query.
2. `supabase/guncelleme-004.sql` içeriğini yapıştır → Run ("Success" yazmalı). Tekrar çalıştırmak güvenlidir; veri silmez.
3. İki tablo kurar: `icerik_fotograflari` (fotoğraf, açıklama, kaynak, izin durumu, sıra) ve `icerik_ogeleri` (panelden eklenen yeni yemek/içecek/yerler ve değiştirilen metinler). Herkes yalnızca yayındaki satırları okur; yazma yalnızca `ben_admin()` (yönetici) içindir. Fotoğraflar mevcut `isletme-fotograflari` kovasına yüklenir (yalnızca yönetici, en çok 5 MB).
4. Panel: uygulamada Daha fazla → Üyelik → giriş → Yönetim → "İçerik ve fotoğraf".

## 8d. Güncelleme 005 – Şehir yönetimi (tek dosya, 39 satır)
1. Supabase → SQL Editor → New query.
2. `supabase/guncelleme-005.sql` içeriğini yapıştır → Run ("Success" yazmalı). Tekrar çalıştırmak güvenlidir; veri silmez.
3. `sehir_ayarlari` tablosunu kurar (şehir, yayında mı, sıra). Herkes okur (uygulama şehir listesini buradan alır); yazma yalnızca `ben_admin()` (yönetici) içindir (RLS). Tablo yoksa ya da internet yoksa uygulama son bilinen listeyi, o da yoksa uygulamayla gelen listeyi kullanır.
4. Panel: Yönetim → "Şehirler": Yayında/Gizli anahtarı, ▲▼ ile sıra. Gizli şehrin içerikleri silinmez; tekrar yayına alınca geri gelir.

## 8e. Pamukkale ve Fethiye kaldırıldı – kontrol sorgusu
- `supabase/kontrol-sehir-kaldirma.sql` yalnızca OKUR (SELECT): bu iki şehre ait işletme, etkinlik, içerik, fotoğraf, puan ve favori kaydı kaldı mı gösterir. Hiçbir şeyi silmez; kayıt varsa uygulama onları zaten göstermez.

