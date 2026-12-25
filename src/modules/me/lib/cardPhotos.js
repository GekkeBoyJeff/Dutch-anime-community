// What: every photo a member can pick for their card, in the order they choose from: their Discord photo, or one of
// the Amelias.
// Why: the choice itself and "Jij › Overzicht" name each photo in the same words. The database gives the card its photo
// (members.card_photo_url), so a new picture here is a migration too.
// Use: CARD_PHOTOS.find((photo) => photo.value === ownCard.cardPhoto)?.label
// <MemberCard photoUrl={getCardPhotoUrl(chosen, discordPhotoUrl)} /> shows a choice before it is saved.

import type { Enums } from '@/types/database.types';

export type CardPhoto = {
	// The choice as the database stores it.
	value: Enums<'card_photo'>;
	// Its name on its own: "Amelia zwaait".
	label: string;
	// The word under its picture in the choice, where its group says whose picture it is: "Zwaait".
	shortLabel: string;
	// The name of the group that starts with it in the choice: "Amelia". Defaults to none: it stands in the group before it.
	heading?: string;
	// Its picture. Defaults to none: the member's own Discord photo, and Amelia's portrait, which every face without a
	// photo shows.
	src?: string;
};

export const CARD_PHOTOS: CardPhoto[] = [
	{
		value: 'discord',
		label: 'Discord-foto',
		shortLabel: 'Jij',
		heading: 'Discord',
	},
	{
		value: 'amelia_waving',
		label: 'Amelia zwaait',
		shortLabel: 'Zwaait',
		heading: 'Amelia',
		src: '/media/amelia-zwaait.webp',
	},
	{
		value: 'amelia_hugging',
		label: 'Amelia knuffelt',
		shortLabel: 'Knuffel',
		src: '/media/amelia-knuffel.webp',
	},
	{
		value: 'amelia_peeking',
		label: 'Amelia gluurt',
		shortLabel: 'Gluurt',
		src: '/media/amelia-gluurt.webp',
	},
	{
		value: 'amelia',
		label: 'Amelia',
		shortLabel: 'Portret',
	},
	{
		value: 'amelia_drinking',
		label: 'Amelia met een sapje',
		shortLabel: 'Sapje',
		src: '/media/amelia-sapje.webp',
	},
	{
		value: 'amelia_painting',
		label: 'Amelia schildert',
		shortLabel: 'Schildert',
		src: '/media/amelia-schildert.webp',
	},
	{
		value: 'amelia_picnicking',
		label: 'Amelia picknickt',
		shortLabel: 'Picknick',
		src: '/media/amelia-picknick.webp',
	},
	{
		value: 'amelia_christmas',
		label: 'Amelia met een kerstmuts',
		shortLabel: 'Kerst',
		src: '/media/amelia-kerst.webp',
	},
];

// The picture of a choice: none for a member without a Discord photo and for Amelia's portrait, which every face without
// a photo shows.
export const getCardPhotoUrl = (choice: Enums<'card_photo'>, discordPhotoUrl?: string): string | undefined => {
	if (choice === 'discord') {
		return discordPhotoUrl;
	}

	return CARD_PHOTOS.find((photo) => photo.value === choice)?.src;
};
