-- GÜNCELLEME 003 – Etkinlik takvimi, profilde otel konumu, yeni diller (pl, uk, ar, nl).
-- Veri SİLMEZ; tekrar çalıştırmak güvenlidir. Gerekli: kurulum.sql çalıştırılmış olmalı (ben_admin fonksiyonu ve profiller tablosu).

-- 1) Üyenin kaydettiği otel konumu (yalnızca kendisi görür; profil politikaları zaten böyle)
alter table public.profiller add column if not exists otel jsonb;

-- 2) Profildeki dil seçimi yeni dilleri de kabul etsin
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.profiller'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%dil%' loop
    execute format('alter table public.profiller drop constraint %I', c);
  end loop;
  alter table public.profiller add constraint profiller_dil_check check (dil is null or dil in ('en', 'de', 'ru', 'tr', 'pl', 'uk', 'ar', 'nl'));
end $$;

-- 3) Etkinlikler (herkes yalnızca AKTİF ve bitmemiş etkinlikleri okur; yazma yalnızca yöneticiye açık)
create table if not exists public.etkinlikler (
  id uuid primary key default gen_random_uuid(),
  ad text not null check (char_length(ad) between 2 and 140),
  sehir text not null check (sehir ~ '^[a-z0-9-]{2,40}$'),
  mekan text check (mekan is null or char_length(mekan) <= 160),
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  baslangic date not null,
  bitis date not null,
  saat text check (saat is null or saat ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),   -- örn. 20:30 (boşsa tüm gün)
  kategori text not null check (kategori in ('konser', 'festival', 'spor', 'sergi', 'pazar')),
  aciklama jsonb not null default '{}'::jsonb,                                  -- {"tr": "...", "en": "...", "de": "...", "ru": "..."}
  fotograf text check (fotograf is null or fotograf ~ '^https://'),
  resmi_link text check (resmi_link is null or resmi_link ~ '^https://'),        -- resmî bilgi sayfası
  bilet_link text check (bilet_link is null or bilet_link ~ '^https://'),
  aktif boolean not null default true,
  ornek boolean not null default false,                                          -- true: yapıyı göstermek için örnek kayıt (uygulamada "örnek" etiketi çıkar)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (bitis >= baslangic)
);
create index if not exists etkinlikler_tarih on public.etkinlikler (aktif, bitis, baslangic);
alter table public.etkinlikler enable row level security;

drop policy if exists etk_oku on public.etkinlikler;
create policy etk_oku on public.etkinlikler for select using ((aktif and bitis >= current_date) or public.ben_admin());
drop policy if exists etk_ekle on public.etkinlikler;
create policy etk_ekle on public.etkinlikler for insert with check (public.ben_admin());
drop policy if exists etk_guncelle on public.etkinlikler;
create policy etk_guncelle on public.etkinlikler for update using (public.ben_admin()) with check (public.ben_admin());
drop policy if exists etk_sil on public.etkinlikler;
create policy etk_sil on public.etkinlikler for delete using (public.ben_admin());

create or replace function public.etk_guncelle_tg() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists etk_guncelle_trg on public.etkinlikler;
create trigger etk_guncelle_trg before update on public.etkinlikler for each row execute function public.etk_guncelle_tg();

-- 4) İki ÖRNEK kayıt: yalnızca yapıyı göstermek için, PASİF eklenir (uygulamada görünmez; panelde görürsünüz).
--    Gerçek bir etkinlik değildir; silebilir ya da düzenleyip kullanabilirsiniz.
insert into public.etkinlikler (ad, sehir, mekan, lat, lng, baslangic, bitis, saat, kategori, aciklama, aktif, ornek)
select 'Örnek konser (gerçek değil)', 'antalya', 'Örnek mekan', 36.8841, 30.7056, date '2099-07-01', date '2099-07-01', '21:00', 'konser',
  '{"tr": "Bu bir örnek kayıttır; gerçek bir etkinlik değildir.", "en": "This is a sample entry, not a real event.", "de": "Dies ist ein Beispieleintrag, keine echte Veranstaltung.", "ru": "Это пример записи, а не реальное событие."}'::jsonb, false, true
where not exists (select 1 from public.etkinlikler where ornek and kategori = 'konser');
insert into public.etkinlikler (ad, sehir, mekan, baslangic, bitis, kategori, aciklama, aktif, ornek)
select 'Örnek yerel pazar (gerçek değil)', 'antalya', 'Örnek meydan', date '2099-07-01', date '2099-07-31', 'pazar',
  '{"tr": "Bu bir örnek kayıttır; gerçek bir etkinlik değildir.", "en": "This is a sample entry, not a real event.", "de": "Dies ist ein Beispieleintrag, keine echte Veranstaltung.", "ru": "Это пример записи, а не реальное событие."}'::jsonb, false, true
where not exists (select 1 from public.etkinlikler where ornek and kategori = 'pazar');
