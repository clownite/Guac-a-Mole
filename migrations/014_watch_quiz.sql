alter table card_watches add column if not exists quiz_passed boolean not null default false;
alter table card_watches add column if not exists quiz_tries integer not null default 0;
alter table card_watches add column if not exists quiz_asked_at timestamptz;
