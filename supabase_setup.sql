
-- Create a table for todos
create table public.todos (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  is_completed boolean default false,
  priority text check (priority in ('low', 'medium', 'high')) default 'medium',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  due_date timestamp with time zone
);

-- Enable Row Level Security (RLS)
alter table public.todos enable row level security;

-- Create a policy that allows anyone to read/write (for demo purposes)
-- In a real app, you'd use auth.uid()
create policy "Public access for demo"
on public.todos
for all
using (true)
with check (true);

-- Indexes for performance
create index idx_todos_created_at on public.todos(created_at desc);
create index idx_todos_is_completed on public.todos(is_completed);
