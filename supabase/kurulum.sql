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
-- Güvenlik güncellemesi 001 – kuralları sıkılaştırır. MEVCUT VERİYİ SİLMEZ, değiştirmez.
-- Tekrar çalıştırılabilir (idempotent). Önce kurulum.sql (ve geri_bildirim.sql) çalıştırılmış olmalı.
-- Düzeltilenler:
--  1) Admin kontrolü artık yalnızca DOĞRULANMIŞ e-postaya bakar (auth.users.email_confirmed_at).
--  2) İndirim kodu tek kullanımlıktı ama kullanıcı kullanılmış kodu silip yenisini alabiliyordu → silme kapatıldı.
--  3) İndirim kodu biçimi sunucuda zorunlu; yalnızca görünen (aktif) işletme için kod alınabilir; kullanıldı işareti kullanıcıdan atılamaz.
--  4) Anonim tıklama sayacı: yalnızca görünen işletmeye yazılır ve işletme+olay başına dakikada en çok 60 kayıt (sel/sahte kayıt sınırı).
--  5) Yönetici fonksiyonları anonim kullanıcıya kapatıldı.
--  6) Fotoğraf kovası: en çok 5 MB, yalnızca görsel türleri.
--  7) Değerlendirmeler: herkese açık yorumlar kişi kimliği (user_id) olmadan "yorumlar" görünümünden okunur; tablo yalnızca sahibine ve yöneticiye açık;
--     yer_id biçim/uzunluk sınırı; kullanıcı başına en çok 300 değerlendirme.

-- 1) admin kontrolü
create or replace function public.ben_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.adminler a join auth.users u on lower(u.email) = lower(a.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;
grant execute on function public.ben_admin() to anon, authenticated;

-- 5) yönetici/hesap fonksiyonları yalnızca giriş yapmış kullanıcıya
revoke execute on function public.istatistik(integer) from public, anon;
revoke execute on function public.genel_ozet() from public, anon;
revoke execute on function public.hesabimi_sil() from public, anon;
grant execute on function public.istatistik(integer) to authenticated;
grant execute on function public.genel_ozet() to authenticated;
grant execute on function public.hesabimi_sil() to authenticated;

-- 2) + 3) indirim kodları
drop policy if exists indirim_sil on public.uye_indirimleri;
create policy indirim_sil on public.uye_indirimleri for delete
  using (public.ben_admin() or (auth.uid() = user_id and kullanildi_at is null));
drop policy if exists indirim_ekle on public.uye_indirimleri;
create policy indirim_ekle on public.uye_indirimleri for insert
  with check (auth.uid() = user_id and kullanildi_at is null and exists (select 1 from public.isletmeler i where i.id = isletme_id));
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'uye_indirimleri_kod_bicim') then
    alter table public.uye_indirimleri add constraint uye_indirimleri_kod_bicim check (kod ~ '^TCR-[A-HJ-NP-Z2-9]{6}$') not valid;
  end if;
end $$;

-- 4) tıklama sayacı
drop policy if exists tiklama_ekle on public.tiklamalar;
create policy tiklama_ekle on public.tiklamalar for insert to anon, authenticated
  with check (exists (select 1 from public.isletmeler i where i.id = isletme_id));
create or replace function public.tiklama_sinir() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.tiklamalar t where t.isletme_id = new.isletme_id and t.olay = new.olay and t.created_at > now() - interval '1 minute') >= 60 then
    return null; -- sınır aşıldı: kayıt sessizce atlanır
  end if;
  return new;
end $$;
drop trigger if exists tiklama_sinir_tg on public.tiklamalar;
create trigger tiklama_sinir_tg before insert on public.tiklamalar for each row execute function public.tiklama_sinir();

-- 6) fotoğraf kovası sınırları
update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'] where id = 'isletme-fotograflari';

-- 7) değerlendirmeler
drop policy if exists deger_oku on public.degerlendirmeler;
create policy deger_oku on public.degerlendirmeler for select using (auth.uid() = user_id or public.ben_admin());
create or replace view public.yorumlar as
  select yer_id, puan, yorum, created_at from public.degerlendirmeler where onayli and yorum is not null;
grant select on public.yorumlar to anon, authenticated;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'degerlendirmeler_yer_bicim') then
    alter table public.degerlendirmeler add constraint degerlendirmeler_yer_bicim check (yer_id ~ '^[a-z0-9-]{1,64}$') not valid;
  end if;
end $$;
create or replace function public.deger_sinir() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.degerlendirmeler d where d.user_id = new.user_id) >= 300 then raise exception 'limit'; end if;
  return new;
end $$;
drop trigger if exists deger_sinir_tg on public.degerlendirmeler;
create trigger deger_sinir_tg before insert on public.degerlendirmeler for each row execute function public.deger_sinir();

-- ===== guncelleme-002.sql =====
-- GÜNCELLEME 002 – Çok başlıklı yer puanı (manzara, fiyat/değer, temizlik, ulaşım, sakinlik). Metin yorum yok.
-- Veri SİLMEZ; tekrar çalıştırmak güvenlidir. Gerekli: kurulum.sql çalıştırılmış olmalı (ben_admin fonksiyonu).
-- Eski tek yıldızlı "degerlendirmeler" tablosu silinmez (verisi durur), yalnızca herkese kapatılır; uygulama artık "puanlar" tablosunu kullanır.

create table if not exists public.puanlar (
  id uuid primary key default gen_random_uuid(),
  yer_id text not null check (yer_id ~ '^[a-z0-9-]{1,64}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  manzara smallint check (manzara between 1 and 5),     -- güzellik / manzara
  deger smallint check (deger between 1 and 5),         -- fiyat / değer (ücretsiz yerlerde uygulama sormaz)
  temizlik smallint check (temizlik between 1 and 5),
  ulasim smallint check (ulasim between 1 and 5),       -- ulaşım kolaylığı
  sakin smallint check (sakin between 1 and 5),         -- kalabalık (5 = çok sakin)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (yer_id, user_id),
  check (manzara is not null or deger is not null or temizlik is not null or ulasim is not null or sakin is not null)
);
create index if not exists puanlar_yer on public.puanlar (yer_id);
alter table public.puanlar enable row level security;

-- Kullanıcı yalnızca kendi satırını görür/ekler/değiştirir/siler. Yönetici hepsini görür ve sıfırlayabilir. Anonim hiçbir şey okuyamaz.
drop policy if exists puan_oku on public.puanlar;
create policy puan_oku on public.puanlar for select using (auth.uid() = user_id or public.ben_admin());
drop policy if exists puan_ekle on public.puanlar;
create policy puan_ekle on public.puanlar for insert with check (auth.uid() = user_id);
drop policy if exists puan_guncelle on public.puanlar;
create policy puan_guncelle on public.puanlar for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists puan_sil on public.puanlar;
create policy puan_sil on public.puanlar for delete using (auth.uid() = user_id or public.ben_admin());

-- Hızlı tekrar gönderimi sınırla: aynı yer için 10 sn içinde ikinci değişiklik yok; dakikada en çok 20 yeni yer; kişi başı en çok 300 yer.
create or replace function public.puan_sinir() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.puanlar p where p.user_id = new.user_id) >= 300 then raise exception 'limit'; end if;
    if (select count(*) from public.puanlar p where p.user_id = new.user_id and p.created_at > now() - interval '1 minute') >= 20 then raise exception 'cok_hizli'; end if;
  else
    if old.updated_at > now() - interval '10 seconds' then raise exception 'cok_hizli'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists puan_sinir_tg on public.puanlar;
create trigger puan_sinir_tg before insert or update on public.puanlar for each row execute function public.puan_sinir();

-- Herkese açık özet (kişi bilgisi yok). Genel ortalama ve her başlık, en az 5 puan olmadan NULL döner.
create or replace function public.yer_puan_ozeti()
returns table (yer_id text, adet bigint, genel numeric, manzara numeric, deger numeric, temizlik numeric, ulasim numeric, sakin numeric)
language sql stable security definer set search_path = public as $$
  with t as (
    select p.yer_id, count(*) as n,
      avg((coalesce(p.manzara,0)+coalesce(p.deger,0)+coalesce(p.temizlik,0)+coalesce(p.ulasim,0)+coalesce(p.sakin,0))::numeric
          / ((p.manzara is not null)::int+(p.deger is not null)::int+(p.temizlik is not null)::int+(p.ulasim is not null)::int+(p.sakin is not null)::int)) as g,
      avg(p.manzara) as a1, count(p.manzara) as n1, avg(p.deger) as a2, count(p.deger) as n2,
      avg(p.temizlik) as a3, count(p.temizlik) as n3, avg(p.ulasim) as a4, count(p.ulasim) as n4, avg(p.sakin) as a5, count(p.sakin) as n5
    from public.puanlar p group by p.yer_id)
  select t.yer_id, t.n,
    case when t.n >= 5 then round(t.g, 1) end,
    case when t.n1 >= 5 then round(t.a1, 1) end, case when t.n2 >= 5 then round(t.a2, 1) end,
    case when t.n3 >= 5 then round(t.a3, 1) end, case when t.n4 >= 5 then round(t.a4, 1) end,
    case when t.n5 >= 5 then round(t.a5, 1) end
  from t;
$$;
grant execute on function public.yer_puan_ozeti() to anon, authenticated;

-- Yönetici: eşiksiz ham ortalamalar ve puan sayıları (başlık bazında)
create or replace function public.admin_puanlar()
returns table (yer_id text, adet bigint, genel numeric, manzara numeric, manzara_n bigint, deger numeric, deger_n bigint, temizlik numeric, temizlik_n bigint, ulasim numeric, ulasim_n bigint, sakin numeric, sakin_n bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ben_admin() then raise exception 'yetkisiz'; end if;
  return query select p.yer_id, count(*),
    round(avg((coalesce(p.manzara,0)+coalesce(p.deger,0)+coalesce(p.temizlik,0)+coalesce(p.ulasim,0)+coalesce(p.sakin,0))::numeric
      / ((p.manzara is not null)::int+(p.deger is not null)::int+(p.temizlik is not null)::int+(p.ulasim is not null)::int+(p.sakin is not null)::int)), 1),
    round(avg(p.manzara), 1), count(p.manzara), round(avg(p.deger), 1), count(p.deger), round(avg(p.temizlik), 1), count(p.temizlik),
    round(avg(p.ulasim), 1), count(p.ulasim), round(avg(p.sakin), 1), count(p.sakin)
  from public.puanlar p group by p.yer_id order by count(*) desc;
end $$;
revoke execute on function public.admin_puanlar() from public, anon;
grant execute on function public.admin_puanlar() to authenticated;

-- Yönetici: bir yerin tüm puanlarını sıfırla (şüpheli durumda; geri alınamaz, uygulamada onay sorulur)
create or replace function public.puanlari_sifirla(p_yer_id text) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.ben_admin() then raise exception 'yetkisiz'; end if;
  delete from public.puanlar where yer_id = p_yer_id;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.puanlari_sifirla(text) from public, anon;
grant execute on function public.puanlari_sifirla(text) to authenticated;

-- Eski tek yıldızlı sistem artık kullanılmıyor: verisi durur, ama herkese kapatılır (yorum metni yayınlanmaz).
do $$ begin
  if to_regclass('public.yorumlar') is not null then revoke select on public.yorumlar from anon, authenticated; end if;
  if to_regprocedure('public.yer_puanlari()') is not null then revoke execute on function public.yer_puanlari() from public, anon, authenticated; end if;
end $$;

-- ===== guncelleme-003.sql =====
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
