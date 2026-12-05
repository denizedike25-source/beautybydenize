-- Beauty by Denize — procedūru drīkst sākt līdz 25 min pirms darba sākuma vai beigt līdz 25 min pēc darba beigām
-- (vietne to piedāvā tikai tad, ja procedūra citādi neietilpst un tur nav citas rezervācijas).
-- Palaid Supabase → SQL Editor. Drošs atkārtotai palaišanai.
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
  if exists (select 1 from public.day_starts s where s.day = new.day) then
    if not exists (select 1 from public.day_starts s where s.day = new.day and s.start_time = new.start_time) then
      raise exception 'Šis laiks nav pieejams';
    end if;
  elsif exists (select 1 from public.day_hours d where d.day = new.day) then
    if not exists (select 1 from public.day_hours d
                   where d.day = new.day
                     and new.start_time >= d.start_time - interval '25 minutes'
                     and e <= d.end_time + interval '25 minutes'
                     and new.start_time < d.end_time and e > d.start_time) then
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
