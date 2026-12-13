-- Appliances, warranties and upkeep reminders.
create table appliances (                     -- tier 3 (receipt photo is tier 2, in files)
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  room_id uuid references rooms(id) on delete set null,
  name text not null, brand text, model text,
  installed_on date, warranty_ends date,
  installer text, installer_phone text,
  service_every_months int check (service_every_months between 0 and 120),
  last_serviced date,
  receipt_file_id uuid references files(id) on delete set null
);

create table upkeep_tasks (                   -- tier 3
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  title text not null,
  every_months int not null check (every_months between 1 and 120),
  last_done date
);

alter table appliances enable row level security;
create policy member_read on appliances for select using (is_member(home_id));
alter table upkeep_tasks enable row level security;
create policy member_read on upkeep_tasks for select using (is_member(home_id));
