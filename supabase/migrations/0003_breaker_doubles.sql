-- A double (two-pole) breaker ties a slot to the one below it (position + 2) under one label.
alter table breakers add column is_double boolean not null default false;
alter table breakers add constraint breakers_amps_check check (amps is null or amps in (15, 20, 30, 40, 50));
