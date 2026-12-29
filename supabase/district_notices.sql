-- Run once in the project's SQL editor. Independent of both job_posts schemas.
create table if not exists public.district_notices (
  slug text primary key,
  district text not null,
  title text not null,
  posted_date date,
  notice_end date not null check (notice_end >= posted_date),
  pdf text not null,
  source_url text not null,
  listed boolean not null default true
);
alter table public.district_notices drop constraint if exists district_notices_district_check;
alter table public.district_notices alter column posted_date drop not null;
alter table public.district_notices add column if not exists exam_date date;
alter table public.district_notices add column if not exists close_time text;
alter table public.district_notices enable row level security;
revoke all on public.district_notices from public, anon, authenticated;
grant select on public.district_notices to anon, authenticated;
grant select, insert, update on public.district_notices to service_role;
drop policy if exists notice_read on public.district_notices;
create policy notice_read on public.district_notices for select using (true);

-- A successful complete district snapshot is applied in one transaction.
create or replace function public.sync_district(p_district text, entries jsonb)
returns integer language plpgsql security invoker set search_path = public as $$
declare changed integer; removed integer;
begin
  if p_district is null or p_district !~ '^[a-z]{2,40}$' or jsonb_typeof(entries) is distinct from 'array'
     or jsonb_array_length(entries) > 200 then raise exception 'Invalid district snapshot'; end if;
  perform pg_advisory_xact_lock(hashtext(p_district));
  insert into district_notices as n (slug,district,title,posted_date,notice_end,pdf,source_url,exam_date,close_time)
    select r.slug,p_district,r.title,r.posted_date,r.notice_end,r.pdf,r.source_url,r.exam_date,r.close_time
    from jsonb_populate_recordset(null::district_notices, entries) r
    on conflict (slug) do update set title=excluded.title, posted_date=excluded.posted_date,
      notice_end=excluded.notice_end, pdf=excluded.pdf, source_url=excluded.source_url, exam_date=excluded.exam_date, close_time=excluded.close_time, listed=true
    where n.district=p_district and (n.title,n.posted_date,n.notice_end,n.pdf,n.source_url,n.exam_date,n.close_time,n.listed)
      is distinct from (excluded.title,excluded.posted_date,excluded.notice_end,excluded.pdf,excluded.source_url,excluded.exam_date,excluded.close_time,true);
  get diagnostics changed = row_count;
  update district_notices n set listed=false where district=p_district and listed and p_district <> 'isro'
    and not exists (select 1 from jsonb_array_elements(entries) e where e->>'slug'=n.slug);
  get diagnostics removed = row_count;
  return changed + removed;
end $$;
revoke execute on function public.sync_district(text,jsonb) from public, anon, authenticated;
grant execute on function public.sync_district(text,jsonb) to service_role;
