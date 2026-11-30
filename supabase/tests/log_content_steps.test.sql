-- pgTAP tests for migration log_content_steps: publishing a post and approving a page version each write one log row
-- with who did it and the title, and publishing the same post again writes none. Everything runs in one transaction
-- that is rolled back at the end.

begin;

select plan(4);

-- Test people, created as the database owner so RLS does not get in the way.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e2000000-0000-4000-8000-00000000000' || number)::uuid, 'pgtap-content-logs' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 2) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
values
	('7200000000000000001', 'e2000000-0000-4000-8000-000000000001', 'Name Surname', 'cl_editor', 'stand_staff'),
	('7200000000000000002', 'e2000000-0000-4000-8000-000000000002', 'Name Surname', 'cl_developer', 'stand_staff');

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'cl_editor'
union all
select id, 'web_developer'::public.internal_role from public.members where discord_handle = 'cl_developer';

-- A page with an empty live version and a waiting version, and a post ready to publish.
insert into public.pages (path, title) values ('/pgtap-log-pagina', 'Pgtap log pagina');
insert into public.page_versions (page_id, blocks, status)
select id, '[]', 'live' from public.pages where path = '/pgtap-log-pagina';
update public.pages set live_version_id = (
	select version.id from public.page_versions as version join public.pages as page on page.id = version.page_id
	where page.path = '/pgtap-log-pagina'
) where path = '/pgtap-log-pagina';
insert into public.page_versions (page_id, blocks, status, sent_by)
select page.id, '[]', 'waiting', editor.id
from public.pages as page
cross join (select id from public.members where discord_handle = 'cl_editor') as editor
where page.path = '/pgtap-log-pagina';
insert into public.posts (kind, title, intro, photo_path) values ('news', 'Pgtap log post', 'Kort.', '/media/dac-stand.jpg');

-- Signs in as a test person: their user id in the JWT claims (what auth.uid() reads), as the authenticated role.
create function pg_temp.sign_in(handle text)
returns void
language plpgsql
as $$
declare
	user_id uuid;
begin
	reset role;
	select auth_user_id into user_id from public.members where discord_handle = handle;
	perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
	set local role authenticated;
end;
$$;

create function pg_temp.post_id()
returns bigint
language sql
security definer
as $$
	select id from public.posts where title = 'Pgtap log post';
$$;

create function pg_temp.waiting_version_id()
returns bigint
language sql
security definer
as $$
	select version.id from public.page_versions as version join public.pages as page on page.id = version.page_id
	where page.path = '/pgtap-log-pagina' and version.status = 'waiting';
$$;

select pg_temp.sign_in('cl_editor');
select public.publish_post(pg_temp.post_id(), 'pgtap-log-post');
select public.publish_post(pg_temp.post_id(), 'pgtap-log-post');
reset role;

select results_eq(
	$$ select actor.discord_handle, log.details ->> 'title'
	from public.audit_log as log join public.members as actor on actor.id = log.actor_member_id
	where log.action = 'post_published' and (log.details ->> 'post_id')::bigint = pg_temp.post_id() $$,
	$$ values ('cl_editor', 'Pgtap log post') $$,
	'publishing a post logs who published it and the title'
);
select is(
	(select count(*)::int from public.audit_log where action = 'post_published' and (details ->> 'post_id')::bigint = pg_temp.post_id()),
	1, 'publishing it again logs nothing new'
);

select pg_temp.sign_in('cl_developer');
select public.approve_page_version(pg_temp.waiting_version_id());
reset role;

select results_eq(
	$$ select actor.discord_handle, subject.discord_handle, log.details ->> 'title'
	from public.audit_log as log
	join public.members as actor on actor.id = log.actor_member_id
	join public.members as subject on subject.id = log.subject_member_id
	where log.action = 'page_version_approved' and log.details ->> 'path' = '/pgtap-log-pagina' $$,
	$$ values ('cl_developer', 'cl_editor', 'Pgtap log pagina') $$,
	'approving a page logs who approved it, who sent it and the page'
);
select is(
	(select count(*)::int from public.audit_log where action = 'page_version_approved' and details ->> 'path' = '/pgtap-log-pagina'),
	1, 'one log row per approval'
);

select * from finish();

rollback;
