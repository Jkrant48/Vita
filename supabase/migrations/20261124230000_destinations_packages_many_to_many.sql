create table if not exists public.destination_packages (
  destination_id uuid not null
    references public.destinations(id) on delete cascade,
  package_id uuid not null
    references public.packages(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (destination_id, package_id)
);

insert into public.destination_packages (destination_id, package_id)
select destination_id, id
from public.packages
on conflict do nothing;

drop policy if exists "Anyone can view active packages" on public.packages;

alter table public.packages
  add column if not exists itinerary_summary text not null default '';

alter table public.packages
  drop constraint if exists packages_destination_id_fkey;

drop index if exists public.packages_destination_active_idx;

alter table public.packages
  drop column if exists destination_id;

create index if not exists destination_packages_package_idx
  on public.destination_packages (package_id, destination_id);

alter table public.destination_packages enable row level security;

grant select on public.destination_packages to anon, authenticated;

drop policy if exists "Anyone can view destination package links"
  on public.destination_packages;
create policy "Anyone can view destination package links"
  on public.destination_packages for select
  to anon, authenticated
  using (true);

create policy "Anyone can view active packages"
  on public.packages for select
  to anon, authenticated
  using (
    is_active and exists (
      select 1
      from public.destination_packages dp
      join public.destinations d on d.id = dp.destination_id
      where dp.package_id = packages.id
        and d.is_active
    )
  );
