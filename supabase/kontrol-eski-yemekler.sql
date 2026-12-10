-- KONTROL (yalnızca OKUR, hiçbir şeyi değiştirmez/silmez): yemek-içecek bölümü yenilendi; eski yemek kimlikleri uygulamadan kalktı.
-- Panelden eski yemeklere eklenmiş fotoğraf veya düzenlenmiş metin var mı? Varsa uygulama onları zaten göstermez (kimlik artık yok); silinmediler.
-- Supabase → SQL Editor'e yapıştırıp Run edin. Üç sonuç tablosu gelir; boşsa o türde kayıt yoktur.

-- 1) Eski yemek/içeceklere eklenmiş fotoğraflar (uygulamada gizli)
select 'foto' as tur, oge_id, sehir, varsayilan, yayin, url, created_at
from public.icerik_fotograflari
where tur in ('yemek', 'icecek') and oge_id in ('aegean-herbs', 'ayran-tea', 'baklava', 'balik-ekmek', 'borek', 'boyoz', 'gozleme', 'grilled-fish', 'hibes', 'kayseri-manti', 'kumru', 'lokma', 'lokum', 'mandalina', 'manti', 'menemen', 'mercimek-corbasi', 'meze', 'midye-dolma', 'orange-juice', 'otlar', 'piyaz', 'simit', 'sis-kofte', 'sutlac', 'testi-kebabi')
order by oge_id, created_at;

-- 2) Eski yemeklerin düzenlenmiş metinleri (ozel = false → uygulamada gizli)
select 'metin' as tur, oge_id, sehir, ozel, yayin, left(veri::text, 120) as veri_basi, created_at
from public.icerik_ogeleri
where tur in ('yemek', 'icecek') and ozel = false and oge_id in ('aegean-herbs', 'ayran-tea', 'baklava', 'balik-ekmek', 'borek', 'boyoz', 'gozleme', 'grilled-fish', 'hibes', 'kayseri-manti', 'kumru', 'lokma', 'lokum', 'mandalina', 'manti', 'menemen', 'mercimek-corbasi', 'meze', 'midye-dolma', 'orange-juice', 'otlar', 'piyaz', 'simit', 'sis-kofte', 'sutlac', 'testi-kebabi')
order by oge_id;

-- 3) Panelden daha önce eklenmiş YENİ yemek/içecekler (ozel = true): bunlar uygulamada görünmeye devam eder; istemezseniz panelden yayından kaldırın.
select 'yeni-yemek' as tur, oge_id, sehir, tur as yemek_turu, yayin, veri->'name'->>'tr' as ad, created_at
from public.icerik_ogeleri
where tur in ('yemek', 'icecek') and ozel = true
order by sehir, oge_id;
