// What: loads the signed-in member's own card: their members row, which RLS lets them read, my_card_token(), the only
// way to get the secret code behind the QR on the card's back, how often their card was scanned at the DAC stand, and
// where they stand: their warns that count and a ban, through my_warns() and my_ban() (a member may not read the warns
// and bans tables, which hold everyone's). Their id and team group come from the dashboard's layout.
// Why: Jij › Overzicht and Start both show the card, so they load it the same way.
// Use: const card = useQuery(ownCardQuery(own)); or const card = await loadOwnCard(own);

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { OwnMember } from '@/hooks/useDashboard';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { isCounting, getStanding } from '@/lib/members/getStanding';
import type { Standing } from '@/lib/members/getStanding';
import { TEAM_GROUP_TITLES } from '@/lib/members/getTeamGroup';
import type { MemberCardProps, MemberCardRank } from '@/materials/components/MemberCard/MemberCard';

// One of the member's own warns that counts now, for "Waarom" under Jij.
export type OwnWarn = {
	colour: 'yellow' | 'red';
	reason: string;
	createdAt: string;
	countsUntil: string;
	isCombined: boolean;
};

// What Jij and Start show about the signed-in member.
export type OwnCard = {
	name: string;
	memberSince: string;
	card: MemberCardProps;
	standing: Standing;
	// The warns that count now, newest first.
	countingWarns: OwnWarn[];
	// The standing ban, if there is one.
	ban?: {
		since: string;
		reason: string;
	};
};

export const loadOwnCard = async (own: OwnMember): Promise<OwnCard> => {
	const supabase = getSupabase();
	const [memberResult, tokenResult, warnsResult, banResult, tierResult, visitsResult] = await Promise.all([
		supabase
			.from('members')
			.select('discord_name, discord_handle, display_name, favourite_anime, card_photo_url, rank, created_at')
			// Filtered on the member's own id: with access to Leden the same select would return every member.
			.eq('id', own.id)
			.single(),
		supabase.rpc('my_card_token'),
		supabase.rpc('my_warns'),
		supabase.rpc('my_ban'),
		// The supporter tier (Geld): from the total someone ever gave on Ko-fi, which a member may not read themselves.
		supabase.rpc('my_supporter_tier'),
		// Every scan is one visit to the stand: a card is scanned at most once per con day. RLS lets a member read their
		// own scans; head: true only counts them, without loading the rows.
		supabase
			.from('scans')
			.select('id', {
				count: 'exact',
				head: true,
			})
			.eq('member_id', own.id),
	]);

	if (memberResult.error) {
		throw memberResult.error;
	}

	if (tokenResult.error) {
		throw tokenResult.error;
	}

	if (tierResult.error) {
		throw tierResult.error;
	}

	if (warnsResult.error) {
		throw warnsResult.error;
	}

	if (banResult.error) {
		throw banResult.error;
	}

	if (visitsResult.error) {
		throw visitsResult.error;
	}

	const ownBan = banResult.data[0];
	const countingWarns = warnsResult.data.filter((warn) => isCounting(warn));
	const row = memberResult.data;
	const name = row.display_name ?? row.discord_name;
	const handle = `@${row.discord_handle}`;
	const rankLabel = RANK_LABELS[row.rank];
	// "november 2026" with a capital, as the start of a line: "November 2026".
	const month = formatDate(row.created_at, 'monthWithYear');

	return {
		name,
		memberSince: month.charAt(0).toUpperCase() + month.slice(1),
		standing: getStanding(warnsResult.data, ownBan !== undefined),
		countingWarns: countingWarns.map((warn) => ({
			colour: warn.colour,
			reason: warn.reason,
			createdAt: warn.created_at,
			countsUntil: warn.counts_until,
			isCombined: warn.is_combined,
		})),
		ban: ownBan && {
			since: ownBan.created_at,
			reason: ownBan.reason,
		},
		card: {
			// The database writes ranks with an underscore (head_yakuza), the card with a hyphen (head-yakuza).
			rank: row.rank.replace('_', '-') as MemberCardRank,
			rankLabel,
			name,
			handle,
			favoriteAnime: row.favourite_anime ?? '',
			visits: visitsResult.count ?? 0,
			teamGroup: own.teamGroup && TEAM_GROUP_TITLES[own.teamGroup],
			// The photo the member picked for their card under Gegevens; without one the card shows Amelia.
			photoUrl: row.card_photo_url ?? undefined,
			cardToken: tokenResult.data ?? undefined,
			// The rim of the card: silver, gold or opal for Shatei, Kaikei or Kyoudai, from all Ko-fi donations ever.
			tier: tierResult.data ?? undefined,
			// M, so the whole card fits beside the margins on a phone; the card grows to L from the tablet up by itself.
			size: 'm',
		},
	};
};

// The card under the key ['me', 'card'], which a save on "Jij › Gegevens" loads again with everything about the member.
export const ownCardQuery = (own: OwnMember) => queryOptions({
	queryKey: ['me', 'card'],
	queryFn: () => loadOwnCard(own),
});
