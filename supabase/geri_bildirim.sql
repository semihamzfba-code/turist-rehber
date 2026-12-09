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
