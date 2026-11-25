alter table public.destinations
  add column if not exists duration_days integer not null default 7
    check (duration_days between 1 and 365),
  add column if not exists price_per_person numeric(12, 2) not null default 0
    check (price_per_person >= 0);

update public.destinations d
set duration_days = p.duration_days,
    price_per_person = p.price_per_person
from (
  select distinct on (dp.destination_id)
         dp.destination_id, p.duration_days, p.price_per_person
  from public.destination_packages dp
  join public.packages p on p.id = dp.package_id
  order by dp.destination_id, p.created_at, p.id
) p
where d.id = p.destination_id;

grant select on public.destinations to anon, authenticated;
