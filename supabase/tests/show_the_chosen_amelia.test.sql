-- pgTAP tests for the migrations that let a member pick an Amelia (add_amelia_card_photos, show_the_chosen_amelia,
-- add_more_card_photos, show_more_card_photos): the photo on a member's card follows
-- their choice at once, the Discord photo shows only to who picked it, and a member may pick an Amelia themselves.
-- Everything runs in one transaction that is rolled back at the end.

begin;

select plan(11);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000a0a1', 'pgtap-amelia@example.com');

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, discord_avatar_url)
values ('900000000000000801', '00000000-0000-0000-0000-00000000a0a1', 'Name', 'pgtap_amelia', 'https://example.com/discord.png');

create function pg_temp.photo_of_card() returns text language sql as $$
	select card_photo_url from public.members where discord_handle = 'pgtap_amelia'
$$;

select is(pg_temp.photo_of_card(), 'https://example.com/discord.png', 'a new member has their Discord photo on their card');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000a0a1", "role": "authenticated"}';

select lives_ok(
	$$ update public.members set card_photo = 'amelia_waving' where discord_handle = 'pgtap_amelia' $$,
	'a member may pick an Amelia for their own card'
);
select is(pg_temp.photo_of_card(), '/media/amelia-zwaait.webp', 'the waving Amelia');

update public.members set card_photo = 'amelia_hugging' where discord_handle = 'pgtap_amelia';
select is(pg_temp.photo_of_card(), '/media/amelia-knuffel.webp', 'the hugging Amelia');

update public.members set card_photo = 'amelia_peeking' where discord_handle = 'pgtap_amelia';
select is(pg_temp.photo_of_card(), '/media/amelia-gluurt.webp', 'the peeking Amelia');

update public.members set card_photo = 'amelia_drinking' where discord_handle = 'pgtap_amelia';
select is(pg_temp.photo_of_card(), '/media/amelia-sapje.webp', 'Amelia with a drink');

update public.members set card_photo = 'amelia_painting' where discord_handle = 'pgtap_amelia';
select is(pg_temp.photo_of_card(), '/media/amelia-schildert.webp', 'the painting Amelia');

update public.members set card_photo = 'amelia_picnicking' where discord_handle = 'pgtap_amelia';
select is(pg_temp.photo_of_card(), '/media/amelia-picknick.webp', 'Amelia at a picnic');

update public.members set card_photo = 'amelia_christmas' where discord_handle = 'pgtap_amelia';
select is(pg_temp.photo_of_card(), '/media/amelia-kerst.webp', 'Amelia in a Christmas hat');

update public.members set card_photo = 'amelia' where discord_handle = 'pgtap_amelia';
select is(pg_temp.photo_of_card(), null, 'her portrait is no photo at all: a face without one shows it');

update public.members set card_photo = 'discord' where discord_handle = 'pgtap_amelia';
select is(pg_temp.photo_of_card(), 'https://example.com/discord.png', 'back to the Discord photo');

select * from finish();

rollback;
