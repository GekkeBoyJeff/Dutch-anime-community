// What: the label that says how far the hints of an anime are: "✓ 3 hints" in green once it can be drawn, otherwise how
// many there are, in grey.
// Why: what a search found shows it on the cover, and the library beside the title of a row.
// Use: <AnimePoster anime={anime} tag={getHintTag(hintCount)} />

import type { TagProps } from '@/materials/basics/Tag/Tag';
import { canDrawAnime } from '@/modules/pictionary/lib/findAnimeHints';
import { MAX_HINTS } from '@/modules/pictionary/lib/hintShape';

export const getHintTag = (hintCount: number): TagProps => {
	if (canDrawAnime(hintCount)) {
		return {
			value: `${MAX_HINTS} hints`,
			tone: 'good',
			icon: 'check',
		};
	}

	return {
		value: hintCount === 0 ? 'Nog geen hints' : `${hintCount} van ${MAX_HINTS} hints`,
		tone: 'expired',
	};
};
