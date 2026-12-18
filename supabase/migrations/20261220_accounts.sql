-- Accounts: named API keys, and the OAuth server behind "Connect" in Claude, Cursor and VS Code.
-- Only SHA-256 digests of keys and tokens are stored. Run after 20261219_mascot.sql.

create table account_api_keys(
  id uuid primary key default gen_random_uuid(),
  owner uuid references shop_profiles not null,
  name text not null check (char_length(name) between 1 and 60),
  prefix text not null,
  digest text unique not null,
  created timestamptz default now(),
  last_used timestamptz,
  revoked timestamptz
);
create index account_api_keys_owner on account_api_keys(owner);

-- The single registry token each account had keeps working as a named key.
insert into account_api_keys(owner, name, prefix, digest)
select owner, 'Registry token', 'legacy', digest from shop_tokens
on conflict (digest) do nothing;

-- Dynamically registered MCP clients (RFC 7591). Public clients only: no secrets.
create table oauth_clients(
  id text primary key,
  name text not null,
  redirect_uris text[] not null,
  created timestamptz default now()
);

-- One-time authorization codes (5 minutes, PKCE S256).
create table oauth_codes(
  digest text primary key,
  client text references oauth_clients on delete cascade not null,
  owner uuid references shop_profiles not null,
  redirect_uri text not null,
  challenge text not null,
  scope text not null,
  resource text,
  expires timestamptz not null,
  used timestamptz,
  created timestamptz default now()
);
create index oauth_codes_expires on oauth_codes(expires);

-- One row per connected app. Refreshing rotates both digests in place.
create table oauth_grants(
  id uuid primary key default gen_random_uuid(),
  client text references oauth_clients on delete cascade not null,
  owner uuid references shop_profiles not null,
  scope text not null,
  access_digest text unique not null,
  access_expires timestamptz not null,
  refresh_digest text unique not null,
  refresh_expires timestamptz not null,
  created timestamptz default now(),
  last_used timestamptz,
  revoked timestamptz
);
create index oauth_grants_owner on oauth_grants(owner);

do $$ declare n text; begin
foreach n in array array['account_api_keys','oauth_clients','oauth_codes','oauth_grants'] loop
execute format('alter table %I enable row level security', n);
execute format('revoke all on %I from anon,authenticated', n);
execute format('grant all on %I to service_role', n);
end loop; end $$;
