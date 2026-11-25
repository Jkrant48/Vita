create table if not exists public.destinations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  city text not null check (char_length(btrim(city)) between 1 and 100),
  description text not null default '',
  image_url text not null check (image_url ~ '^https?://'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references public.destinations(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text not null default '',
  duration_days integer not null check (duration_days between 1 and 365),
  price_per_person numeric(12, 2) not null check (price_per_person > 0),
  inclusions jsonb not null default '["Hotel", "Logistics", "Activities", "Tour guide"]'::jsonb
    check (jsonb_typeof(inclusions) = 'array'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists packages_destination_active_idx
  on public.packages (destination_id, is_active, created_at);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 120),
  customer_phone text not null check (char_length(btrim(customer_phone)) between 7 and 40),
  customer_email text not null check (customer_email = lower(customer_email)),
  destination_id uuid references public.destinations(id) on delete set null,
  package_id uuid references public.packages(id) on delete set null,
  destination_name text not null,
  destination_city text not null,
  package_name text not null,
  package_days integer not null check (package_days between 1 and 365),
  preferred_date date not null,
  travelers integer not null check (travelers between 1 and 30),
  addons text[] not null default '{}',
  price_per_person numeric(12, 2) not null check (price_per_person >= 0),
  package_total numeric(14, 2) not null check (package_total >= 0),
  deposit_amount numeric(14, 2) not null check (deposit_amount >= 0),
  deposit_status text not null default 'pending'
    check (deposit_status in ('pending', 'paid', 'failed', 'refunded')),
  status text not null default 'pending'
    check (status in ('pending', 'contacted', 'confirmed', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trips_created_at_idx on public.trips (created_at desc);
create index if not exists trips_preferred_date_idx on public.trips (preferred_date);

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text not null unique,
  role text not null default 'staff' check (role in ('admin', 'manager', 'staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists destinations_set_updated_at on public.destinations;
create trigger destinations_set_updated_at
  before update on public.destinations
  for each row execute function public.set_updated_at();

drop trigger if exists packages_set_updated_at on public.packages;
create trigger packages_set_updated_at
  before update on public.packages
  for each row execute function public.set_updated_at();

drop trigger if exists trips_set_updated_at on public.trips;
create trigger trips_set_updated_at
  before update on public.trips
  for each row execute function public.set_updated_at();

drop trigger if exists employees_set_updated_at on public.employees;
create trigger employees_set_updated_at
  before update on public.employees
  for each row execute function public.set_updated_at();

alter table public.destinations enable row level security;
alter table public.packages enable row level security;
alter table public.trips enable row level security;
alter table public.employees enable row level security;

grant select on public.destinations, public.packages to anon, authenticated;
grant select on public.employees to authenticated;

drop policy if exists "Anyone can view active destinations" on public.destinations;
create policy "Anyone can view active destinations"
  on public.destinations for select
  to anon, authenticated
  using (is_active);

drop policy if exists "Anyone can view active packages" on public.packages;
create policy "Anyone can view active packages"
  on public.packages for select
  to anon, authenticated
  using (
    is_active and exists (
      select 1
      from public.destinations
      where destinations.id = packages.destination_id
        and destinations.is_active
    )
  );

drop policy if exists "Employees can view their own profile" on public.employees;
create policy "Employees can view their own profile"
  on public.employees for select
  to authenticated
  using (auth_user_id = (select auth.uid()));
