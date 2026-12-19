-- Site builder step 2: builds run by AnUIme's agent in a Vercel Sandbox and hosted
-- on <name>.sites.anuime.com. A poll takes the build for one slice by setting
-- lease_until, so overlapping polls never run it twice.
create table if not exists site_builds(id uuid primary key, owner uuid references shop_profiles not null, plan uuid not null, status text not null, build jsonb not null, lease_until timestamptz, created timestamptz default now(), updated timestamptz default now());
create index if not exists site_builds_owner on site_builds(owner, status);
create index if not exists site_builds_created on site_builds(created);
alter table site_builds enable row level security;
revoke all on site_builds from anon,authenticated;
grant all on site_builds to service_role;
