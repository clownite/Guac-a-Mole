alter table players add column if not exists favorite_deck jsonb not null default '[]'::jsonb;
