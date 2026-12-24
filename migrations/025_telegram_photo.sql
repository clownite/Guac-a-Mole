alter table players add column if not exists telegram_photo bytea;
alter table players add column if not exists telegram_photo_type text;
alter table players add column if not exists telegram_photo_at timestamptz;
