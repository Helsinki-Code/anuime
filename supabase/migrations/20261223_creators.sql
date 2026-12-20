-- Creator character marketplace: creators pay a one-time fee, we build and review their
-- character, they set a price and keep most of every sale (paid out through Stripe Connect).
create table if not exists creator_profiles(
  owner uuid primary key references shop_profiles,
  display_name text not null,
  bio text,
  links jsonb not null default '[]',
  country text,
  stripe_account text unique,
  payouts_ready boolean not null default false,
  created timestamptz default now()
);

create table if not exists creator_characters(
  id uuid primary key default gen_random_uuid(),
  owner uuid references shop_profiles not null,
  slug text unique,
  name text not null,
  status text not null default 'applied' check (status in
    ('applied','accepted','rejected','paid','briefed','production','review','approved','live','delisted')),
  founding boolean not null default false,
  fee_cents int,
  fee_payment text unique,
  application jsonb not null,
  brief jsonb,
  page jsonb not null default '{}',
  price_cents int check (price_cents is null or price_cents > 0),
  notes text,
  featured boolean not null default false,
  published timestamptz,
  created timestamptz default now(),
  updated timestamptz default now()
);
create index if not exists creator_characters_owner on creator_characters(owner);
create index if not exists creator_characters_status on creator_characters(status);

-- One row per review round. passed = every check in src/creators/catalog.ts REVIEW_CHECKS.
create table if not exists creator_reviews(
  id bigint generated always as identity primary key,
  character uuid references creator_characters on delete cascade not null,
  reviewer uuid,
  checks jsonb not null,
  passed boolean not null,
  notes text,
  created timestamptz default now()
);

-- One row per sale. Amounts are in the platform's settlement currency (balance transaction).
create table if not exists creator_sales(
  payment text primary key,
  character uuid references creator_characters not null,
  buyer uuid references shop_profiles,
  creator uuid references shop_profiles not null,
  charge text not null,
  currency text not null,
  gross int not null,
  fee int not null,
  net int not null,
  source text not null check (source in ('creator','anuime','direct')),
  share_pct int not null,
  creator_amount int not null,
  status text not null default 'held' check (status in ('held','transferred','refunded','reversed')),
  available_at timestamptz not null,
  transfer text,
  created timestamptz default now()
);
create index if not exists creator_sales_creator on creator_sales(creator);
create index if not exists creator_sales_due on creator_sales(available_at) where status = 'held';

create table if not exists creator_reports(
  id bigint generated always as identity primary key,
  character uuid references creator_characters on delete cascade not null,
  reporter uuid,
  reason text not null,
  created timestamptz default now()
);

do $$ declare n text; begin
foreach n in array array['profiles','characters','reviews','sales','reports'] loop
execute format('alter table %I enable row level security','creator_'||n);
execute format('revoke all on %I from anon,authenticated','creator_'||n);
execute format('grant all on %I to service_role','creator_'||n);
end loop; end $$;
