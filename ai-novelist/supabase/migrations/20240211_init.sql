-- Create users table (managed by Supabase Auth usually, but we can add profile data if needed)
-- In Supabase, auth.users handles authentication. We might need a public profiles table or just rely on auth.
-- The architecture doc mentioned a 'users' table. 
-- However, typically we link to auth.users. 
-- Let's create a profiles table or just use auth.users for id and store user data in novels.
-- For simplicity and following the doc, I'll create a 'novels' table.

create table if not exists novels (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  genre text not null,
  word_count int not null,
  style text,
  content text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table novels enable row level security;

-- Create policies
create policy "Users can insert their own novels"
  on novels for insert
  with check (auth.uid() = user_id);

create policy "Users can view their own novels"
  on novels for select
  using (auth.uid() = user_id);

create policy "Users can update their own novels"
  on novels for update
  using (auth.uid() = user_id);

create policy "Users can delete their own novels"
  on novels for delete
  using (auth.uid() = user_id);
