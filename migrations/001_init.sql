create table if not exists players (
  id text primary key,
  name text not null,
  guac integer not null default 40,
  streak integer not null default 0,
  last_checkin date,
  quiz_day date,
  challenge_day date,
  predict_week text,
  predict_build text,
  cards jsonb not null default '[]'::jsonb,
  cosmetics jsonb not null default '[]'::jsonb,
  title text,
  week_key text,
  week_earned integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists ledger (
  id bigserial primary key,
  player_id text not null references players(id),
  amount integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists ledger_player_idx on ledger (player_id, created_at desc);
create index if not exists players_week_idx on players (week_key, week_earned desc);
