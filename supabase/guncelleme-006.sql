-- Güncelleme 006: Alanya şehri + sağlık kuruluşları. Veri SİLMEZ; tekrar çalıştırmak güvenlidir.
-- Supabase → SQL Editor'e yapıştırıp çalıştırın.

-- 1) Alanya şehir ayarı (Şehirler ekranında görünür; varsayılan "Yayında")
insert into public.sehir_ayarlari (sehir, yayinda, sira)
values ('alanya', true, 60)
on conflict (sehir) do nothing;

-- 2) Sağlık kuruluşları (yönetim panelindeki "Sağlık" ekranı)
create table if not exists public.saglik_kuruluslari (
  id uuid primary key default gen_random_uuid(),
  sehir text not null,
  ad text not null check (char_length(ad) between 2 and 160),
  tur text not null check (tur in ('devlet', 'ozel', 'dis', 'eczane')),
  adres text,
  telefon text,
  whatsapp text,
  diller text,
  yedi_yirmidort boolean not null default false,
  lat double precision,
  lng double precision,
  aktif boolean not null default true,
  sira integer not null default 100,
  created_at timestamptz not null default now()
);
create index if not exists saglik_kuruluslari_sehir_idx on public.saglik_kuruluslari (sehir, aktif, sira);

alter table public.saglik_kuruluslari enable row level security;

drop policy if exists "saglik herkes okur" on public.saglik_kuruluslari;
create policy "saglik herkes okur" on public.saglik_kuruluslari for select using (aktif or public.ben_admin());

drop policy if exists "saglik admin ekler" on public.saglik_kuruluslari;
create policy "saglik admin ekler" on public.saglik_kuruluslari for insert with check (public.ben_admin());

drop policy if exists "saglik admin gunceller" on public.saglik_kuruluslari;
create policy "saglik admin gunceller" on public.saglik_kuruluslari for update using (public.ben_admin()) with check (public.ben_admin());

drop policy if exists "saglik admin siler" on public.saglik_kuruluslari;
create policy "saglik admin siler" on public.saglik_kuruluslari for delete using (public.ben_admin());

grant select on public.saglik_kuruluslari to anon, authenticated;
grant insert, update, delete on public.saglik_kuruluslari to authenticated;
