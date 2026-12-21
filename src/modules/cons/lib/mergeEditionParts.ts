// What: an edition's Informatie, part by part: each of the convention's parts in its order, as the edition has it
// (hidden, changed for the edition, or as it is), then the edition's own parts, each with a key of its own.
// Why: the edition's tab shows the parts that are not hidden, and its form starts from all of them, so both read the
// edition the same way.
// Use: const parts = mergeEditionParts(conventionParts, editionParts); parts.filter((part) => !part.isHidden)

import type { Fact } from '@/materials/components/FactList/FactList';
import type { PracticalDraftPart } from '@/modules/cons/components/ConventionPracticalEditor/PracticalPartFields';
import type { LoadedPracticalPart } from '@/modules/cons/data/practicalParts';
import type { Enums } from '@/types/database.types';

// One row of what an edition holds of its own: a part of the convention hidden or changed, or a part of its own.
export type EditionPart = {
	// Its row.
	id: number;
	// The part of the convention it stands for. Defaults to none: a part of the edition's own.
	conventionPartId?: number;
	// Whether that part of the convention is hidden for the edition.
	isHidden: boolean;
	// The name, icon and lines it shows instead. Defaults to none: a hidden part.
	title?: string;
	icon?: Enums<'practical_part_icon'>;
	facts?: Fact[];
};

export const mergeEditionParts = (conventionParts: LoadedPracticalPart[], editionParts: EditionPart[]): PracticalDraftPart[] => {
	const parts: PracticalDraftPart[] = [];

	for (const conventionPart of conventionParts) {
		const change = editionParts.find((part) => part.conventionPartId === conventionPart.id);

		parts.push({
			key: `convention-${conventionPart.id}`,
			title: change?.title ?? conventionPart.title,
			icon: change?.icon ?? conventionPart.icon,
			facts: change?.facts ?? conventionPart.facts,
			conventionPart,
			isHidden: change?.isHidden ?? false,
			isChanged: change !== undefined && !change.isHidden,
		});
	}

	for (const part of editionParts) {
		if (part.conventionPartId === undefined) {
			parts.push({
				key: `edition-${part.id}`,
				title: part.title ?? '',
				icon: part.icon ?? 'info',
				facts: part.facts ?? [],
			});
		}
	}

	return parts;
};
