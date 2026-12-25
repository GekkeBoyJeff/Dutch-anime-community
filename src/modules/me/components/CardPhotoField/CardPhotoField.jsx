import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Hint from '@/materials/dashboard/Hint/Hint';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import { CARD_PHOTOS, getCardPhotoUrl } from '@/modules/me/lib/cardPhotos';
import type { Enums } from '@/types/database.types';

export type CardPhotoFieldProps = {
	// The chosen photo.
	value: Enums<'card_photo'>;
	// The member's Discord photo. Defaults to none: Amelia, as their card then shows her too.
	discordPhotoUrl?: string;
	// Called with the photo that was chosen.
	onValueChange: (value: Enums<'card_photo'>) => void;
};

/**
 * CardPhotoField is the choice of the photo on your member card: your Discord photo, or one of the Amelias, with a line
 * under it that says what the choice means.
 */
const CardPhotoField = ({
	value,
	discordPhotoUrl,
	onValueChange,
}: CardPhotoFieldProps) => (
	<>
		<RadioGroup
			variant="face"
			ariaLabel="Foto op je kaart"
			value={value}
			items={CARD_PHOTOS.map((photo) => ({
				value: photo.value,
				label: photo.shortLabel,
				heading: photo.heading,
				media: {
					src: getCardPhotoUrl(photo.value, discordPhotoUrl) ?? AMELIA_PHOTO,
					alt: photo.label,
				},
			}))}
			onValueChange={(chosen) => onValueChange(chosen as Enums<'card_photo'>)}
		/>
		<Hint text={value === 'discord' ? 'Verandert mee als je je foto in Discord aanpast.' : 'Je eigen foto blijft dan van je kaart af.'} />
	</>
);

export default CardPhotoField;
