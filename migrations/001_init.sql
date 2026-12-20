create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  identity_sub text unique,
  email text not null,
  name text not null default '',
  is_super_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists users_email_lower on users (lower(email));

create table if not exists churches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  website text not null default '',
  phone text not null default '',
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);

create table if not exists church_members (
  church_id uuid not null references churches(id),
  user_id uuid not null references users(id),
  role text not null default 'member',
  created_at timestamptz not null default now(),
  primary key (church_id, user_id)
);

create table if not exists invites (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references churches(id),
  email text not null,
  invited_by uuid references users(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists invites_church_email_pending
  on invites (church_id, lower(email))
  where accepted_at is null;

create table if not exists templates (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references churches(id),
  created_by uuid not null references users(id),
  name text not null,
  layout jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists bulletins (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references churches(id),
  template_id uuid references templates(id),
  created_by uuid not null references users(id),
  title text not null,
  service_date date,
  layout jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists shares (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null,
  resource_id uuid not null,
  church_id uuid not null references churches(id),
  shared_with uuid not null references users(id),
  shared_by uuid not null references users(id),
  created_at timestamptz not null default now(),
  unique (resource_type, resource_id, shared_with)
);

create index if not exists templates_church_id on templates (church_id);
create index if not exists bulletins_church_id on bulletins (church_id);
create index if not exists shares_resource on shares (resource_type, resource_id);
create index if not exists church_members_user_id on church_members (user_id);
