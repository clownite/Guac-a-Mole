alter table players add column if not exists recovery_hash text;
alter table players add column if not exists predict_settled_week text;

create unique index if not exists players_recovery_hash_idx on players (recovery_hash);
