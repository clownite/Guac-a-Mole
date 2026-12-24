create table if not exists telegram_login_hashes (
  hash text primary key,
  used_at timestamptz not null default now()
);
