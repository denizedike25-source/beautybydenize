-- Beauty by Denize — klientes rezervācija Google kalendārā nonāk TIKAI pēc tam, kad Denize to apstiprina.
-- Līdz tam tā admin panelī ir izcelta kā „Gaida apstiprinājumu” (laiks vietnē jau ir aizņemts, lai to nerezervē divreiz).
-- Drošs atkārtotai palaišanai.

alter table public.bookings add column if not exists confirmed_at timestamptz;

-- Atzīmē apstiprināšanas brīdi
create or replace function public.mark_confirmed_at() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'confirmed' and coalesce(old.status, '') <> 'confirmed' then
    new.confirmed_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists bookings_mark_confirmed on public.bookings;
create trigger bookings_mark_confirmed before update on public.bookings
for each row execute function public.mark_confirmed_at();

-- Rezervācijas dati Google ierakstam: tikai klientes rezervācija, tikko apstiprināta (≤15 min)
create or replace function public.booking_for_gcal(p_id uuid)
returns setof public.bookings
language sql stable security definer set search_path = public as $$
  select * from public.bookings
  where id = p_id and not from_admin and status = 'confirmed' and confirmed_at > now() - interval '15 minutes';
$$;
revoke all on function public.booking_for_gcal(uuid) from public;
grant execute on function public.booking_for_gcal(uuid) to anon, authenticated;

-- Vairs nesūta uzreiz pēc klientes rezervācijas …
drop trigger if exists bookings_to_gcal on public.bookings;

-- … bet gan tad, kad Denize nospiež „Apstiprināt”
create or replace function public.booking_to_gcal() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not new.from_admin and new.status = 'confirmed' and old.status is distinct from 'confirmed' then
    perform net.http_post(
      url := 'https://www.beautybydenize.com/api/booking-to-gcal',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  end if;
  return new;
end;
$$;
drop trigger if exists bookings_to_gcal_confirmed on public.bookings;
create trigger bookings_to_gcal_confirmed after update of status on public.bookings
for each row execute function public.booking_to_gcal();
