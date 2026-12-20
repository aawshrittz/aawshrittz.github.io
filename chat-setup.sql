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
drop policy if exists "anyone can read" on messages;
drop policy if exists "anyone can post" on messages;
create policy "anyone can read"  on messages for select using (true);
create policy "anyone can post"  on messages for insert with check (true);

-- the public (anon) key needs permission on the table as well as the policies above
grant select, insert on messages to anon;
grant usage, select on sequence messages_id_seq to anon;

-- delete messages older than 7 days, every hour (Supabase has pg_cron built in)
create extension if not exists pg_cron;
do $$ begin
  perform cron.unschedule('chat-cleanup');
exception when others then null;
end $$;
select cron.schedule('chat-cleanup', '0 * * * *',
  $$ delete from messages where created_at < now() - interval '7 days' $$);

-- ---------- voice notes, photos and replies ----------
alter table messages add column if not exists kind text not null default 'text';
alter table messages drop constraint if exists messages_kind_check;
alter table messages add constraint messages_kind_check check (kind in ('text', 'voice', 'photo'));
alter table messages add column if not exists media_url text;
alter table messages add column if not exists reply_name text;
alter table messages add column if not exists reply_preview text;
alter table messages alter column text set default '';
alter table messages drop constraint if exists messages_text_check;
alter table messages drop constraint if exists messages_text_len;
alter table messages add constraint messages_text_len check (char_length(text) <= 300);

-- a public bucket for voice notes and photos, limited to 5 MB and to media types only
insert into storage.buckets (id, name, public) values ('chat-media', 'chat-media', true)
  on conflict (id) do nothing;
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav']
  where id = 'chat-media';

drop policy if exists "chat media read" on storage.objects;
drop policy if exists "chat media upload" on storage.objects;
create policy "chat media read" on storage.objects for select to anon using (bucket_id = 'chat-media');
create policy "chat media upload" on storage.objects for insert to anon with check (bucket_id = 'chat-media');
grant select, insert on storage.objects to anon;

-- the hourly cleanup also removes the media files from the last 7 days' messages
do $$ begin
  perform cron.unschedule('chat-cleanup');
exception when others then null;
end $$;
select cron.schedule('chat-cleanup', '0 * * * *', $$
  delete from messages where created_at < now() - interval '7 days';
  delete from presence where last_seen < now() - interval '7 days';
  delete from storage.objects where bucket_id = 'chat-media' and created_at < now() - interval '7 days';
$$);

-- ---------- presence: online, typing and last seen ----------
create table if not exists presence (
  name       text primary key check (char_length(name) between 1 and 20),
  last_seen  timestamptz not null default now(),
  typing_at  timestamptz
);
alter table presence enable row level security;
drop policy if exists "presence read" on presence;
drop policy if exists "presence write" on presence;
drop policy if exists "presence update" on presence;
create policy "presence read"   on presence for select using (true);
create policy "presence write"  on presence for insert with check (true);
create policy "presence update" on presence for update using (true) with check (true);
grant select, insert, update on presence to anon;

-- ===== Anime chess leaderboard =====
-- One row per friend. beaten = the bot numbers (0-29) they have defeated.
create table if not exists chess_players (
  name text primary key,
  beaten smallint[] not null default '{}',
  games integer not null default 0,
  wins integer not null default 0,
  top_elo integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table chess_players enable row level security;
drop policy if exists "chess read" on chess_players;
drop policy if exists "chess write" on chess_players;
drop policy if exists "chess update" on chess_players;
create policy "chess read"   on chess_players for select using (true);
create policy "chess write"  on chess_players for insert with check (true);
create policy "chess update" on chess_players for update using (true) with check (true);
grant select, insert, update on chess_players to anon;

-- Friend battles: a room that two players share through a link (no login needed to join)
create table if not exists chess_rooms (
  code text primary key,
  host text not null,
  guest text,
  moves text not null default '',
  status text not null default 'waiting',
  result text,
  updated_at timestamptz not null default now()
);
alter table chess_rooms enable row level security;
drop policy if exists "rooms read" on chess_rooms;
drop policy if exists "rooms write" on chess_rooms;
drop policy if exists "rooms update" on chess_rooms;
create policy "rooms read"   on chess_rooms for select using (true);
create policy "rooms write"  on chess_rooms for insert with check (true);
create policy "rooms update" on chess_rooms for update using (true) with check (true);
grant select, insert, update on chess_rooms to anon;

-- Friend battles: which colour the host plays (the friend gets the other)
alter table chess_rooms add column if not exists host_color text not null default 'w';

-- Games: friend battles for the Games page (any game; moves are stored as a list of tokens)
create table if not exists game_rooms (
  code text primary key,
  game text not null,
  host text not null,
  host_side smallint not null default 0,
  guest text,
  moves text not null default '',
  status text not null default 'waiting',
  result text,
  updated_at timestamptz not null default now()
);
alter table game_rooms enable row level security;
drop policy if exists "game rooms read" on game_rooms;
drop policy if exists "game rooms write" on game_rooms;
drop policy if exists "game rooms update" on game_rooms;
create policy "game rooms read"   on game_rooms for select using (true);
create policy "game rooms write"  on game_rooms for insert with check (true);
create policy "game rooms update" on game_rooms for update using (true) with check (true);
grant select, insert, update on game_rooms to anon;
