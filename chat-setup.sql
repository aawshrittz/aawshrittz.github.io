-- Run once in Supabase: SQL editor > New query > Run.

create table if not exists messages (
  id         bigint generated always as identity primary key,
  name       text not null check (char_length(name) between 1 and 20),
  text       text not null check (char_length(text) between 1 and 300),
  sender     text not null check (char_length(sender) between 1 and 60),
  created_at timestamptz not null default now()
);

alter table messages enable row level security;

-- anyone can read and post; nobody can edit or delete from the browser
create policy "anyone can read"  on messages for select using (true);
create policy "anyone can post"  on messages for insert with check (true);

-- delete messages older than 24 hours, every hour (Supabase has pg_cron built in)
create extension if not exists pg_cron;
select cron.schedule('chat-cleanup', '0 * * * *',
  $$ delete from messages where created_at < now() - interval '24 hours' $$);
