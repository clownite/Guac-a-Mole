alter table card_watches add column if not exists session_base_seconds integer not null default 0;
