alter table players add column if not exists identity_sub text;
alter table players add column if not exists session_hash text;

create unique index if not exists players_identity_sub_idx on players (identity_sub);
create unique index if not exists players_session_hash_idx on players (session_hash);
