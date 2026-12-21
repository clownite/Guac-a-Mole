alter table card_watches add column if not exists session_running boolean not null default false;
