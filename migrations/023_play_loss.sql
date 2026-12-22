alter table players add column if not exists play_loss_day date;
alter table players add column if not exists play_lost integer not null default 0;
