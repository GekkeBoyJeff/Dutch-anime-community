// The signed-in member's own card and what they gave: their members row, which RLS lets them read, my_card_token(), the
// only way to get the secret code behind the QR on the card's back, how often their card was scanned at the DAC stand,
// where they stand (their warns that count and a ban, through my_warns() and my_ban(): a member may not read the warns
// and bans tables, which hold everyone's), and their support on Ko-fi through my_support(). Their id, team group and
// when they joined come from the dashboard's layout. Jij, Start, the card button and "Jij › Supporter" show it, so
// they load it the same way. A member changes only their own row (RLS), and the database refuses their name on the
// Thank you wall when they never gave.

import { queryOptions, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSaveSwitch } from '@/data/useSave';
import type { OwnMember } from '@/data/viewer';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { formatDateTitle } from '@/lib/formatDates';
import { TEAM_GROUP_TITLES } from '@/lib/getTeamGroup';
import type { MemberCardProps, MemberCardRank, MemberCardTier } from '@/modules/members/components/MemberCard/MemberCard';
import { isCounting, getStanding } from '@/modules/members/lib/getStanding';
import type { Standing } from '@/modules/members/lib/getStanding';
import type { Enums } from '@/types/database.types';

// One of the member's own warns that counts now, for "Waarom" under Jij.
export type OwnWarn = {
	colour: 'yellow' | 'red';
	reason: string;
	createdAt: string;
	countsUntil: string;
	isCombined: boolean;
};

// What the signed-in member gave on Ko-fi, from all their donations ever.
export type OwnSupport = {
	// Their supporter tier; none below € 5 in total.
	tier?: MemberCardTier;
	// The day of their first donation; none without one.
	since?: string;
	// Everything they ever gave, in cents: 0 without a donation.
	totalCents: number;
	// Whether they may switch their name on for the Thank you wall: who gave anything at all.
	mayBeOnThankYouWall: boolean;
};

// What Jij, Start, the card button and "Jij › Supporter" show about the signed-in member.
export type OwnCard = {
	name: string;
	// Their Discord name as Discord writes it, without the @ the card puts in front ("namesurname").
	discordHandle: string;
	// The month they became a member, as the start of a line ("Januari 2024").
	memberSince: string;
	// The photo they picked for their card under "Jij › Gegevens": their Discord photo or Amelia.
	cardPhoto: Enums<'card_photo'>;
	card: MemberCardProps;
	standing: Standing;
	// The warns that count now, newest first.
	countingWarns: OwnWarn[];
	// The standing ban, if there is one.
	ban?: {
		since: string;
		reason: string;
	};
	support: OwnSupport;
	// Whether their name is on the Thank you wall.
	isOnThankYouWall: boolean;
	// The steps of finishing their card they answered; what is left stands on Start.
	answeredSteps: Enums<'card_step'>[];
};

export const loadOwnCard = async (own: OwnMember): Promise<OwnCard> => {
	const supabase = getSupabase();
	const [memberResult, tokenResult, warnsResult, banResult, supportResult, visitsResult] = await Promise.all([
		supabase
			.from('members')
			.select('discord_name, discord_handle, display_name, favourite_anime, card_photo, card_photo_url, show_on_thank_you_wall, rank, answered_card_steps')
			// Filtered on the member's own id: with access to Leden the same select would return every member.
			.eq('id', own.id)
			.single()
			.throwOnError(),
		supabase.rpc('my_card_token').throwOnError(),
		supabase.rpc('my_warns').throwOnError(),
		supabase.rpc('my_ban').throwOnError(),
		// What they gave on Ko-fi (Geld), which a member may not read themselves: always one row.
		supabase.rpc('my_support').single().throwOnError(),
		// Every scan is one visit, to the stand of a con or to a meetup: a card counts at most once per event. RLS lets
		// a member read their own scans; head: true only counts them, without loading the rows.
		supabase
			.from('scans')
			.select('id', {
				count: 'exact',
				head: true,
			})
			.eq('member_id', own.id)
			.throwOnError(),
	]);

	const ownBan = banResult.data[0];
	const countingWarns = warnsResult.data.filter((warn) => isCounting(warn));
	const row = memberResult.data;
	const name = row.display_name ?? row.discord_name;
	const handle = `@${row.discord_handle}`;
	const rankLabel = RANK_LABELS[row.rank];
	// The month they joined, which the dashboard's layout loaded: "november 2026" with a capital, as the start of a
	// line: "November 2026".
	// The generated type cannot know that a column of a function's result can be empty: the tier below € 5 in total,
	// the first day without a donation.
	const tier: MemberCardTier | null = supportResult.data.tier;
	const since: string | null = supportResult.data.since;

	return {
		name,
		discordHandle: row.discord_handle,
		memberSince: formatDateTitle(own.joinedAt, 'monthWithYear'),
		cardPhoto: row.card_photo,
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
		support: {
			tier: tier ?? undefined,
			since: since ?? undefined,
			totalCents: supportResult.data.total_cents,
			mayBeOnThankYouWall: supportResult.data.may_be_on_thank_you_wall,
		},
		isOnThankYouWall: row.show_on_thank_you_wall,
		answeredSteps: row.answered_card_steps,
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
			tier: tier ?? undefined,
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

// Switches the member's name on the Thank you wall on or off, on "Jij › Supporter", by itself, without an "Opslaan": the
// switch moves at once in the loaded card, goes back with a toast when saving fails, and the card loads again after
// the last of several quick switches. The database refuses switching it on without a donation.
export const useSaveThankYouWall = (own: OwnMember) => {
	const queryClient = useQueryClient();
	const { queryKey } = ownCardQuery(own);

	// Puts the choice in the loaded card.
	const showChoice = (isOn: boolean) => queryClient.setQueryData(queryKey, (card) => card && {
		...card,
		isOnThankYouWall: isOn,
	});

	return useSaveSwitch({
		queryKey,
		mutationKey: [...queryKey, 'thank-you-wall'],
		save: (isOn: boolean) => getSupabase()
			.from('members')
			.update({ show_on_thank_you_wall: isOn })
			// Filtered on the member's own id: with access to Leden the same update would reach every member.
			.eq('id', own.id)
			.throwOnError(),
		show: (isOn: boolean, isBack) => showChoice(isBack ? !isOn : isOn),
		failure: 'Je keuze is niet opgeslagen. Probeer het nog eens.',
		refresh: queryKey,
	});
};
