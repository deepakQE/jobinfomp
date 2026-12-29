-- Run in Supabase SQL editor. If your existing job_posts columns differ, adjust lib/jobs.ts instead.
create table if not exists job_posts(
 id uuid primary key default gen_random_uuid(), slug text unique not null, title text not null, org text not null,
 category text not null, state text not null default 'All India', qualification text, posts int,
 start_date date, last_date date not null, source_name text, source_url text,
 apply_url text, verified boolean not null default false, status text not null default 'published',
 created_at timestamptz not null default now());
create index if not exists job_posts_last_date_idx on job_posts(last_date);
alter table job_posts enable row level security;
drop policy if exists "public read published" on job_posts;
create policy "public read published" on job_posts for select using (status='published');
-- No insert/update policy: write only with the service-role key (server/admin), never from the browser.

-- Seed: collected 31 Oct 2026 from aggregator sites, NOT official notifications. verified=false, apply_url empty.
insert into job_posts(slug,title,org,category,state,qualification,posts,start_date,last_date,source_name,source_url) values
('rrb-ntpc-graduate-2026','RRB NTPC Graduate Recruitment 2026','Railway Recruitment Boards','Railway','All India',null,3548,null,'2026-11-06','FreeJobAlert','https://www.freejobalert.com/articles/10-major-govt-recruitment-opportunities-october-2026-10458'),
('railway-station-master-2026','Indian Railway Station Master 2026','Indian Railways','Railway','All India',null,1250,null,'2026-11-25','IndGovtJobs','https://www.indgovtjobs.in/2015/10/Government-Jobs.html'),
('nwr-apprentice-2026','North Western Railway Apprentice 2026','North Western Railway','Railway','Rajasthan',null,2008,null,'2026-11-06','IndGovtJobs','https://www.indgovtjobs.in/2015/10/Government-Jobs.html'),
('punjab-haryana-hc-clerk-2026','Punjab & Haryana High Court Clerk 2026','SSSC Punjab and Haryana High Court','Court','Punjab / Haryana','Any Graduate',1270,'2026-10-07','2026-11-04','FreeJobAlert','https://www.freejobalert.com/articles/10-major-govt-recruitment-opportunities-october-2026-10458'),
('dsssb-district-courts-2026','DSSSB Delhi District Courts Recruitment 2026','DSSSB','Court','Delhi',null,641,null,'2026-11-04','FreeJobAlert','https://www.freejobalert.com/articles/10-major-govt-recruitment-opportunities-october-2026-10458'),
('tnpsc-group-4-2026','TNPSC Group IV Recruitment 2026','TNPSC','State PSC','Tamil Nadu',null,6574,null,'2026-11-05','FreeJobAlert','https://www.freejobalert.com/articles/10-major-govt-recruitment-opportunities-october-2026-10458'),
('appsc-officers-draughtsman-2026','APPSC Officers, Supervisor, Draughtsman 2026','APPSC','State PSC','Andhra Pradesh',null,299,null,'2026-11-05','IndGovtJobs','https://www.indgovtjobs.in/2015/10/Government-Jobs.html'),
('uppsc-samiksha-adhikari-2026','UPPSC Samiksha Adhikari 2026','UPPSC','State PSC','Uttar Pradesh',null,501,null,'2026-11-26','IndGovtJobs','https://www.indgovtjobs.in/2015/10/Government-Jobs.html'),
('wb-police-driver-2026','West Bengal Police Driver 2026','West Bengal Police','Police','West Bengal',null,70,null,'2026-11-05','IndGovtJobs','https://www.indgovtjobs.in/2015/10/Government-Jobs.html'),
('sbi-sco-2026','SBI Specialist Cadre Officer 2026 (Contract)','State Bank of India','Banking','All India',null,10,'2026-09-30','2026-10-31','IndGovtJobs','https://www.indgovtjobs.in/'),
('cabinet-secretariat-dfo-2026','Cabinet Secretariat DFO Recruitment 2026','Cabinet Secretariat','Central Govt','All India',null,250,'2026-10-17','2026-11-15','CareerPower','https://www.careerpower.in/government-jobs.html'),
('bel-probationary-engineer-2026','BEL Probationary Engineer 2026','Bharat Electronics Limited','PSU','All India','Degree',350,null,'2026-11-18','NewGovtJobAlert','https://newgovtjobalert.com/'),
('isro-ursc-technician-driver-2026','ISRO URSC Technician-B & Driver 2026','ISRO URSC','PSU','Karnataka','10th / ITI',61,null,'2026-11-13','NewGovtJobAlert','https://newgovtjobalert.com/'),
('drdo-rci-apprentice-2026','DRDO RCI Apprentice 2026','DRDO RCI','Defence','Telangana','Degree / Diploma',195,null,'2026-11-01','NewGovtJobAlert','https://newgovtjobalert.com/'),
('du-assistants-2026','University of Delhi Assistants 2026','University of Delhi','University','Delhi',null,126,null,'2026-11-09','IndGovtJobs','https://www.indgovtjobs.in/2015/10/Government-Jobs.html'),
('dtu-assistant-professor-2026','DTU Assistant Professors 2026','Delhi Technological University','University','Delhi',null,219,null,'2026-12-07','IndGovtJobs','https://www.indgovtjobs.in/2015/10/Government-Jobs.html')
on conflict (slug) do nothing;
