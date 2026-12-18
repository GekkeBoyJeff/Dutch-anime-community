// What: the name of each photo a member can pick for their card: their Discord photo or Amelia.
// Why: "Jij › Gegevens" offers the choice and "Jij › Overzicht" says which one is picked, in the same words.
// Use: CARD_PHOTO_LABELS[ownCard.cardPhoto]

import type { Enums } from '@/types/database.types';

export const CARD_PHOTO_LABELS: Record<Enums<'card_photo'>, string> = {
	discord: 'Discord-foto',
	amelia: 'Amelia',
};
