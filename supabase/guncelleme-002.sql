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
