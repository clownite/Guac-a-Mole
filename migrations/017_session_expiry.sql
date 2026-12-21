alter table players add column if not exists session_expires_at timestamptz;

update players
set session_expires_at = now() + interval '30 days'
where session_hash is not null
  and session_expires_at is null;
