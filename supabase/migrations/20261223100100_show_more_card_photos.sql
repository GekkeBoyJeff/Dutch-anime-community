-- The photo a member's card and the site show (members.card_photo_url), now that there are eight Amelias to pick from
-- (add_more_card_photos). It stays the one place that decides it; every choice there was keeps its picture.

alter table public.members
	alter column card_photo_url set expression as (
		case card_photo
			when 'discord' then discord_avatar_url
			when 'amelia_waving' then '/media/amelia-zwaait.webp'
			when 'amelia_hugging' then '/media/amelia-knuffel.webp'
			when 'amelia_peeking' then '/media/amelia-gluurt.webp'
			when 'amelia_drinking' then '/media/amelia-sapje.webp'
			when 'amelia_painting' then '/media/amelia-schildert.webp'
			when 'amelia_picnicking' then '/media/amelia-picknick.webp'
			when 'amelia_christmas' then '/media/amelia-kerst.webp'
		end
	);
