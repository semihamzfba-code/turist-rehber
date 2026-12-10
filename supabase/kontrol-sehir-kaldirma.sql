-- KONTROL (yalnızca OKUR, hiçbir şeyi değiştirmez/silmez): Pamukkale ve Fethiye uygulamadan kaldırıldı.
-- Bu iki şehre ait kayıt veritabanında kaldı mı? Her satır: tablo + adet. Adet 0 ise o tabloda kayıt yoktur.
-- Kayıt varsa uygulama onları zaten göstermez (şehir listesinde olmadığı için süzülür); silmek isterseniz karar sizindir.
-- Supabase → SQL Editor'e yapıştırıp Run edin. Sonuç tek tablo olarak gelir.

with sehirler(s) as (values ('pamukkale'), ('fethiye')),
yerler(y) as (values ('amyntas-tombs'), ('babadag-paragliding'), ('butterfly-valley'), ('cleopatra-pool'), ('denizli'), ('fethiye-harbour'), ('hierapolis'), ('karahayit'),
  ('kayakoy'), ('laodikeia'), ('oludeniz-beach'), ('pamukkale-village'), ('saklikent-gorge'), ('tlos'), ('travertines'), ('twelve-islands'))
select 'isletmeler (işletme)' as tablo, count(*) as adet from public.isletmeler where sehir in (select s from sehirler)
union all select 'etkinlikler (etkinlik)', count(*) from public.etkinlikler where sehir in (select s from sehirler)
union all select 'icerik_ogeleri (yeni/düzenlenmiş yer-yemek metni)', count(*) from public.icerik_ogeleri where sehir in (select s from sehirler)
union all select 'icerik_fotograflari (şehir alanı)', count(*) from public.icerik_fotograflari where sehir in (select s from sehirler)
union all select 'icerik_fotograflari (kaldırılan yer/yemek kimliği)', count(*) from public.icerik_fotograflari
  where (tur = 'yer' and oge_id in (select y from yerler))
     or (tur in ('yemek', 'icecek') and oge_id in ('alabalik', 'denizli-kebab', 'fish-market', 'pine-honey', 'tirit', 'village-breakfast'))
union all select 'puanlar (kaldırılan yerlere verilen puan)', count(*) from public.puanlar where yer_id in (select y from yerler)
union all select 'degerlendirmeler (eski tek yıldız tablosu)', count(*) from public.degerlendirmeler where yer_id in (select y from yerler)
union all select 'favoriler (kaldırılan yeri favorilerinde tutan üye)', count(*) from public.favoriler where yerler && array(select y from yerler) or rota && array(select y from yerler)
order by 1;

-- Ayrıntı isterseniz (işletme adları):
-- select id, ad, tur, sehir, aktif from public.isletmeler where sehir in ('pamukkale', 'fethiye') order by sehir, ad;
-- select id, ad, sehir, baslangic from public.etkinlikler where sehir in ('pamukkale', 'fethiye') order by baslangic;
