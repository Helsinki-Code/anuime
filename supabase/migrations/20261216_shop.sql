create table shop_profiles(id uuid primary key references auth.users, email text not null, customer text unique);
create table shop_orders(id text primary key, owner uuid references shop_profiles not null, sku text not null, cents int not null, paid_at timestamptz default now(), refunded boolean default false);
create table shop_subscriptions(id text primary key, owner uuid references shop_profiles not null, sku text not null, status text not null, ends timestamptz not null, canceling boolean default false);
create table shop_releases(id uuid primary key default gen_random_uuid(), sku text not null, version text not null, path text unique not null, published timestamptz default now(), unique(sku,version));
create table shop_teams(owner uuid primary key references shop_profiles);
create table shop_members(owner uuid references shop_teams, email text not null, member uuid references shop_profiles, primary key(owner,email),unique(owner,member));
create function shop_seat_limit() returns trigger language plpgsql as $$
begin
perform 1 from shop_teams where owner=new.owner for update;
if (select count(*) from shop_members where owner=new.owner)>=9 then raise exception 'Team full'; end if;
return new;
end $$;
create trigger seat_limit before insert on shop_members for each row execute function shop_seat_limit();
create table shop_briefs(id uuid primary key default gen_random_uuid(),owner uuid references shop_profiles,brief jsonb not null,status text default 'New',created timestamptz default now());
create table shop_events(id text primary key,processed timestamptz default now());
create table shop_audit(id bigint generated always as identity primary key,actor uuid,action text,detail text,created timestamptz default now());
create table shop_tokens(owner uuid primary key references shop_profiles,digest text unique not null);
create table shop_blocks(owner uuid references shop_profiles,sku text,primary key(owner,sku));
create view shop_access with (security_invoker=true) as
select owner,sku,ends from shop_subscriptions where status in ('active','past_due') and ends>now()
union all select owner,sku,paid_at+interval '1 year' from shop_orders where not refunded;
do $$ declare n text; begin
foreach n in array array['profiles','orders','subscriptions','releases','teams','members','briefs','events','audit','tokens','blocks'] loop
execute format('alter table %I enable row level security','shop_'||n);
execute format('revoke all on %I from anon,authenticated','shop_'||n);
execute format('grant all on %I to service_role','shop_'||n);
end loop; end $$;
grant select on shop_access to service_role;
insert into storage.buckets(id,name,public) values ('premium','premium',false);
create view shop_metrics with (security_invoker=true) as
select
  (select count(*) from shop_subscriptions where status='active' and ends>now()) as active_subscriptions,
  (select coalesce(sum(case sku when 'agency' then 299 else 49 end),0) from shop_subscriptions where status='active' and ends>now() and not canceling) as renewing_usd_per_year,
  (select coalesce(sum(cents),0)/100.0 from shop_orders where not refunded) as template_usd_before_partial_refunds,
  (select count(*) from shop_members where member is not null) as accepted_seats,
  (select count(*) from shop_briefs where status='New') as new_briefs,
  (select count(*) from shop_audit where action in ('registry','download')) as download_requests;
revoke all on shop_metrics from anon,authenticated;
grant select on shop_metrics to service_role;
