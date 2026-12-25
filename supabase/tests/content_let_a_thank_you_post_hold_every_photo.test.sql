-- pgTAP tests that a thank-you post holds every photo of its event up to 100, never more, and never an address with a
-- scheme, and that its figures are a list of objects with only a value and a label, both text, also when an editor
-- saves them.

begin;
\ir test_people.psql

select plan(10);

select pg_temp.make_member('ty_editor', 'stand_staff', 'editor');

select lives_ok(
	$$
		insert into public.posts (kind, title, photo_paths)
		select 'thank_you', 'Pgtap bedankt', array_agg(number || '.webp') from generate_series(1, 24) as number
	$$,
	'a thank-you post holds 24 photos'
);
select throws_ok(
	$$
		insert into public.posts (kind, title, photo_paths)
		select 'thank_you', 'Pgtap te veel', array_agg(number || '.webp') from generate_series(1, 101) as number
	$$,
	'23514', null, 'a thank-you post holds no more than 100 photos'
);
select throws_ok(
	$$ insert into public.posts (kind, title, photo_paths) values ('thank_you', 'Pgtap link', array['javascript:alert(1)']) $$,
	'23514', null, 'a photo is never an address with a scheme'
);

-- The figures, saved as an editor, as the post editor saves them when an event is chosen (loadThanks).
select pg_temp.sign_in('ty_editor');
select lives_ok(
	$$
		insert into public.posts (kind, title, figures) values ('thank_you', 'Pgtap cijfers', '[
			{"value": "412", "label": "kaarten gescand"},
			{"value": "96", "label": "voor het eerst bij de stand"},
			{"value": "3", "label": "van de staff"}
		]')
	$$,
	'an editor saves the figures that choosing an event gives'
);
select lives_ok(
	$$ insert into public.posts (kind, title) values ('thank_you', 'Pgtap geen cijfers') $$,
	'a post without figures has an empty list'
);
select throws_ok(
	$$ insert into public.posts (kind, title, figures) values ('thank_you', 'Pgtap getal', '[{"value": 412, "label": "kaarten gescand"}]') $$,
	'23514', null, 'a value is text, never a number'
);
select throws_ok(
	$$ insert into public.posts (kind, title, figures) values ('thank_you', 'Pgtap zonder label', '[{"value": "412"}]') $$,
	'23514', null, 'every figure has a label'
);
select throws_ok(
	$$ insert into public.posts (kind, title, figures) values ('thank_you', 'Pgtap extra', '[{"value": "412", "label": "kaarten gescand", "icon": "card"}]') $$,
	'23514', null, 'a figure holds only a value and a label'
);
select throws_ok(
	$$ insert into public.posts (kind, title, figures) values ('thank_you', 'Pgtap tekst', '["412 kaarten gescand"]') $$,
	'23514', null, 'a figure is an object, never a text'
);
select throws_ok(
	format(
		$$ update public.posts set figures = '[{"value": {"count": 412}, "label": "kaarten gescand"}]' where id = %s $$,
		(select id from public.posts where title = 'Pgtap cijfers')
	),
	'23514', null, 'a saved post gets no figure of another shape either'
);

select * from finish();
rollback;
