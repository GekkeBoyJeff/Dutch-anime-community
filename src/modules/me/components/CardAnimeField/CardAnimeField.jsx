import { useQuery } from '@tanstack/react-query';
import { useDeferredValue, useMemo, useState } from 'react';

import Autocomplete from '@/materials/forms/Autocomplete/Autocomplete';
import type { AutocompleteOption } from '@/materials/forms/Autocomplete/Autocomplete';
import Field from '@/materials/forms/Field/Field';
import { animeTitlesQuery } from '@/modules/pictionary/data/animeCatalog';
import { getDisplayTitle, getTitleFacts } from '@/modules/pictionary/lib/readAnimeCatalog';
import { searchAnimeTitles } from '@/modules/pictionary/lib/searchAnime';

export type CardAnimeFieldProps = {
	// The anime as it is typed or chosen.
	value: string;
	// Called with the anime as it is typed, and with its whole title when a suggestion is chosen.
	onValueChange: (value: string) => void;
};

// The longest title the database keeps (members_favourite_anime_check); a few titles are longer.
const MAX_LENGTH = 100;
const SUGGESTION_COUNT = 5;

/**
 * CardAnimeField is the field of the favourite anime on your member card, under "Jij › Gegevens" and in "Kaart
 * afmaken": while you type it suggests the anime you may mean, in English first, with abbreviations and typos
 * understood. An anime it does not know can be typed as well.
 *
 * The titles load once the field gets the cursor: nobody else on the page needs them. Until they are there, and when
 * they do not load, the field takes what is typed. The search runs in the background, so typing never waits for it.
 */
const CardAnimeField = ({
	value,
	onValueChange,
}: CardAnimeFieldProps) => {
	const [isUsed, setIsUsed] = useState(false);
	const titles = useQuery({
		...animeTitlesQuery(),
		enabled: isUsed,
	});
	const searchedText = useDeferredValue(value);
	const items = useMemo((): AutocompleteOption[] => (
		searchAnimeTitles(titles.data ?? [], searchedText).slice(0, SUGGESTION_COUNT).map((anime) => ({
			value: getDisplayTitle(anime).slice(0, MAX_LENGTH),
			description: getTitleFacts(anime),
		}))
	), [titles.data, searchedText]);

	return (
		<Field label="Favoriete anime">
			<Autocomplete
				value={value}
				items={items}
				maxLength={MAX_LENGTH}
				placeholder="Zoek een anime"
				onValueChange={onValueChange}
				onFocus={() => setIsUsed(true)}
			/>
		</Field>
	);
};

export default CardAnimeField;
