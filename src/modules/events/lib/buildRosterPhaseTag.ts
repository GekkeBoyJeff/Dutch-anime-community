// What: the tag that says where a con's roster stands: "Open" while the staff chooses, "Indelen" while the event team
// deals it out, "Verstuurd" or "Vast" after that, and "Con-dag" on the day.
// Why: the strip above the roster and the panel of "Mijn blokken" name the phase in the same word and colour.
// Use: <Tag {...buildRosterPhaseTag(edition)} isPill />

import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';

export const buildRosterPhaseTag = ({ phase, settings }: LoadedConEdition): TagProps => {
	switch (phase) {
		case 'open':
		case 'passing':
			return {
				value: 'Open',
				tone: 'open',
			};
		case 'dealing':
			return {
				value: 'Indelen',
				tone: 'open',
			};
		case 'fixed':
			return settings.team_fills_roster
				? {
					value: 'Verstuurd',
					tone: 'good',
				}
				: {
					value: 'Vast',
					tone: 'expired',
				};
		case 'on_the_day':
			return {
				value: 'Con-dag',
				tone: 'open',
			};
	}
};
