-- Two steps of Inhoud in the audit log, so Beheer › Logboek shows them under Inhoud, the same way the migration
-- web_developer_column_and_more_logs logs a paid claim and a published event: a post that goes live ("Publiceerde
-- <titel>") and a page version the web developer approves ("Keurde <pagina> goed"). The rest of a page's history stays
-- in page_versions (who edited, sent and approved each version).


-- Trigger function that logs a post the moment it goes live: made as published (the seed) or published by
-- publish_post() in migration create_content. Publishing changes again does not log a second time. The one who did it
-- is the signed-in member, or who published it when it happened in the database itself. The title is copied into the
-- details, so the log keeps it after the post is renamed. SECURITY DEFINER because nobody may insert into audit_log
-- directly.
create function private.log_post_published()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		coalesce(private.current_member_id(), new.published_by),
		'post_published',
		jsonb_build_object('post_id', new.id, 'title', new.title, 'slug', new.slug)
	);
	return new;
end;
$$;

create trigger log_post_published
after insert or update of status on public.posts
for each row execute function private.log_post_published();

-- Trigger function that logs a page version the moment it goes live through approve_page_version(). Who sent it is
-- the subject; the page's title is copied into the details, so the log keeps it after the page is removed.
create function private.log_page_version_approved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.status <> 'live' or old.status = 'live' then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	select
		coalesce(private.current_member_id(), new.decided_by),
		'page_version_approved',
		new.sent_by,
		jsonb_build_object('page_id', page.id, 'version_id', new.id, 'title', page.title, 'path', page.path)
	from public.pages as page
	where page.id = new.page_id;
	return new;
end;
$$;

create trigger log_page_version_approved
after update of status on public.page_versions
for each row execute function private.log_page_version_approved();

revoke all on function
	private.log_post_published(),
	private.log_page_version_approved()
from public, anon, authenticated, service_role;
