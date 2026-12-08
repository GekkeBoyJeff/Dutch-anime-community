// What: loads everything a member's dossier shows: who they are, their warns, bans, notes, links and the tickets
// they were in, shaped for the dossier's tabs, as a query; null when there is no such member.
// Why: the dossier page and its tabs all show the same member; one load keeps them in step. Every read is a plain
// select; RLS gives it only to those with access to Leden (tickets: the moderation ranks; archived notes: see
// Dossier.archivedNotes), so for anyone else the answers are empty.
// Use: const dossier = useQuery(dossierQuery(memberId));

import { queryOptions } from '@tanstack/react-query';

import type { Rank } from '@/lib/dashboardModules';
import { getStanding, isCounting } from '@/lib/getStanding';
import type { Standing } from '@/lib/getStanding';
import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

import { TICKET_ROW_COLUMNS, toTicketRow } from '../../_data/loadTickets';
import type { LinkKind } from '../../_parts/linkKinds';
import type { TicketRow } from '../../_parts/TicketRows';

export type WarnColour = Database['public']['Enums']['warn_colour'];

// A member as a name: the name they chose in the dashboard, or else their Discord name.
type NamedRow = {
	display_name: string | null;
	discord_name: string;
};

export type DossierMember = {
	id: number;
	discordId: string;
	name: string;
	handle: string;
	avatarUrl?: string;
	rank: Rank;
	isInServer: boolean;
	// When they joined the Discord server, or else when the dashboard first knew them.
	memberSince: Date;
	lastSeenAt: string | null;
};

export type DossierWarn = {
	id: number;
	colour: WarnColour;
	reason: string;
	createdAt: string;
	countsUntil: string;
	// Whether this is a red warn that two yellow ones became.
	isCombined: boolean;
	// For a yellow warn that became part of a red one: that red one, or null. It no longer counts on its own.
	mergedInto: number | null;
	revokedAt: string | null;
	revokeReason: string | null;
	// Whether it counts right now (getStanding's rule): not revoked, not merged, and before its end date.
	isCounting: boolean;
	givenBy?: string;
	ticketNumber?: string;
};

export type DossierBan = {
	id: number;
	reason: string;
	createdAt: string;
	liftedAt: string | null;
	// Whether Amelia bans them in Discord too, not only in the dashboard.
	isAlsoInDiscord: boolean;
	bannedBy?: string;
	ticketNumber?: string;
};

export type DossierNote = {
	id: number;
	body: string;
	createdAt: string;
	writtenBy?: string;
	// The member who wrote it, to tell a viewer's own notes apart.
	writerId?: number;
	// When the note was removed by archiving it, and by whom; only an archived note has them.
	archivedAt?: string;
	archivedBy?: string;
};

// The other member of a link, seen from this dossier.
export type LinkedMember = {
	id: number;
	name: string;
	handle: string;
	avatarUrl?: string;
	isInServer: boolean;
};

export type DossierLink = {
	id: number;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	createdAt: string;
	addedBy?: string;
	ticketNumber?: string;
};

export type DossierTicket = TicketRow & {
	messageCount: number;
};

export type Dossier = {
	member: DossierMember;
	// How many yellow and red warns count right now, and whether a ban stands.
	standing: Standing;
	warns: DossierWarn[];
	bans: DossierBan[];
	// The ban that stands now. Defaults to none.
	standingBan?: DossierBan;
	// The notes that are not removed.
	notes: DossierNote[];
	// The notes someone removed by archiving them. The database gives them only to a head yakuza, the oyabun and a web
	// developer (with access to Leden), the three who delete notes for real; for anyone else this list is empty.
	archivedNotes: DossierNote[];
	links: DossierLink[];
	tickets: DossierTicket[];
};

// A member as LINKED_MEMBER_COLUMNS selects them.
type LinkedMemberRow = NamedRow & {
	id: number;
	discord_handle: string;
	discord_avatar_url: string | null;
	in_server: boolean;
};

const getDisplayName = (row: NamedRow | null): string | undefined => (row ? row.display_name ?? row.discord_name : undefined);

// The columns of the other member of a link, as a dossier shows them and "Met wie" finds them.
export const LINKED_MEMBER_COLUMNS = 'id, display_name, discord_name, discord_handle, discord_avatar_url, in_server';

// A member selected with LINKED_MEMBER_COLUMNS, as the other member of a link.
export const toLinkedMember = (row: LinkedMemberRow): LinkedMember => ({
	id: row.id,
	name: row.display_name ?? row.discord_name,
	handle: `@${row.discord_handle}`,
	avatarUrl: row.discord_avatar_url ?? undefined,
	isInServer: row.in_server,
});

// Loads the dossier of one member, or null when there is no such member (or the viewer may not see them).
const loadDossier = async (memberId: number): Promise<Dossier | null> => {
	const supabase = getSupabase();
	const { data: row, error: memberError } = await supabase
		.from('members')
		.select('id, discord_id, display_name, discord_name, discord_handle, discord_avatar_url, rank, in_server, joined_at, created_at, last_seen_at')
		.eq('id', memberId)
		.maybeSingle();

	if (memberError) {
		throw memberError;
	}

	if (!row) {
		return null;
	}

	const [warnsResult, bansResult, notesResult, linksResult, ticketsResult] = await Promise.all([
		supabase
			.from('warns')
			.select('id, colour, reason, created_at, counts_until, is_combined, merged_into, revoked_at, revoke_reason, giver:members!warns_given_by_fkey(display_name, discord_name), ticket:tickets(number)')
			.eq('member_id', memberId)
			.order('created_at', { ascending: false }),
		supabase
			.from('bans')
			.select('id, reason, created_at, lifted_at, also_in_discord, banner:members!bans_banned_by_fkey(display_name, discord_name), ticket:tickets(number)')
			.eq('member_id', memberId)
			.order('created_at', { ascending: false }),
		supabase
			.from('member_notes')
			.select('id, body, created_at, written_by, archived_at, writer:members!member_notes_written_by_fkey(display_name, discord_name), archiver:members!member_notes_archived_by_fkey(display_name, discord_name)')
			.eq('member_id', memberId)
			.order('created_at', { ascending: false }),
		supabase
			.from('member_links')
			.select(`id, kind, note, created_at, member_id, first:members!member_links_member_id_fkey(${LINKED_MEMBER_COLUMNS}), second:members!member_links_other_member_id_fkey(${LINKED_MEMBER_COLUMNS}), adder:members!member_links_added_by_fkey(display_name, discord_name), ticket:tickets(number)`)
			// A link stands at both members, so it is found from either side.
			.or(`member_id.eq.${memberId},other_member_id.eq.${memberId}`)
			.order('created_at', { ascending: false }),
		supabase
			.from('ticket_participants')
			.select(`ticket:tickets(${TICKET_ROW_COLUMNS}, message_count)`)
			.eq('discord_id', row.discord_id),
	]);

	for (const result of [warnsResult, bansResult, notesResult, linksResult, ticketsResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	const allNotes: DossierNote[] = (notesResult.data ?? []).map((note) => ({
		id: note.id,
		body: note.body,
		createdAt: note.created_at,
		writtenBy: getDisplayName(note.writer),
		writerId: note.written_by ?? undefined,
		archivedAt: note.archived_at ?? undefined,
		archivedBy: getDisplayName(note.archiver),
	}));

	const links: DossierLink[] = [];

	for (const link of linksResult.data ?? []) {
		const other = link.member_id === memberId ? link.second : link.first;

		if (!other) {
			continue;
		}

		links.push({
			id: link.id,
			other: toLinkedMember(other),
			kind: link.kind,
			note: link.note,
			createdAt: link.created_at,
			addedBy: getDisplayName(link.adder),
			ticketNumber: link.ticket?.number,
		});
	}

	const tickets: DossierTicket[] = [];

	for (const participation of ticketsResult.data ?? []) {
		const { ticket } = participation;

		if (!ticket) {
			continue;
		}

		tickets.push({
			...toTicketRow(ticket),
			messageCount: ticket.message_count ?? 0,
		});
	}

	const warnRows = warnsResult.data ?? [];
	const bans: DossierBan[] = (bansResult.data ?? []).map((ban) => ({
		id: ban.id,
		reason: ban.reason,
		createdAt: ban.created_at,
		liftedAt: ban.lifted_at,
		isAlsoInDiscord: ban.also_in_discord,
		bannedBy: getDisplayName(ban.banner),
		ticketNumber: ban.ticket?.number,
	}));
	const standingBan = bans.find((ban) => !ban.liftedAt);

	return {
		member: {
			id: row.id,
			discordId: row.discord_id,
			name: row.display_name ?? row.discord_name,
			handle: `@${row.discord_handle}`,
			avatarUrl: row.discord_avatar_url ?? undefined,
			rank: row.rank,
			isInServer: row.in_server,
			memberSince: new Date(row.joined_at ?? row.created_at),
			lastSeenAt: row.last_seen_at,
		},
		standing: getStanding(warnRows, standingBan !== undefined),
		warns: warnRows.map((warn) => ({
			id: warn.id,
			colour: warn.colour,
			reason: warn.reason,
			createdAt: warn.created_at,
			countsUntil: warn.counts_until,
			isCombined: warn.is_combined,
			mergedInto: warn.merged_into,
			revokedAt: warn.revoked_at,
			revokeReason: warn.revoke_reason,
			isCounting: isCounting(warn),
			givenBy: getDisplayName(warn.giver),
			ticketNumber: warn.ticket?.number,
		})),
		bans,
		standingBan,
		notes: allNotes.filter((note) => note.archivedAt === undefined),
		archivedNotes: allNotes.filter((note) => note.archivedAt !== undefined),
		links,
		tickets: tickets.toSorted((first, second) => second.closedAt.localeCompare(first.closedAt)),
	};
};

// One member's dossier under the key ['members', id], so every save in "Leden" loads it again; a link loads both
// members' dossiers again, because it stands at both.
export const dossierQuery = (memberId: number) => queryOptions({
	queryKey: ['members', memberId],
	queryFn: () => loadDossier(memberId),
});
