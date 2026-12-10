-- GÜNCELLEME 004 – Admin: içerik ve fotoğraf yönetimi (fotoğraflar, yeni/düzenlenmiş yemek-yer metinleri).
-- Veri SİLMEZ; tekrar çalıştırmak güvenlidir. Gerekli: kurulum.sql çalıştırılmış olmalı (ben_admin fonksiyonu, isletme-fotograflari kovası).

-- 1) Fotoğraflar. Bir satır = bir öğenin (yer / yemek / içecek / rota) bir fotoğrafı.
--    varsayilan = true olan satır, uygulamadaki YERLEŞİK fotoğrafın ayarıdır (sırası, açıklaması, kaynağı, gizli mi); url taşımaz.
create table if not exists public.icerik_fotograflari (
  id uuid primary key default gen_random_uuid(),
  tur text not null check (tur in ('yer', 'yemek', 'icecek', 'rota')),
  oge_id text not null check (oge_id ~ '^[a-z0-9-]{1,80}$'),
  sehir text check (sehir is null or sehir ~ '^[a-z0-9-]{2,40}$'),
  varsayilan boolean not null default false,
  gizli boolean not null default false,                       -- yalnızca varsayılan fotoğraf için: uygulamada gizle
  url text check (url is null or url ~ '^https://'),
  thumb text check (thumb is null or thumb ~ '^https://'),    -- küçük sürüm (kartlar için)
  sira integer not null default 100,                          -- küçük olan önce; ilk fotoğraf kapaktır
  aciklama jsonb not null default '{}'::jsonb,                -- {"tr": "...", "en": "...", "de": "..."}; boş dil İngilizceye düşer
  kaynak_turu text not null default 'diger' check (kaynak_turu in
    ('kendi', 'yapay-zeka', 'unsplash', 'pexels', 'pixabay', 'wikimedia', 'isletme', 'diger')),
  kaynak_link text check (kaynak_link is null or kaynak_link ~ '^https://'),
  fotografci text check (fotografci is null or char_length(fotografci) <= 120),
  lisans text check (lisans is null or char_length(lisans) <= 60),
  izin text not null default 'kontrol' check (izin in ('izinli', 'serbest', 'kontrol')),
  yayin boolean not null default true,                        -- false: yalnızca yöneticiler görür
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (varsayilan or url is not null),
  check (jsonb_typeof(aciklama) = 'object' and char_length(aciklama::text) <= 4000)
);
create unique index if not exists icerik_foto_varsayilan on public.icerik_fotograflari (tur, oge_id) where varsayilan;
create index if not exists icerik_foto_oge on public.icerik_fotograflari (tur, oge_id, sira);
create index if not exists icerik_foto_izin on public.icerik_fotograflari (izin) where izin = 'kontrol';

-- 2) Güvenlik (RLS): herkes yalnızca YAYINDAKİ satırları okur; yazma yalnızca yöneticiye açık.
alter table public.icerik_fotograflari enable row level security;
drop policy if exists icfoto_oku on public.icerik_fotograflari;
create policy icfoto_oku on public.icerik_fotograflari for select using (yayin or public.ben_admin());
drop policy if exists icfoto_ekle on public.icerik_fotograflari;
create policy icfoto_ekle on public.icerik_fotograflari for insert with check (public.ben_admin());
drop policy if exists icfoto_guncelle on public.icerik_fotograflari;
create policy icfoto_guncelle on public.icerik_fotograflari for update using (public.ben_admin()) with check (public.ben_admin());
drop policy if exists icfoto_sil on public.icerik_fotograflari;
create policy icfoto_sil on public.icerik_fotograflari for delete using (public.ben_admin());

create or replace function public.icerik_guncelle_tg() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists icfoto_guncelle_trg on public.icerik_fotograflari;
create trigger icfoto_guncelle_trg before update on public.icerik_fotograflari for each row execute function public.icerik_guncelle_tg();

-- 3) Fotoğraf kovası: yükleme yalnızca yöneticiye açık (kurulum.sql'de var), en çok 5 MB. Burada yeniden garanti edilir.
update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']
  where id = 'isletme-fotograflari';

-- 4) Panelden eklenen YENİ yemek/içecek/yerler ve düzenlenen metinler.
--    ozel = true : yeni öğe (o şehre eklenir). ozel = false : mevcut öğenin metin değişikliği (yalnızca değişen alanlar `veri` içinde,
--    varsayılanın yerine geçer; satırı silmek = "Varsayılana dön").
create table if not exists public.icerik_ogeleri (
  id uuid primary key default gen_random_uuid(),
  tur text not null check (tur in ('yer', 'yemek', 'icecek')),
  sehir text not null check (sehir ~ '^[a-z0-9-]{2,40}$'),
  oge_id text not null check (oge_id ~ '^[a-z0-9-]{1,80}$'),
  ozel boolean not null default false,
  veri jsonb not null default '{}'::jsonb,        -- ad, kategori, ozet, aciklama, etiketler, fiyat, konum, giriş, en iyi zaman… (çok dilli alanlar {tr, en, de, ru, pl, uk, ar, nl})
  yayin boolean not null default true,            -- false: yalnızca yöneticiler görür
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tur, sehir, oge_id),
  check (jsonb_typeof(veri) = 'object' and char_length(veri::text) <= 20000)
);
create index if not exists icerik_oge_sehir on public.icerik_ogeleri (sehir, tur) where yayin;

alter table public.icerik_ogeleri enable row level security;
drop policy if exists icoge_oku on public.icerik_ogeleri;
create policy icoge_oku on public.icerik_ogeleri for select using (yayin or public.ben_admin());
drop policy if exists icoge_ekle on public.icerik_ogeleri;
create policy icoge_ekle on public.icerik_ogeleri for insert with check (public.ben_admin());
drop policy if exists icoge_guncelle on public.icerik_ogeleri;
create policy icoge_guncelle on public.icerik_ogeleri for update using (public.ben_admin()) with check (public.ben_admin());
drop policy if exists icoge_sil on public.icerik_ogeleri;
create policy icoge_sil on public.icerik_ogeleri for delete using (public.ben_admin());

drop trigger if exists icoge_guncelle_trg on public.icerik_ogeleri;
create trigger icoge_guncelle_trg before update on public.icerik_ogeleri for each row execute function public.icerik_guncelle_tg();
