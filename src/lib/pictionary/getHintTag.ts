// What: the label that says how far the hints of an anime are: "✓ 3 hints" in green once it can be drawn, otherwise how
// many there are, in grey.
// Why: what a search found shows it on the cover, and the library beside the title of a row.
// Use: <AnimePoster anime={anime} tag={getHintTag(hintCount)} />

import { canDrawAnime } from '@/lib/pictionary/findAnimeHints';
import { MAX_HINTS } from '@/lib/pictionary/hintShape';
import type { TagProps } from '@/materials/basics/Tag/Tag';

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
