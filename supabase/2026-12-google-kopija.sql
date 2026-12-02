-- Beauty by Denize — klientu rezervāciju kopija Google kalendārā (tikai pievienošana)
-- Kad kliente vietnē rezervē laiku, datubāze uzreiz izsauc /api/booking-to-gcal, kas ieraksta notikumu Google kalendārā.
-- Admin panelī veiktās izmaiņas un Denizes pievienotās rezervācijas uz Google netiek sūtītas.
-- Drošs atkārtotai palaišanai.

create extension if not exists pg_net;

-- Rezervācijas dati Google ierakstam: tikai svaiga (≤15 min) un tikai, ja to izveidoja kliente
alter table public.bookings add column if not exists from_admin boolean not null default false;

create or replace function public.booking_for_gcal(p_id uuid)
returns setof public.bookings
language sql stable security definer set search_path = public as $$
  select * from public.bookings
  where id = p_id and not from_admin and status <> 'cancelled' and created_at > now() - interval '15 minutes';
$$;
revoke all on function public.booking_for_gcal(uuid) from public;
grant execute on function public.booking_for_gcal(uuid) to anon, authenticated;

-- Atzīmē Denizes (admin) pievienotās rezervācijas
create or replace function public.mark_admin_booking() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.from_admin := public.is_admin();
  return new;
end;
$$;
drop trigger if exists bookings_mark_admin on public.bookings;
create trigger bookings_mark_admin before insert on public.bookings
for each row execute function public.mark_admin_booking();

-- Pēc klientes rezervācijas — paziņo vietnei, lai ieraksta Google kalendārā
create or replace function public.booking_to_gcal() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not new.from_admin then
    perform net.http_post(
      url := 'https://www.beautybydenize.com/api/booking-to-gcal',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  end if;
  return new;
end;
$$;
drop trigger if exists bookings_to_gcal on public.bookings;
create trigger bookings_to_gcal after insert on public.bookings
for each row execute function public.booking_to_gcal();
