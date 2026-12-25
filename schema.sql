
create extension if not exists pgcrypto;
create table public.departments(id uuid primary key default gen_random_uuid(),name text unique not null);
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade,full_name text,role text check(role in ('super_admin','admin','department_manager','supervisor')),department_id uuid references public.departments(id));
create table public.workers(id uuid primary key default gen_random_uuid(),full_name text not null,department_id uuid references public.departments(id),supervisor_id uuid references public.profiles(id));
create table public.attendance(id uuid primary key default gen_random_uuid(),worker_id uuid references public.workers(id),attendance_date date not null,status text check(status in ('present','absent','leave','half_day')),created_by uuid,updated_by uuid,created_at timestamptz default now(),updated_at timestamptz default now(),unique(worker_id,attendance_date));
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.workers enable row level security;
alter table public.attendance enable row level security;
create or replace function public.my_role() returns text language sql stable security definer set search_path='' as $$select role from public.profiles where id=auth.uid()$$;
create policy dept_read on public.departments for select to authenticated using(true);
create policy profile_read on public.profiles for select to authenticated using(id=auth.uid() or public.my_role() in ('super_admin','admin'));
create policy workers_read on public.workers for select to authenticated using(public.my_role() in ('super_admin','admin') or supervisor_id=auth.uid() or (public.my_role()='department_manager' and department_id=(select department_id from public.profiles where id=auth.uid())));
create policy attendance_read on public.attendance for select to authenticated using(exists(select 1 from public.workers w where w.id=worker_id and (public.my_role() in ('super_admin','admin') or w.supervisor_id=auth.uid())));
create policy attendance_write on public.attendance for insert to authenticated with check(exists(select 1 from public.workers w where w.id=worker_id and (public.my_role() in ('super_admin','admin') or w.supervisor_id=auth.uid())));
create policy attendance_update on public.attendance for update to authenticated using(exists(select 1 from public.workers w where w.id=worker_id and (public.my_role() in ('super_admin','admin') or w.supervisor_id=auth.uid())));
alter publication supabase_realtime add table public.attendance;
