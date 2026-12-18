-- Make Mascot: plans, generation jobs, the credit ledger and exclusive variants.
-- API keys are the existing shop_tokens; rate-limit events reuse shop_audit.
create table mascot_plans(id uuid primary key, owner uuid references shop_profiles not null, status text not null, plan jsonb not null, created timestamptz default now());
create index mascot_plans_owner on mascot_plans(owner);
create table mascot_jobs(id uuid primary key, owner uuid references shop_profiles not null, plan uuid references mascot_plans not null, status text not null check (status in ('running','done')), created timestamptz default now());
-- At most one running job per account, enforced by the database.
create unique index mascot_jobs_one_running on mascot_jobs(owner) where status='running';
create table mascot_job_slots(job uuid references mascot_jobs on delete cascade, slot text not null, owner uuid references shop_profiles not null, status text not null default 'pending' check (status in ('pending','working','delivered','flagged','failed')), attempts int not null default 0, regenerations int not null default 0, claimed_at timestamptz, result jsonb, failures jsonb, primary key(job,slot));
create index mascot_job_slots_claimed on mascot_job_slots(claimed_at);
-- One row per credit movement; the id makes every grant, spend and refund idempotent.
create table mascot_ledger(id text primary key, owner uuid references shop_profiles not null, credits int not null, reason text not null, created timestamptz default now());
create index mascot_ledger_owner on mascot_ledger(owner);
create view mascot_balances with (security_invoker=true) as select owner, coalesce(sum(credits),0)::int as credits from mascot_ledger group by owner;
-- status: pending_review after payment, approved once AnUIme has written the variant note.
create table mascot_exclusives(owner uuid references shop_profiles, character text not null check (character in ('kira','mochi','atlas')), status text not null default 'pending_review' check (status in ('pending_review','approved')), note text, payment text unique, created timestamptz default now(), primary key(owner,character));
do $$ declare n text; begin
foreach n in array array['plans','jobs','job_slots','ledger','exclusives'] loop
execute format('alter table %I enable row level security','mascot_'||n);
execute format('revoke all on %I from anon,authenticated','mascot_'||n);
execute format('grant all on %I to service_role','mascot_'||n);
end loop; end $$;
revoke all on mascot_balances from anon,authenticated;
grant select on mascot_balances to service_role;
