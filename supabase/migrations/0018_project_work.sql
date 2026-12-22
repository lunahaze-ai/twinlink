-- Independent project work: online applications.
begin;
alter table public.guest_applications add column if not exists country text not null default '' check (country = '' or country ~ '^[A-Z]{2}$');

alter table public.jobs add column if not exists is_project_work boolean not null default false;

-- Every role is published, which opens its online application form. Pause or close one in /admin/jobs to stop applications.
insert into public.jobs(title, slug, description, employment_type, status, created_by, is_project_work)
select role.title, role.slug, role.description, 'Contract', 'published', owner.id, true
from (values
  ('AI training', 'ai-training', 'Help AI models learn by reviewing, labelling and comparing examples.'),
  ('AI agent testing', 'agent-testing', 'Give AI agents everyday computer tasks and report what they get right and wrong.'),
  ('Workflow recording', 'workflow-recording', 'Show AI agents how routine computer work is done, step by step.'),
  ('Data entry', 'data-entry', 'Keep information accurate by entering, cleaning and checking records.'),
  ('Audio transcription', 'transcription', 'Turn recorded speech into accurate, readable text.'),
  ('Translation review', 'translation-review', 'Check that translated text is correct and sounds natural.'),
  ('Subject expert review', 'subject-expert-review', 'Use your professional knowledge to check answers written by AI.'),
  ('Website and app testing', 'software-testing', 'Try new features, find problems and write reports that are easy to act on.')
) as role(title, slug, description)
cross join (select id from public.profiles where role = 'admin' order by id limit 1) as owner
on conflict (slug) do update set is_project_work = true,
  status = case when public.jobs.status = 'draft' then 'published' else public.jobs.status end;

drop function if exists public.submit_project_application(text,text,text,text,text);
create or replace function public.submit_project_application(
  p_slug text, p_name text, p_email text, p_phone text, p_address text, p_country text,
  p_social_url text, p_resume_url text, p_details text
) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  applicant_email text := lower(btrim(coalesce(p_email,'')));
  role_id uuid;
  role_title text;
  new_id uuid;
begin
  if length(btrim(coalesce(p_name,''))) not between 2 and 150
    or length(applicant_email) > 254
    or applicant_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or length(btrim(coalesce(p_phone,''))) not between 7 and 40
    or p_phone !~ '^[+0-9().[:space:]-]+$'
    or length(regexp_replace(p_phone,'[^0-9]','','g')) not between 7 and 20
    or length(btrim(coalesce(p_address,''))) not between 5 and 600
    or coalesce(p_country,'') !~ '^[A-Z]{2}$'
    or length(coalesce(p_social_url,'')) > 2048
    or (coalesce(p_social_url,'') <> '' and (p_social_url !~ '^https://[^[:space:]]+$' or p_social_url ~ '^https://[^/?#]*@'))
    or length(coalesce(p_resume_url,'')) > 2048
    or (coalesce(p_resume_url,'') <> '' and (p_resume_url !~ '^https://[^[:space:]]+$' or p_resume_url ~ '^https://[^/?#]*@'))
    or length(btrim(coalesce(p_details,''))) not between 10 and 5000 then
    raise exception 'Invalid application details.';
  end if;
  select id, title into role_id, role_title from public.jobs
    where slug = p_slug and is_project_work and status = 'published'
    and (application_deadline is null or application_deadline >= current_date) for share;
  if not found then raise exception 'This role is not open for applications.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(applicant_email, 0));
  -- Replays do not disclose whether an email previously applied.
  if exists(select 1 from public.guest_applications where job_id = role_id and email = applicant_email) then return; end if;
  if (select count(*) from public.guest_applications where email = applicant_email and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'Please wait before submitting more applications.';
  end if;
  insert into public.guest_applications(job_id, full_name, email, phone, address, country, social_url, resume_url, cover_letter)
  values(role_id, btrim(p_name), applicant_email, btrim(p_phone), btrim(p_address), p_country, coalesce(p_social_url,''), coalesce(p_resume_url,''), btrim(p_details)) returning id into new_id;
  insert into public.notifications(user_id, title, body, href)
  select id, 'New project work application', btrim(p_name) || ' applied to ' || role_title,
    '/admin/guest-applications/' || new_id::text from public.profiles where role = 'admin';
end;
$$;

drop function if exists public.project_work_status(text);
create or replace function public.project_work_open(p_slug text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.jobs where slug = p_slug and is_project_work and status = 'published'
    and (application_deadline is null or application_deadline >= current_date));
$$;
revoke all on function public.submit_project_application(text,text,text,text,text,text,text,text,text) from public;
revoke all on function public.project_work_open(text) from public;
grant execute on function public.submit_project_application(text,text,text,text,text,text,text,text,text) to anon, authenticated;
grant execute on function public.project_work_open(text) to anon, authenticated;
commit;
