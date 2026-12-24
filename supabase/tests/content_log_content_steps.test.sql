-- pgTAP tests for migration log_content_steps: publishing a post and approving a page version each write one log row
-- with who did it and the title, and publishing the same post again writes none. Everything runs in one transaction
-- that is rolled back at the end.

begin;
\ir test_people.psql

select plan(4);

select pg_temp.make_member('cl_editor', 'stand_staff', 'editor');
select pg_temp.make_member('cl_developer', 'stand_staff', 'web_developer');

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
