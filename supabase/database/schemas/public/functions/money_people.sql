-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.money_people (
  member_ids bigint[]
)
  RETURNS TABLE (
    member_id  bigint,
    name       text,
    avatar_url text,
    handle     text,
    tier       public.supporter_tier
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
	select member.id, coalesce(member.display_name, member.discord_name), member.discord_avatar_url, member.discord_handle,
		private.supporter_tier(member.id)
	from public.members as member
	where member.id = any (member_ids)
		and (
			private.access_level('money') <> 'none'
			or member.id in (
				select claim.decided_by from public.expense_claims as claim where claim.member_id = private.current_member_id()
				union
				select claim.paid_by from public.expense_claims as claim where claim.member_id = private.current_member_id()
			)
		);
$function$;

COMMENT ON FUNCTION public.money_people(bigint[]) IS 'The names, photos, handles and supporter tiers of the members asked for: whoever may open Geld gets any member, and anyone else only who decided on or paid their own expense claims. Security definer because the members table lets only Leden and Beheer read every member and anyone else only their own row, and no member may execute private.supporter_tier.';

GRANT ALL ON FUNCTION public.money_people(bigint[]) TO authenticated;