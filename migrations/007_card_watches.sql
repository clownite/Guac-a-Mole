alter table players add column if not exists watched_cards jsonb not null default '[]'::jsonb;

create table if not exists card_watches (
  player_id text not null references players(id),
  card_id text not null,
  started_at timestamptz not null default now(),
  watched_seconds integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (player_id, card_id)
);
