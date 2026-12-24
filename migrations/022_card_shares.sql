create table if not exists card_shares (
  id text primary key,
  player_id text not null references players(id),
  card_id text not null,
  image bytea not null,
  created_at timestamptz not null default now()
);

create index if not exists card_shares_player_created on card_shares (player_id, created_at);
