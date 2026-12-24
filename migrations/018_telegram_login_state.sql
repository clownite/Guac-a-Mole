create table if not exists telegram_login_states (
  state_hash text primary key,
  browser_hash text not null,
  expires_at timestamptz not null
);

create index if not exists telegram_login_states_expires_idx on telegram_login_states (expires_at);
