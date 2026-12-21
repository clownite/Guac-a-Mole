alter table players add column if not exists telegram_id text;

create unique index if not exists players_telegram_id_idx on players (telegram_id);
