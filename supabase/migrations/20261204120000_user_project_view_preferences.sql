create table user_preferences (
  user_id uuid not null references users(id) on delete cascade,
  preference_key text not null check (preference_key ~ '^[a-z][a-z0-9._-]*$'),
  preference_value text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, preference_key)
);

comment on table user_preferences is 'Preferencias pessoais de interface, isoladas por usuario.';

