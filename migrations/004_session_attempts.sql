create table if not exists session_attempts (
  id bigserial primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists session_attempts_ip_idx on session_attempts (ip_hash, created_at desc);
