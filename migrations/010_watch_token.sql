alter table card_watches add column if not exists watch_token text;
alter table card_watches add column if not exists session_started_at timestamptz;
