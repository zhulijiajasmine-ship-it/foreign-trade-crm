-- TradeFlow CRM database schema
-- Run in Supabase Dashboard > SQL Editor.
-- Enable email/password auth in Authentication > Providers.

create extension if not exists pgcrypto;

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company_name text not null,
  country text,
  contact_name text,
  job_title text,
  email text,
  whatsapp text,
  website text,
  source text check (source in ('Alibaba International','LinkedIn','Facebook','Trade Shows','Google Search','Referral','Other')),
  customer_type text,
  customer_level text default 'C' check (customer_level in ('A','B','C')),
  status text not null default 'New Lead',
  interested_products text,
  next_followup_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  name text not null,
  job_title text,
  email text,
  phone text,
  whatsapp text,
  is_primary boolean default false,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.followups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  followup_date date not null default current_date,
  channel text not null default 'Email',
  subject text,
  content text not null,
  customer_feedback text,
  next_action text,
  next_followup_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  title text not null,
  stage text not null default 'Qualification',
  amount numeric(14,2) default 0,
  currency text default 'USD',
  probability integer default 20 check (probability between 0 and 100),
  expected_close_date date,
  product_interest text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_name text not null,
  category text,
  model text,
  specification text,
  unit text,
  reference_price numeric(14,2),
  currency text default 'USD',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  quotation_no text,
  quotation_date date default current_date,
  valid_until date,
  currency text default 'USD',
  total_amount numeric(14,2) default 0,
  status text default 'Draft',
  file_url text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  quotation_id uuid not null references public.quotations(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  specification text,
  quantity numeric(14,2) default 1,
  unit text,
  unit_price numeric(14,2) default 0,
  amount numeric(14,2) generated always as (quantity * unit_price) stored
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  quotation_id uuid references public.quotations(id) on delete set null,
  order_no text,
  order_date date,
  currency text default 'USD',
  total_amount numeric(14,2) default 0,
  payment_status text default 'Pending',
  production_status text default 'Pending',
  delivery_date date,
  shipping_term text,
  notes text,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists customers_updated_at on public.customers;
create trigger customers_updated_at before update on public.customers
for each row execute function public.set_updated_at();
drop trigger if exists opportunities_updated_at on public.opportunities;
create trigger opportunities_updated_at before update on public.opportunities
for each row execute function public.set_updated_at();

-- Row-level security: every user can access only their own records.
do $$
declare t text;
begin
  foreach t in array array['customers','contacts','followups','opportunities','products','quotations','quotation_items','orders']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Users manage own %I" on public.%I', t, t);
    execute format('create policy "Users manage own %I" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t, t);
  end loop;
end $$;

create index if not exists customers_user_status_idx on public.customers(user_id, status);
create index if not exists customers_user_followup_idx on public.customers(user_id, next_followup_date);
create index if not exists followups_customer_date_idx on public.followups(customer_id, followup_date desc);
create index if not exists opportunities_customer_idx on public.opportunities(customer_id);
