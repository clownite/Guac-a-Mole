alter table players add column if not exists player_code text;

create unique index if not exists players_player_code_idx on players (player_code);
