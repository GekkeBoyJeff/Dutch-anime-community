-- Tests for 20261226020000_give_every_con_its_days.sql: IsekaiCon gets its one day from noon to eight, the winter
-- Heroes Dutch Comic Con its two days from ten to six, and IsekaiCon's blocks run from its opening to its closing.

begin;

select plan(3);

select results_eq(
	$$
		select con_day.day::text, con_day.opens_at::text, con_day.closes_at::text
		from public.con_edition_days as con_day
		join public.events as event on event.id = con_day.event_id
		where event.slug = 'isekaicon-2026'
	$$,
	$$ values ('2026-10-24', '12:00:00', '20:00:00') $$,
	'IsekaiCon has its one day, from noon to eight'
);

select results_eq(
	$$
		select con_day.day::text, con_day.opens_at::text, con_day.closes_at::text
		from public.con_edition_days as con_day
		join public.events as event on event.id = con_day.event_id
		where event.slug = 'heroes-dutch-comic-con-winter-2026'
		order by con_day.day
	$$,
	$$ values ('2026-11-21', '10:00:00', '18:00:00'), ('2026-11-22', '10:00:00', '18:00:00') $$,
	'the winter Heroes Dutch Comic Con has both its days, from ten to six'
);

select results_eq(
	$$
		select
			to_char(min(block.starts_at) at time zone 'Europe/Amsterdam', 'HH24:MI'),
			to_char(max(block.ends_at) at time zone 'Europe/Amsterdam', 'HH24:MI'),
			sum(extract(epoch from block.ends_at - block.starts_at))::int / 60
		from public.blocks as block
		join public.con_edition_days as con_day on con_day.id = block.day_id
		join public.events as event on event.id = con_day.event_id
		where event.slug = 'isekaicon-2026'
	$$,
	$$ values ('12:00', '20:00', 480) $$,
	'IsekaiCon''s blocks fill its day from twelve to eight, without a gap'
);

select * from finish();

rollback;
