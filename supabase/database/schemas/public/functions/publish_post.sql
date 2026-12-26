-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.publish_post (
  target_post bigint,
  new_slug    text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	post public.posts;
	partnership public.post_partnerships;
	new_income_id bigint;
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'publish_post: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into post from public.posts where id = target_post for update;

	if post.id is null then
		raise exception 'publish_post: no such post' using errcode = 'no_data_found';
	end if;

	if trim(post.title) = '' or trim(post.intro) = '' or post.photo_path is null then
		raise exception 'publish_post: a post needs a photo, a title and a short description' using errcode = 'check_violation';
	end if;

	if post.is_with_partner and (post.partner_name is null or post.partner_url is null) then
		raise exception 'publish_post: a partner needs a name and a link' using errcode = 'check_violation';
	end if;

	select * into partnership from public.post_partnerships where post_id = target_post for update;

	if partnership.post_id is not null and not post.is_with_partner then
		raise exception 'publish_post: a paid partnership is with a partner' using errcode = 'check_violation';
	end if;

	if partnership.post_id is not null and partnership.live_until < (now() at time zone 'Europe/Amsterdam')::date then
		raise exception 'publish_post: the last day has passed' using errcode = 'check_violation';
	end if;

	update public.posts
	set
		status = 'published',
		slug = coalesce(post.slug, new_slug),
		published_by = coalesce(post.published_by, private.current_member_id()),
		published_at = coalesce(post.published_at, now())
	where id = target_post;

	if partnership.post_id is not null and partnership.income_id is null then
		insert into public.incomes (kind, source, description, amount_cents, received_on)
		values ('sponsor', post.partner_name, left(post.title, 200), partnership.amount_cents,
			(now() at time zone 'Europe/Amsterdam')::date)
		returning id into new_income_id;

		update public.post_partnerships set income_id = new_income_id where post_id = target_post;
	elsif partnership.post_id is not null then
		update public.incomes
		set source = post.partner_name, description = left(post.title, 200), amount_cents = partnership.amount_cents
		where id = partnership.income_id;
	end if;

	perform private.request_deploy();
end;
$function$;

COMMENT ON FUNCTION public.publish_post(bigint,text) IS 'Publishes a post or its changes, for Inhoud with edit access. No role may write the status, the address or who published directly, so publishing sets them here; end_expired_posts() also sets the status, to ended, when a paid partnership is over. A paid partnership becomes one sponsor income in Geld, kept up to date on every publish: edit access to Inhoud gives no right to write incomes, so this function writes it as its owner.';

GRANT ALL ON FUNCTION public.publish_post(bigint, text) TO authenticated;