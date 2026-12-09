-- Türkiye Cep Rehberi – Supabase kurulumu.
-- Tekrar tekrar çalıştırılabilir (idempotent): zaten var olan tablo/politika/fonksiyon hata vermez.
-- Gizli anahtar içermez. Çalıştırma: supabase/README.md (Faz 11 bölümü) → "SQL Editor".

-- ============ 1) Yöneticiler ============
create table if not exists public.adminler (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.adminler enable row level security;

-- Giriş yapmış kullanıcı admin mi? (e-posta adminler tablosunda mı)
create or replace function public.ben_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.adminler a where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.ben_admin() to anon, authenticated;

-- adminler tablosunu yalnızca adminler okuyabilir/değiştirebilir (ilk admini SQL Editor ekler, bkz. README)
drop policy if exists adminler_oku on public.adminler;
create policy adminler_oku on public.adminler for select using (public.ben_admin());
drop policy if exists adminler_yaz on public.adminler;
create policy adminler_yaz on public.adminler for all using (public.ben_admin()) with check (public.ben_admin());

-- ============ 2) İşletmeler (restoran veya tur) ============
create table if not exists public.isletmeler (
  id uuid primary key default gen_random_uuid(),
  tur text not null check (tur in ('restoran', 'tur')),
  ad text not null,
  sehir text not null,
  semt text,
  kategori text,
  mutfak text,
  fiyat_seviyesi smallint check (fiyat_seviyesi between 1 and 4),
  calisma_saatleri text,
  fotograflar text[] not null default '{}' check (coalesce(array_length(fotograflar, 1), 0) <= 6),
  aciklama jsonb not null default '{}'::jsonb,        -- {"tr":"...","en":"...","de":"...","ru":"..."}; boş dil İngilizceye düşer
  one_cikan_yemekler text,                             -- satır satır
  telefon text,
  whatsapp text,                                       -- yalnızca rakam, ülke kodlu: 905xxxxxxxxx
  instagram text,
  web text,
  lat double precision,
  lng double precision,
  uye_indirimi jsonb not null default '{}'::jsonb,     -- üyelere özel indirim metni (4 dil)
  sira integer not null default 100,
  aktif boolean not null default true,
  one_cikan boolean not null default false,
  bitis date,
  -- tur alanları
  sure text,
  kalkis_saatleri text,
  toplama_bolgeleri text,
  fiyat numeric,
  fiyat_para text default 'EUR',
  fiyat_tarihi date,
  dahil jsonb not null default '{}'::jsonb,
  haric jsonb not null default '{}'::jsonb,
  iptal_kosulu jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists isletmeler_liste on public.isletmeler (tur, sehir, aktif, sira);
alter table public.isletmeler enable row level security;

drop policy if exists isletmeler_oku on public.isletmeler;
create policy isletmeler_oku on public.isletmeler for select
  using ((aktif and (bitis is null or bitis >= current_date)) or public.ben_admin());
drop policy if exists isletmeler_ekle on public.isletmeler;
create policy isletmeler_ekle on public.isletmeler for insert with check (public.ben_admin());
drop policy if exists isletmeler_guncelle on public.isletmeler;
create policy isletmeler_guncelle on public.isletmeler for update using (public.ben_admin()) with check (public.ben_admin());
drop policy if exists isletmeler_sil on public.isletmeler;
create policy isletmeler_sil on public.isletmeler for delete using (public.ben_admin());

create or replace function public.isletme_guncellendi() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists isletmeler_guncelle_tg on public.isletmeler;
create trigger isletmeler_guncelle_tg before update on public.isletmeler for each row execute function public.isletme_guncellendi();

-- ============ 3) Profiller ============
create table if not exists public.profiller (
  id uuid primary key references auth.users (id) on delete cascade,
  ad text,
  ulke text,
  dil text check (dil in ('en', 'de', 'ru', 'tr')),
  onay_tarihi timestamptz,                             -- kayıtta verilen açık onay
  created_at timestamptz not null default now()
);
alter table public.profiller enable row level security;
drop policy if exists profil_oku on public.profiller;
create policy profil_oku on public.profiller for select using (auth.uid() = id or public.ben_admin());
drop policy if exists profil_ekle on public.profiller;
create policy profil_ekle on public.profiller for insert with check (auth.uid() = id);
drop policy if exists profil_guncelle on public.profiller;
create policy profil_guncelle on public.profiller for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists profil_sil on public.profiller;
create policy profil_sil on public.profiller for delete using (auth.uid() = id);

-- ============ 4) Favoriler ve rota (tüm cihazlarda) ============
create table if not exists public.favoriler (
  user_id uuid primary key references auth.users (id) on delete cascade,
  yerler text[] not null default '{}',
  rota text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.favoriler enable row level security;
drop policy if exists favori_oku on public.favoriler;
create policy favori_oku on public.favoriler for select using (auth.uid() = user_id);
drop policy if exists favori_ekle on public.favoriler;
create policy favori_ekle on public.favoriler for insert with check (auth.uid() = user_id);
drop policy if exists favori_guncelle on public.favoriler;
create policy favori_guncelle on public.favoriler for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists favori_sil on public.favoriler;
create policy favori_sil on public.favoriler for delete using (auth.uid() = user_id);

-- ============ 5) Üye indirimleri (kısa kod / QR) ============
create table if not exists public.uye_indirimleri (
  id uuid primary key default gen_random_uuid(),
  isletme_id uuid not null references public.isletmeler (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kod text not null unique,
  created_at timestamptz not null default now(),
  kullanildi_at timestamptz,
  unique (isletme_id, user_id)
);
alter table public.uye_indirimleri enable row level security;
drop policy if exists indirim_oku on public.uye_indirimleri;
create policy indirim_oku on public.uye_indirimleri for select using (auth.uid() = user_id or public.ben_admin());
drop policy if exists indirim_ekle on public.uye_indirimleri;
create policy indirim_ekle on public.uye_indirimleri for insert with check (auth.uid() = user_id);
drop policy if exists indirim_guncelle on public.uye_indirimleri;
create policy indirim_guncelle on public.uye_indirimleri for update using (public.ben_admin()) with check (public.ben_admin());
drop policy if exists indirim_sil on public.uye_indirimleri;
create policy indirim_sil on public.uye_indirimleri for delete using (auth.uid() = user_id or public.ben_admin());

-- ============ 6) Tıklamalar (anonim sayaç; kişi bilgisi tutulmaz) ============
create table if not exists public.tiklamalar (
  id bigint generated always as identity primary key,
  isletme_id uuid not null references public.isletmeler (id) on delete cascade,
  olay text not null check (olay in ('goruntuleme', 'whatsapp', 'arama', 'yol_tarifi', 'bilgi', 'rezervasyon')),
  created_at timestamptz not null default now()
);
create index if not exists tiklamalar_isletme on public.tiklamalar (isletme_id, created_at);
alter table public.tiklamalar enable row level security;
drop policy if exists tiklama_ekle on public.tiklamalar;
create policy tiklama_ekle on public.tiklamalar for insert to anon, authenticated with check (true);
drop policy if exists tiklama_oku on public.tiklamalar;
create policy tiklama_oku on public.tiklamalar for select using (public.ben_admin());

-- ============ 7) Yönetim paneli için özetler (yalnızca adminler) ============
create or replace function public.istatistik(gun integer default 30)
returns table (isletme_id uuid, ad text, tur text, goruntuleme bigint, whatsapp bigint, arama bigint, yol_tarifi bigint, bilgi bigint, rezervasyon bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ben_admin() then raise exception 'yetkisiz'; end if;
  return query
    select i.id, i.ad, i.tur,
      count(*) filter (where t.olay = 'goruntuleme'), count(*) filter (where t.olay = 'whatsapp'),
      count(*) filter (where t.olay = 'arama'), count(*) filter (where t.olay = 'yol_tarifi'),
      count(*) filter (where t.olay = 'bilgi'), count(*) filter (where t.olay = 'rezervasyon')
    from public.isletmeler i
    left join public.tiklamalar t on t.isletme_id = i.id and t.created_at >= now() - make_interval(days => gun)
    group by i.id, i.ad, i.tur order by i.ad;
end $$;
grant execute on function public.istatistik(integer) to authenticated;

create or replace function public.genel_ozet()
returns table (uye_sayisi bigint, indirim_kodu bigint, indirim_kullanildi bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ben_admin() then raise exception 'yetkisiz'; end if;
  return query select (select count(*) from public.profiller), (select count(*) from public.uye_indirimleri),
    (select count(*) from public.uye_indirimleri where kullanildi_at is not null);
end $$;
grant execute on function public.genel_ozet() to authenticated;

-- ============ 8) Hesabı ve tüm verileri sil ============
create or replace function public.hesabimi_sil() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'giriş gerekli'; end if;
  delete from auth.users where id = auth.uid();   -- profil, favoriler ve indirim kodları zincirleme silinir
end $$;
grant execute on function public.hesabimi_sil() to authenticated;

-- ============ 9) Fotoğraf kovası ============
insert into storage.buckets (id, name, public) values ('isletme-fotograflari', 'isletme-fotograflari', true)
on conflict (id) do nothing;
drop policy if exists foto_oku on storage.objects;
create policy foto_oku on storage.objects for select using (bucket_id = 'isletme-fotograflari');
drop policy if exists foto_ekle on storage.objects;
create policy foto_ekle on storage.objects for insert to authenticated with check (bucket_id = 'isletme-fotograflari' and public.ben_admin());
drop policy if exists foto_guncelle on storage.objects;
create policy foto_guncelle on storage.objects for update to authenticated using (bucket_id = 'isletme-fotograflari' and public.ben_admin());
drop policy if exists foto_sil on storage.objects;
create policy foto_sil on storage.objects for delete to authenticated using (bucket_id = 'isletme-fotograflari' and public.ben_admin());
-- Yer değerlendirmeleri (yıldız + isteğe bağlı yorum). Tekrar çalıştırılabilir (idempotent).
-- Gerekli: önce kurulum.sql çalıştırılmış olmalı (ben_admin fonksiyonu).

create table if not exists public.degerlendirmeler (
  id uuid primary key default gen_random_uuid(),
  yer_id text not null,                                  -- uygulamadaki yer kimliği (örn. "kaleici")
  user_id uuid not null references auth.users (id) on delete cascade,
  puan smallint not null check (puan between 1 and 5),
  yorum text check (yorum is null or char_length(yorum) <= 500),
  dil text check (dil in ('en', 'de', 'ru', 'tr')),
  onayli boolean not null default false,                  -- yorum, yönetici onayından sonra herkese görünür
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (yer_id, user_id)
);
create index if not exists degerlendirmeler_yer on public.degerlendirmeler (yer_id, onayli);
alter table public.degerlendirmeler enable row level security;

drop policy if exists deger_oku on public.degerlendirmeler;
create policy deger_oku on public.degerlendirmeler for select using (onayli or auth.uid() = user_id or public.ben_admin());
drop policy if exists deger_ekle on public.degerlendirmeler;
create policy deger_ekle on public.degerlendirmeler for insert with check (auth.uid() = user_id and onayli = false);
drop policy if exists deger_guncelle on public.degerlendirmeler;
create policy deger_guncelle on public.degerlendirmeler for update
  using (auth.uid() = user_id or public.ben_admin())
  with check ((auth.uid() = user_id and onayli = false) or public.ben_admin());
drop policy if exists deger_sil on public.degerlendirmeler;
create policy deger_sil on public.degerlendirmeler for delete using (auth.uid() = user_id or public.ben_admin());

-- Herkese açık özet: yer başına ortalama ve oy sayısı (kişi bilgisi içermez)
create or replace function public.yer_puanlari()
returns table (yer_id text, ortalama numeric, adet bigint)
language sql stable security definer set search_path = public as $$
  select d.yer_id, round(avg(d.puan)::numeric, 1), count(*) from public.degerlendirmeler d group by d.yer_id;
$$;
grant execute on function public.yer_puanlari() to anon, authenticated;
