-- GÜNCELLEME 005 – Admin: şehir yönetimi (yayında/gizli anahtarı ve şehir sırası).
-- Veri SİLMEZ; tekrar çalıştırmak güvenlidir. Gerekli: kurulum.sql çalıştırılmış olmalı (ben_admin fonksiyonu).
-- Gizli şehrin yer/yemek/işletme/etkinlik/fotoğraf kayıtları durur; şehir tekrar yayına alınınca geri gelir.

-- 1) Şehir ayarları: bir satır = bir şehir. Satırı olmayan şehir "yayında" sayılır (uygulamadaki varsayılan sıra geçerli).
create table if not exists public.sehir_ayarlari (
  sehir text primary key check (sehir ~ '^[a-z0-9-]{2,40}$'),   -- uygulamadaki şehir kimliği (örn. antalya)
  yayinda boolean not null default true,                        -- false: uygulamada, haritada, aramada, önerilerde ve panel formlarında görünmez
  sira integer not null default 100 check (sira between 0 and 100000),   -- küçük olan önce
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

-- 2) Güvenlik (RLS): ayarı herkes okuyabilir (uygulama açılırken şehir listesini buradan alır); yazma yalnızca yöneticiye açık.
alter table public.sehir_ayarlari enable row level security;
drop policy if exists sehir_oku on public.sehir_ayarlari;
create policy sehir_oku on public.sehir_ayarlari for select using (true);
drop policy if exists sehir_ekle on public.sehir_ayarlari;
create policy sehir_ekle on public.sehir_ayarlari for insert with check (public.ben_admin());
drop policy if exists sehir_guncelle on public.sehir_ayarlari;
create policy sehir_guncelle on public.sehir_ayarlari for update using (public.ben_admin()) with check (public.ben_admin());
drop policy if exists sehir_sil on public.sehir_ayarlari;
create policy sehir_sil on public.sehir_ayarlari for delete using (public.ben_admin());

grant select on public.sehir_ayarlari to anon, authenticated;
grant insert, update, delete on public.sehir_ayarlari to authenticated;

create or replace function public.sehir_guncelle_tg() returns trigger language plpgsql as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
drop trigger if exists sehir_guncelle_trg on public.sehir_ayarlari;
create trigger sehir_guncelle_trg before update on public.sehir_ayarlari for each row execute function public.sehir_guncelle_tg();

-- 3) Başlangıç değerleri: uygulamadaki şehirler, yayında, mevcut sırayla. Zaten satırı olan şehre dokunmaz.
insert into public.sehir_ayarlari (sehir, yayinda, sira) values
  ('antalya', true, 10), ('istanbul', true, 20), ('cappadocia', true, 30), ('bodrum', true, 40), ('izmir', true, 50)
on conflict (sehir) do nothing;

-- Not: Eski şehir satırları (örn. kaldırılan Pamukkale/Fethiye için başka tablolardaki kayıtlar) silinmez;
-- uygulama şehir listesinde olmayan şehirlerin kayıtlarını göstermez. Kontrol için: supabase/kontrol-sehir-kaldirma.sql
