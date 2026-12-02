-- Beauty by Denize — Supabase datubāzes shēma
-- Palaid Supabase → SQL Editor. Skripts ir drošs atkārtotai palaišanai.

create extension if not exists btree_gist;

-- ---------- Administratori ----------
create table if not exists public.admins (
  email text primary key
);
insert into public.admins (email) values ('denizedike25@gmail.com') on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------- Darba laiks (0 = pirmdiena ... 6 = svētdiena) ----------
create table if not exists public.work_hours (
  weekday    smallint primary key check (weekday between 0 and 6),
  is_open    boolean not null default true,
  open_time  time not null default '06:00',
  close_time time not null default '22:00',
  check (close_time > open_time)
);
insert into public.work_hours (weekday)
select g from generate_series(0, 6) g
on conflict do nothing;

-- ---------- Atsevišķi slēgti laiki konkrētā dienā ----------
create table if not exists public.closed_slots (
  day  date not null,
  slot time not null,
  primary key (day, slot)
);

-- ---------- Darba laiks konkrētam datumam (aizstāj nedēļas grafiku šajā dienā) ----------
create table if not exists public.day_hours (
  day        date not null,
  start_time time not null,
  end_time   time not null,
  primary key (day, start_time),
  check (end_time > start_time)
);

-- ---------- Atvaļinājumi / brīvdienas ----------
create table if not exists public.time_off (
  id         bigint generated always as identity primary key,
  start_date date not null,
  end_date   date not null,
  check (end_date >= start_date)
);

-- ---------- Rezervācijas ----------
create table if not exists public.bookings (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  service      text not null check (char_length(service) between 2 and 120),
  duration_min int  not null check (duration_min between 15 and 600),
  day          date not null,
  start_time   time not null,
  place        text not null default 'studio' check (place in ('studio', 'visit')),
  address      text check (address is null or char_length(address) <= 300),
  client_name  text not null check (char_length(client_name) between 2 and 120),
  phone        text not null check (char_length(phone) between 6 and 40),
  email        text check (email is null or char_length(email) <= 200),
  comment      text check (comment is null or char_length(comment) <= 1000),
  price_eur    numeric(8, 2),
  status       text not null default 'new' check (status in ('new', 'confirmed', 'cancelled')),
  slot tsrange generated always as (
    tsrange(day + start_time, day + start_time + make_interval(mins => duration_min))
  ) stored,
  constraint bookings_no_overlap exclude using gist (slot with &&) where (status <> 'cancelled')
);
create index if not exists bookings_day_idx on public.bookings (day);

-- Klientes rezervāciju pārbaude: dienas grafiks (ja ir) vai nedēļas grafiks, ne brīvdienās, ne slēgtos laikos
create or replace function public.check_booking() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  wh public.work_hours;
  e  time;
begin
  if public.is_admin() then
    return new;
  end if;
  if new.day <= current_date or new.day > current_date + 730 then
    raise exception 'Šis datums nav pieejams';
  end if;
  e := new.start_time + make_interval(mins => new.duration_min);
  if e <= new.start_time then
    raise exception 'Šis laiks nav pieejams';
  end if;
  if exists (select 1 from public.day_hours d where d.day = new.day) then
    if not exists (select 1 from public.day_hours d
                   where d.day = new.day and new.start_time >= d.start_time and e <= d.end_time) then
      raise exception 'Šis laiks nav pieejams';
    end if;
  else
    select * into wh from public.work_hours where weekday = extract(isodow from new.day)::int - 1;
    if wh is null or not wh.is_open or new.start_time < wh.open_time or e > wh.close_time then
      raise exception 'Šis laiks nav pieejams';
    end if;
  end if;
  if exists (select 1 from public.time_off t where new.day between t.start_date and t.end_date) then
    raise exception 'Šis laiks nav pieejams';
  end if;
  if exists (select 1 from public.closed_slots c where c.day = new.day and c.slot >= new.start_time and c.slot < e) then
    raise exception 'Šis laiks nav pieejams';
  end if;
  new.status := 'new';
  return new;
end;
$$;

drop trigger if exists bookings_check on public.bookings;
create trigger bookings_check before insert on public.bookings
for each row execute function public.check_booking();

-- Aizņemtie laiki dienai (bez klientu datiem) — redz visi
create or replace function public.busy_slots(p_day date)
returns table (start_time time, duration_min int)
language sql stable security definer set search_path = public as $$
  select b.start_time, b.duration_min
  from public.bookings b
  where b.day = p_day and b.status <> 'cancelled';
$$;

-- ---------- Drošība (RLS) ----------
alter table public.admins       enable row level security;
alter table public.work_hours   enable row level security;
alter table public.closed_slots enable row level security;
alter table public.day_hours    enable row level security;
alter table public.time_off     enable row level security;
alter table public.bookings     enable row level security;

drop policy if exists "admin lasa" on public.admins;
create policy "admin lasa" on public.admins for select to authenticated using (public.is_admin());

drop policy if exists "visi lasa" on public.work_hours;
create policy "visi lasa" on public.work_hours for select using (true);
drop policy if exists "admin maina" on public.work_hours;
create policy "admin maina" on public.work_hours for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "visi lasa" on public.closed_slots;
create policy "visi lasa" on public.closed_slots for select using (true);
drop policy if exists "admin maina" on public.closed_slots;
create policy "admin maina" on public.closed_slots for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "visi lasa" on public.day_hours;
create policy "visi lasa" on public.day_hours for select using (true);
drop policy if exists "admin maina" on public.day_hours;
create policy "admin maina" on public.day_hours for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "visi lasa" on public.time_off;
create policy "visi lasa" on public.time_off for select using (true);
drop policy if exists "admin maina" on public.time_off;
create policy "admin maina" on public.time_off for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "klientes rezervē" on public.bookings;
create policy "klientes rezervē" on public.bookings for insert to anon, authenticated
  with check (status = 'new');
drop policy if exists "admin lasa" on public.bookings;
create policy "admin lasa" on public.bookings for select to authenticated using (public.is_admin());
drop policy if exists "admin maina" on public.bookings;
create policy "admin maina" on public.bookings for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin dzēš" on public.bookings;
create policy "admin dzēš" on public.bookings for delete to authenticated using (public.is_admin());

-- ---------- API piekļuve ----------
grant usage on schema public to anon, authenticated;
grant select on public.work_hours, public.closed_slots, public.day_hours, public.time_off to anon, authenticated;
grant insert, update, delete on public.work_hours, public.closed_slots, public.day_hours, public.time_off to authenticated;
grant insert on public.bookings to anon, authenticated;
grant select, update, delete on public.bookings to authenticated;
grant select on public.admins to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on function public.busy_slots(date) from public;
grant execute on function public.busy_slots(date) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Pret automātisku apturēšanu (Free plāns) ----------
-- Vercel katru dienu izsauc /api/keepalive, kas izpilda šo funkciju.
create table if not exists public.heartbeat (
  id int primary key default 1 check (id = 1),
  at timestamptz not null default now()
);
alter table public.heartbeat enable row level security;

create or replace function public.keepalive() returns timestamptz
language sql security definer set search_path = public as $$
  insert into public.heartbeat (id, at) values (1, now())
  on conflict (id) do update set at = now()
  returning at;
$$;
revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
