// What: where a member stands in the Discord server: how many yellow and red warns count right now, and whether they
// are banned.
// Why: Leden (the list and a dossier), Jij and Start all show it, so they count the same way here. The database
// counts the same way in give_warn() (migration create_moderation): a warn counts until its end date, unless it was
// revoked or merged into a red one.
// Use: .select(`id, ${STANDING_COLUMNS}`); then const standing = getStanding(member.warns, member.bans.length > 0);

import type { Database } from '@/types/database.types';

type WarnColour = Database['public']['Enums']['warn_colour'];

// What the count needs to know about one warn. A member's own warns (my_warns) come without revoked_at, because the
// revoked ones are left out there.
export type CountedWarn = {
	colour: WarnColour;
	counts_until: string;
	merged_into: number | null;
	revoked_at?: string | null;
};

// The columns of a members select that getStanding needs: their warns, and their bans to see whether one stands (with
// .is('bans.lifted_at', null)). A member row has three links to warns (the member, who gave it, who revoked it), so the
// embed names the one it means.
export const STANDING_COLUMNS = 'warns!warns_member_id_fkey(colour, counts_until, merged_into, revoked_at), bans!bans_member_id_fkey(lifted_at)';

// The red warn that makes a ban: the third that counts. give_warn() proposes the ban at the same count.
export const RED_WARNS_FOR_A_BAN = 3;

export type Standing = {
	yellow: number;
	red: number;
	isBanned: boolean;
};

// The status pill's words and colour, as getStandingTag gives them.
export type StandingTag = {
	value: string;
	tone: 'good' | 'yellow' | 'red';
};

// Whether a warn counts right now.
export const isCounting = (warn: CountedWarn, now = new Date()): boolean => !warn.revoked_at
	&& warn.merged_into === null
	&& new Date(warn.counts_until) > now;

// How many yellow and red warns count, and whether there is a ban.
export const getStanding = (warns: CountedWarn[], isBanned: boolean): Standing => {
	let yellow = 0;
	let red = 0;

	for (const warn of warns) {
		if (!isCounting(warn)) {
			continue;
		}

		if (warn.colour === 'yellow') {
			yellow += 1;
		} else {
			red += 1;
		}
	}

	return {
		yellow,
		red,
		isBanned,
	};
};

// The status pill: "Gebannen", "1 rode warn", "1 gele warn", or the words for "all is well", which differ per screen
// ("In orde" in a list, "Alles in orde" under Jij).
export const getStandingTag = (standing: Standing, fineLabel = 'In orde'): StandingTag => {
	if (standing.isBanned) {
		return {
			value: 'Gebannen',
			tone: 'red',
		};
	}

	const redLabel = standing.red === 1 ? '1 rode warn' : `${standing.red} rode warns`;

	if (standing.red > 0 && standing.yellow > 0) {
		return {
			value: `${standing.red} rode en ${standing.yellow} gele warn`,
			tone: 'red',
		};
	}

	if (standing.red > 0) {
		return {
			value: redLabel,
			tone: 'red',
		};
	}

	if (standing.yellow > 0) {
		return {
			value: `${standing.yellow} gele warn`,
			tone: 'yellow',
		};
	}

	return {
		value: fineLabel,
		tone: 'good',
	};
};
