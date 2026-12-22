alter table card_watches add column if not exists checkpoint_step integer not null default 0;
alter table card_watches add column if not exists checkpoint_tries integer not null default 0;
