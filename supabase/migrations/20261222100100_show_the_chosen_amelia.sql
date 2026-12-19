-- The photo a member's card and the site show (members.card_photo_url), now that there are four Amelias to pick from
-- (add_amelia_card_photos). It stays the one place that decides it: a Discord photo, the picture of the Amelia they
-- picked, or none. None is still Amelia's portrait, which every face without a photo shows (Avatar and MemberCard in the
-- code), so whoever had picked Amelia keeps the same card. who_goes(), event_hosts(), team_members(), event_scans(),
-- search_visitors() and scanning a card all return this column, so they follow by themselves.

alter table public.members
	alter column card_photo_url set expression as (
		case card_photo
			when 'discord' then discord_avatar_url
			when 'amelia_waving' then '/media/amelia-zwaait.webp'
			when 'amelia_hugging' then '/media/amelia-knuffel.webp'
			when 'amelia_peeking' then '/media/amelia-gluurt.webp'
		end
	);
