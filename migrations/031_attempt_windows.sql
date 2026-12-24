alter table session_attempts add column if not exists hits integer not null default 1;

update session_attempts as target
set hits = counted.n
from (
  select ip_hash, kind, count(*)::int as n
  from session_attempts
  group by ip_hash, kind
) as counted
where target.ip_hash = counted.ip_hash
  and target.kind = counted.kind;

delete from session_attempts
where id not in (
  select kept.id
  from (
    select distinct on (ip_hash, kind) id
    from session_attempts
    order by ip_hash, kind, created_at desc, id desc
  ) as kept
);

create unique index if not exists session_attempts_key_kind_uidx on session_attempts (ip_hash, kind);

delete from card_shares where created_at < now() - interval '2 hours';
