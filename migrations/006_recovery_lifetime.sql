alter table players add column if not exists recovery_salt text;
alter table players add column if not exists recovery_lookup text;

create unique index if not exists players_recovery_lookup_idx on players (recovery_lookup);

alter table session_attempts add column if not exists kind text not null default 'new';

create index if not exists session_attempts_kind_idx on session_attempts (kind, ip_hash, created_at desc);
