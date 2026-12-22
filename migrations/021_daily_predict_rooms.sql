alter table players add column if not exists play_cleared integer not null default 0;
alter table players add column if not exists play_room integer;
