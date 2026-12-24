alter table players add column if not exists play_day date;
alter table players add column if not exists play_best integer not null default 0;
alter table players add column if not exists play_paid integer not null default 0;
alter table players add column if not exists play_token text;
alter table players add column if not exists play_seed text;
alter table players add column if not exists play_started_at timestamptz;
