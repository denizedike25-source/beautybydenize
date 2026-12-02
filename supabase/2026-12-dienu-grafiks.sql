-- Beauty by Denize — dienu grafiks (darba laiks konkrētam datumam)
-- Palaid Supabase → SQL Editor. Drošs atkārtotai palaišanai.
--
-- Ja dienai ir ieraksti day_hours tabulā, rezervācijas šajā dienā pieejamas tikai šajos laikos.
-- Ja ierakstu nav, darbojas nedēļas grafiks (work_hours).

create table if not exists public.day_hours (
  day        date not null,
  start_time time not null,
  end_time   time not null,
  primary key (day, start_time),
  check (end_time > start_time)
);

alter table public.day_hours enable row level security;
drop policy if exists "visi lasa" on public.day_hours;
create policy "visi lasa" on public.day_hours for select using (true);
drop policy if exists "admin maina" on public.day_hours;
create policy "admin maina" on public.day_hours for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.day_hours to anon, authenticated;
grant insert, update, delete on public.day_hours to authenticated;

-- Rezervāciju pārbaude: vispirms dienas grafiks, ja tāda nav — nedēļas grafiks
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
