-- Beauty by Denize — paziņojums Denizes telefonā (push), tiklīdz kliente vietnē rezervē laiku.
-- Telefoni, kuros Denize admin panelī ieslēgusi paziņojumus, tiek saglabāti tabulā push_subs (redz tikai admins).
-- Drošs atkārtotai palaišanai.

create extension if not exists pg_net;

create table if not exists public.push_subs (
  endpoint   text primary key,
  sub        jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "admin maina" on public.push_subs;
create policy "admin maina" on public.push_subs for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.bookings add column if not exists push_sent boolean not null default false;

-- Dati paziņojumam: tikai svaiga (≤10 min) klientes rezervācija un tikai vienreiz
create or replace function public.push_payload(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  b public.bookings;
  subs jsonb;
  pending int;
begin
  update public.bookings set push_sent = true
   where id = p_id and not push_sent and not from_admin and created_at > now() - interval '10 minutes'
   returning * into b;
  if b.id is null then return null; end if;
  select coalesce(jsonb_agg(s.sub), '[]'::jsonb) into subs from public.push_subs s;
  select count(*) into pending from public.bookings where status = 'new' and day >= current_date;
  return jsonb_build_object('client', b.client_name, 'service', b.service, 'day', b.day,
    'time', to_char(b.start_time, 'HH24:MI'), 'pending', pending, 'subs', subs);
end;
$$;
revoke all on function public.push_payload(uuid) from public;
grant execute on function public.push_payload(uuid) to anon, authenticated;

-- Novecojušu telefonu dzēšana (ja paziņojumu vairs nevar piegādāt)
create or replace function public.push_remove(p_endpoint text)
returns void
language sql security definer set search_path = public as $$
  delete from public.push_subs where endpoint = p_endpoint;
$$;
revoke all on function public.push_remove(text) from public;
grant execute on function public.push_remove(text) to anon, authenticated;

-- Pēc klientes rezervācijas — paziņo
create or replace function public.booking_push() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not new.from_admin then
    perform net.http_post(
      url := 'https://www.beautybydenize.com/api/push-new-booking',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  end if;
  return new;
end;
$$;
drop trigger if exists bookings_push on public.bookings;
create trigger bookings_push after insert on public.bookings
for each row execute function public.booking_push();
