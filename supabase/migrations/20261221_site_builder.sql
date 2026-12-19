-- Site builder: plans made by anuime_build_site. Credits share mascot_ledger:
-- a build holds its approved maximum (site:hold:<build>), then releases it and
-- charges what was used (site:release:<build>, site:charge:<build>).
create table if not exists site_plans(id uuid primary key, owner uuid references shop_profiles not null, status text not null, plan jsonb not null, created timestamptz default now());
create index if not exists site_plans_owner on site_plans(owner);
alter table site_plans enable row level security;
revoke all on site_plans from anon,authenticated;
grant all on site_plans to service_role;
