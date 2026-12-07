-- Esquema inicial opcional para persistência multi-dispositivo.
-- Configure RLS e autenticação antes de usar em produção.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  barcode text unique not null,
  name text not null,
  category text,
  cost numeric(12,2) not null default 0,
  price numeric(12,2) not null,
  stock integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  barcode text unique not null,
  name text not null,
  role text not null default 'Operador de caixa',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  total numeric(12,2) not null,
  payment text not null,
  operator_name text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id),
  product_name text not null,
  barcode text not null,
  quantity integer not null,
  unit_price numeric(12,2) not null,
  unit_cost numeric(12,2) not null
);
-- IMPORTANTE:
-- Não habilite acesso público irrestrito. Configure políticas RLS por usuário/função.
-- Não salve código de acesso fiscal em tabelas públicas nem no frontend.
