// What: loads the signed-in member's own card: their members row, which RLS lets them read, my_card_token(), the only
// way to get the secret code behind the QR on the card's back, how often their card was scanned at the DAC stand (or,
// for someone in the team, their group, from their rank and their own roles), and where they stand: their warns that
// count and a ban, through my_warns() and my_ban() (a member may not read the warns and bans tables, which hold
// everyone's).
// Why: Jij › Overzicht and Start both show the card, so they load it the same way.
// Use: const card = await loadOwnCard();

import { RANK_LABELS } from '@/lib/dashboardModules';
import { isCounting, getStanding } from '@/lib/getStanding';
import type { Standing } from '@/lib/getStanding';
import { getTeamGroup, TEAM_GROUP_TITLES } from '@/lib/getTeamGroup';
import { getSupabase } from '@/lib/supabase';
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
	handle: string;
	avatarUrl?: string;
	rankLabel: string;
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

// Loads the signed-in member's row and card token. The dashboard layout only shows a page with a session, so it is
// there.
export const loadOwnCard = async (): Promise<OwnCard> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('The own card needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const [memberResult, tokenResult, warnsResult, banResult, tierResult] = await Promise.all([
		supabase
			.from('members')
			.select('id, discord_name, discord_handle, discord_avatar_url, display_name, favourite_anime, card_photo_url, rank, created_at')
			// Filtered on the own user: with access to Leden the same select would return every member.
			.eq('auth_user_id', session.user.id)
			.single(),
		supabase.rpc('my_card_token'),
		supabase.rpc('my_warns'),
		supabase.rpc('my_ban'),
		// The supporter tier (Geld): from the total someone ever gave on Ko-fi, which a member may not read themselves.
		supabase.rpc('my_supporter_tier'),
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

	const ownBan = banResult.data[0];
	const countingWarns = warnsResult.data.filter((warn) => isCounting(warn));

	const row = memberResult.data;
	// Every scan is one visit to the stand: a card is scanned at most once per con day. RLS lets a member read their
	// own scans; head: true only counts them, without loading the rows. RLS lets them read their own roles too.
	const [visitsResult, rolesResult] = await Promise.all([
		supabase
			.from('scans')
			.select('id', {
				count: 'exact',
				head: true,
			})
			.eq('member_id', row.id),
		supabase
			.from('member_internal_roles')
			.select('internal_role')
			.eq('member_id', row.id),
	]);

	if (visitsResult.error) {
		throw visitsResult.error;
	}

	if (rolesResult.error) {
		throw rolesResult.error;
	}

	const name = row.display_name ?? row.discord_name;
	const handle = `@${row.discord_handle}`;
	const rankLabel = RANK_LABELS[row.rank];
	const roles = rolesResult.data.map((held) => held.internal_role);
	const teamGroup = getTeamGroup(row.rank, roles);
	// "november 2026" with a capital, as the start of a line: "November 2026".
	const month = new Intl.DateTimeFormat('nl-NL', {
		month: 'long',
		year: 'numeric',
	}).format(new Date(row.created_at));

	return {
		name,
		handle,
		avatarUrl: row.discord_avatar_url ?? undefined,
		rankLabel,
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
			teamGroup: teamGroup && TEAM_GROUP_TITLES[teamGroup],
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
