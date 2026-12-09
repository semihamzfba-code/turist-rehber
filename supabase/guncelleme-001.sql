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
