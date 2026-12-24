alter table players add column if not exists card_captures jsonb not null default '{}'::jsonb;
