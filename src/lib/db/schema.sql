-- Normalized tables ------------------------------------------------------

create table if not exists stocks (
  symbol       text primary key,
  name         text not null,
  sector       text not null default 'Unknown',
  cap_bucket   text not null default 'unknown',
  indices      jsonb not null default '[]',
  price        double precision,
  change_pct   double precision,
  volume       bigint,
  pe           double precision,
  year_high    double precision,
  year_low     double precision,
  last_updated timestamptz not null default now()
);

create index if not exists stocks_sector_idx on stocks (sector);
create index if not exists stocks_cap_idx on stocks (cap_bucket);

create table if not exists funds (
  scheme_code  text primary key,
  scheme_name  text not null,
  amc          text not null default 'Unknown',
  category     text not null default 'Unknown',
  sub_category text not null default 'Unknown',
  aum_cr       double precision,
  nav          double precision,
  nav_date     date,
  returns_1y   double precision,
  returns_3y   double precision,
  returns_5y   double precision,
  risk         text not null default 'Unknown',
  launch_date  date,
  last_updated timestamptz not null default now()
);

create index if not exists funds_category_idx on funds (category);
create index if not exists funds_amc_idx on funds (amc);

-- Raw source cache (audit/debug/replay) ----------------------------------

create table if not exists raw_snapshots (
  id         bigserial primary key,
  source     text not null,
  fetched_at timestamptz not null default now(),
  payload    text not null
);

-- Refresh audit log -------------------------------------------------------

create table if not exists refresh_audit (
  id               bigserial primary key,
  source           text not null,
  started_at       timestamptz not null,
  finished_at      timestamptz not null,
  ok               boolean not null,
  records_upserted integer not null default 0,
  message          text not null default ''
);
