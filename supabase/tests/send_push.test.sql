-- pgTAP tests for Web Push (migration send_push): the secret key (role service_role) reads what the Edge
-- Function send-push needs and removes gone installs, nothing more; a new notification asks send-push to
-- push it only when Vault holds the project address and the secret key; and a member subscribes only for
-- himself. Everything runs in one transaction that is rolled back at the end, so the queued requests are
-- never sent.

begin;

select plan(14);

-- Two test people, created as the database owner so RLS does not get in the way here.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values
	('c0000000-0000-4000-8000-000000000001', 'pgtap-push-1@test.invalid', '{"provider": "email"}', '{}'),
	('c0000000-0000-4000-8000-000000000002', 'pgtap-push-2@test.invalid', '{"provider": "email"}', '{}');

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle)
values
	('50000000000000001', 'c0000000-0000-4000-8000-000000000001', 'Name Surname', 'push_member_1'),
	('50000000000000002', 'c0000000-0000-4000-8000-000000000002', 'Name Surname', 'push_member_2');

insert into public.push_subscriptions (member_id, endpoint, p256dh_key, auth_secret)
select id, 'https://push.test.invalid/' || discord_handle, 'p256dh', 'auth'
from public.members
where discord_handle in ('push_member_1', 'push_member_2');


-- ---------------------------------------------------------------------------------------------------
-- The secret key: read the notification, the choice and the installs; delete installs (5)
-- ---------------------------------------------------------------------------------------------------

select ok(
	has_column_privilege('service_role', 'public.notifications', 'title', 'select')
		and has_column_privilege('service_role', 'public.notification_preferences', 'push', 'select')
		and has_column_privilege('service_role', 'public.push_subscriptions', 'auth_secret', 'select'),
	'service_role reads what send-push needs'
);
select ok(
	not has_table_privilege('service_role', 'public.notifications', 'insert')
		and not has_table_privilege('service_role', 'public.notifications', 'update')
		and not has_table_privilege('service_role', 'public.notifications', 'delete')
		and not has_table_privilege('service_role', 'public.notification_preferences', 'update')
		and not has_table_privilege('service_role', 'public.push_subscriptions', 'insert'),
	'service_role changes nothing else in the notification tables'
);
select ok(
	not has_function_privilege('anon', 'private.send_push_for_notification()', 'execute')
		and not has_function_privilege('authenticated', 'private.send_push_for_notification()', 'execute')
		and not has_function_privilege('service_role', 'private.send_push_for_notification()', 'execute'),
	'nobody calls the trigger function directly'
);

set local role service_role;
select lives_ok(
	$$ delete from public.push_subscriptions where endpoint = 'https://push.test.invalid/push_member_2' $$,
	'service_role removes a gone install'
);
reset role;

select is(
	(select count(*)::int from public.push_subscriptions where endpoint like 'https://push.test.invalid/%'),
	1,
	'the gone install was removed'
);


-- ---------------------------------------------------------------------------------------------------
-- The trigger: nothing without Vault, one request to send-push with it (6)
-- ---------------------------------------------------------------------------------------------------

select has_trigger('public', 'notifications', 'send_push_for_notification', 'notifications has the push trigger');

create temporary table queued_before as select coalesce(max(id), 0) as id from net.http_request_queue;

insert into public.notifications (member_id, kind, title)
select id, 'events', 'Zonder Vault' from public.members where discord_handle = 'push_member_1';

select is(
	(select count(*)::int from net.http_request_queue where id > (select id from queued_before)),
	0,
	'without the Vault entries a notification sends nothing (the local state)'
);

select vault.create_secret('https://project-ref.supabase.co', 'supabase_url');
select vault.create_secret('sb_secret_pgtap', 'supabase_secret_key');

insert into public.notifications (member_id, kind, title)
select id, 'events', 'Met Vault' from public.members where discord_handle = 'push_member_1';

select is(
	(select count(*)::int from net.http_request_queue where id > (select id from queued_before)),
	1,
	'with the Vault entries a notification queues one request'
);
select is(
	(select url from net.http_request_queue where id > (select id from queued_before)),
	'https://project-ref.supabase.co/functions/v1/send-push',
	'the request goes to send-push'
);
select is(
	(
		select convert_from(body, 'utf8')::jsonb ->> 'notification_id'
		from net.http_request_queue
		where id > (select id from queued_before)
	),
	(select id::text from public.notifications where title = 'Met Vault'),
	'the request carries the notification id'
);
select is(
	(select headers ->> 'apikey' from net.http_request_queue where id > (select id from queued_before)),
	'sb_secret_pgtap',
	'the request carries the secret key as apikey'
);


-- ---------------------------------------------------------------------------------------------------
-- The browser: a member subscribes and reads only for himself (3)
-- ---------------------------------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub": "c0000000-0000-4000-8000-000000000002", "role": "authenticated"}', true);
set local role authenticated;
select lives_ok(
	$$
		insert into public.push_subscriptions (endpoint, p256dh_key, auth_secret)
		values ('https://push.test.invalid/push_member_2_new', 'p256dh', 'auth')
	$$,
	'a signed-in member stores his own subscription'
);
select is(
	(select count(*)::int from public.push_subscriptions where endpoint like 'https://push.test.invalid/%'),
	1,
	'a signed-in member sees only his own subscriptions'
);
select throws_ok(
	$$
		insert into public.push_subscriptions (member_id, endpoint, p256dh_key, auth_secret)
		select id, 'https://push.test.invalid/stolen', 'p256dh', 'auth'
		from public.members where discord_handle = 'push_member_1'
	$$,
	'42501',
	null,
	'a signed-in member cannot store a subscription for someone else'
);
reset role;
select set_config('request.jwt.claims', '', true);

select * from finish();

rollback;
