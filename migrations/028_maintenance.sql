create table if not exists league_settings (
  id integer primary key,
  maintenance boolean not null default false,
  maintenance_message text not null default 'Manutenzione in corso. Torna tra poco.'
);

insert into league_settings (id, maintenance, maintenance_message)
values (1, false, 'Manutenzione in corso. Torna tra poco.')
on conflict (id) do nothing;
